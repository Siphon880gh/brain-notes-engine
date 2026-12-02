/* Shared prompt-builder targets (vanilla ES5, no build step, no dependencies).
 *
 * Every prompt builder offers FIVE targets, in this order, with these exact labels:
 *   1. ChatGPT (Web)  DEFAULT  https://chatgpt.com/?q=<prompt>
 *   2. Claude (Web)   DEFAULT  https://claude.ai/new?q=<prompt>
 *   3. ChatGPT app    codex://new?prompt=<prompt>               (fallback: ChatGPT (Web) link)
 *   4. Claude app     claude://claude.ai/new?q=<prompt>         (fallback: Claude (Web) link)
 *   5. Your harness   cursor://anysphere.cursor-deeplink/prompt?text=<prompt>
 *                     (over 10,000 characters or no app: copy the prompt and show a toast)
 * plus the builder's own Copy button. The two web targets are the defaults: they are listed first
 * and highlighted. These links only prefill the prompt; nothing is ever sent automatically.
 *
 * Drop-in use: add <script src="prompt-targets.js" defer></script>. It finds existing web links
 * (href https://chatgpt.com/ or https://claude.ai/new, or any element marked data-wpt-web="chatgpt|claude"),
 * relabels them, highlights them, adds the other three targets right after them, and makes the
 * web links open with the prompt prefilled (when the builder sets them up with a.href). The prompt is read from the
 * nearest preview (pre[class*="preview"], textarea[readonly], or the element named by data-wpt-prompt="#id").
 * Programmatic use: WengPromptTargets.open('chatgpt-web'|'claude-web'|'chatgpt-app'|'claude-app'|'harness', prompt).
 */
(function (root) {
  'use strict';
  if (!root || !root.document || root.WengPromptTargets) return;
  var doc = root.document;
  var URL_SAFE = 8000;      // whole encoded URL kept under this for the web and app links
  var CURSOR_MAX = 10000;   // Cursor's documented limit for the whole deep link
  var LABELS = {
    'chatgpt-web': 'ChatGPT (Web)', 'claude-web': 'Claude (Web)',
    'chatgpt-app': 'ChatGPT app', 'claude-app': 'Claude app', 'harness': 'Your harness'
  };
  var ORDER = ['chatgpt-web', 'claude-web', 'chatgpt-app', 'claude-app', 'harness'];
  var WEB_BASE = { 'chatgpt-web': 'https://chatgpt.com/', 'claude-web': 'https://claude.ai/new' };
  var WEB_Q = { 'chatgpt-web': 'https://chatgpt.com/?q=', 'claude-web': 'https://claude.ai/new?q=' };
  var APP_URL = {
    'chatgpt-app': 'codex://new?prompt=',
    'claude-app': 'claude://claude.ai/new?q=',
    'harness': 'cursor://anysphere.cursor-deeplink/prompt?text='
  };
  var APP_EMPTY = { 'chatgpt-app': 'codex://threads/new', 'claude-app': 'claude://claude.ai/new', 'harness': '' };
  var APP_FALLBACK_WEB = { 'chatgpt-app': 'chatgpt-web', 'claude-app': 'claude-web' };
  var toastTimer = 0;

  function toast(msg) {
    var el = doc.getElementById('wpt-toast');
    if (!el) {
      el = doc.createElement('div');
      el.id = 'wpt-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;' +
        'max-width:min(520px,92vw);padding:9px 14px;border-radius:8px;background:#1d2639;color:#fff;' +
        'font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);' +
        'opacity:0;pointer-events:none;transition:opacity .2s';
      (doc.body || doc.documentElement).appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    root.clearTimeout(toastTimer);
    toastTimer = root.setTimeout(function () { el.style.opacity = '0'; }, 4200);
  }

  function fallbackCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    doc.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    return ok;
  }
  function copy(text, done) {
    function fin(ok) { if (done) done(ok); }
    if (root.navigator && root.navigator.clipboard && root.isSecureContext) {
      root.navigator.clipboard.writeText(text).then(function () { fin(true); }, function () { fin(fallbackCopy(text)); });
    } else fin(fallbackCopy(text));
  }

  /* Prefilled web URL, or the plain site when the prompt will not fit in a link. */
  function webUrl(kind, prompt) {
    var base = WEB_BASE[kind], q = WEB_Q[kind];
    if (!base) return '';
    var text = String(prompt == null ? '' : prompt);
    if (!text) return base;
    var url = q + encodeURIComponent(text);
    return url.length <= URL_SAFE ? url : base;
  }
  function webFits(kind, prompt) {
    var text = String(prompt == null ? '' : prompt);
    return !text || (WEB_Q[kind] + encodeURIComponent(text)).length <= URL_SAFE;
  }

  function nav(url, newTab) {
    var a = doc.createElement('a');
    a.href = url; a.rel = 'noopener noreferrer';
    if (newTab) a.target = '_blank';
    a.style.display = 'none';
    doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
  }

  /* Opens a custom-scheme link; if the page never loses focus (no app took it), run onMiss. */
  function openScheme(url, onMiss) {
    var took = false;
    function mark() { took = true; }
    root.addEventListener('blur', mark);
    doc.addEventListener('visibilitychange', mark);
    nav(url, false);
    root.setTimeout(function () {
      root.removeEventListener('blur', mark);
      doc.removeEventListener('visibilitychange', mark);
      if (!took && onMiss) onMiss();
    }, 1700);
  }

  function open(kind, prompt, opts) {
    opts = opts || {};
    var notify = opts.notify || toast;
    var text = String(prompt == null ? '' : prompt);
    if (kind === 'chatgpt-web' || kind === 'claude-web') {
      if (!webFits(kind, text)) {
        copy(text, function (ok) {
          notify(ok ? 'The prompt is too long for a link, so it was copied. Paste it into ' + LABELS[kind].replace(' (Web)', '') + '.' : 'The prompt is too long for a link. Select the prompt and copy it.');
        });
      }
      nav(webUrl(kind, text), true);
      return;
    }
    if (kind === 'chatgpt-app' || kind === 'claude-app') {
      var wk = APP_FALLBACK_WEB[kind];
      var link = APP_URL[kind] + encodeURIComponent(text);
      if (link.length > URL_SAFE) {
        copy(text, function (ok) { notify(ok ? 'The prompt is too long for a link, so it was copied. Paste it into the ' + LABELS[kind] + '.' : 'The prompt is too long for a link. Select the prompt and copy it.'); });
        openScheme(APP_EMPTY[kind], function () { nav(webUrl(wk, ''), true); });
        return;
      }
      openScheme(link, function () { nav(webUrl(wk, text), true); });
      return;
    }
    if (kind === 'harness') {
      var hl = APP_URL.harness + encodeURIComponent(text);
      var pasteMsg = 'Prompt copied. Paste it into your harness.';
      function copied() { copy(text, function (ok) { notify(ok ? pasteMsg : 'Could not copy. Select the prompt and copy it into your harness.'); }); }
      if (hl.length > CURSOR_MAX) { copied(); return; }
      openScheme(hl, copied);
    }
  }

  /* ---------- finding the prompt next to a button ---------- */
  var PROMPT_SEL = 'pre[class*="preview"], textarea[readonly], textarea[data-prompt], textarea[id*="prompt" i]';
  function readEl(el) { return el ? (el.value != null && el.tagName === 'TEXTAREA' ? el.value : el.textContent) : ''; }
  function findPrompt(from) {
    var n = from;
    while (n && n.nodeType === 1) {
      var spec = n.getAttribute && n.getAttribute('data-wpt-prompt');
      if (spec) { var t = doc.querySelector(spec); if (t) return readEl(t); }
      var found = n.querySelector && n.querySelector(PROMPT_SEL);
      if (found) return readEl(found);
      n = n.parentNode;
    }
    return '';
  }

  /* ---------- markup enhancement ---------- */
  function injectStyle() {
    if (doc.getElementById('wpt-style')) return;
    var s = doc.createElement('style');
    s.id = 'wpt-style';
    s.textContent = '[data-wpt-default]{font-weight:600;box-shadow:0 0 0 2px rgba(80,140,255,.55)}' +
      '[data-wpt-target]{cursor:pointer}';
    (doc.head || doc.documentElement).appendChild(s);
  }
  function kindOf(el) {
    var v = el.getAttribute('data-wpt-web');
    if (v === 'chatgpt' || v === 'claude') return v + '-web';
    var h = el.getAttribute('href') || '';
    if (h === 'https://chatgpt.com/' || h === 'https://chatgpt.com') return 'chatgpt-web';
    if (h === 'https://claude.ai/new') return 'claude-web';
    return '';
  }
  function setLabel(el, text) {
    var spans = el.querySelectorAll('span, b, strong');
    var i;
    for (i = 0; i < spans.length; i++) {
      if (!spans[i].children.length && /^\s*(ChatGPT|Claude)(\s*\(Web\))?\s*$/.test(spans[i].textContent)) { spans[i].textContent = text; return; }
    }
    for (i = el.childNodes.length - 1; i >= 0; i--) {
      var c = el.childNodes[i];
      if (c.nodeType === 3 && /(ChatGPT|Claude)/.test(c.nodeValue)) { c.nodeValue = c.nodeValue.replace(/\s*(ChatGPT|Claude)(\s*\(Web\))?\s*/, ' ' + text + ' ').replace(/^\s+|\s+$/g, ''); return; }
    }
    if (!el.children.length) el.textContent = text; else el.appendChild(doc.createTextNode(' ' + text));
  }
  function makeTarget(model, kind) {
    var el = model.cloneNode(true);
    el.removeAttribute('id'); el.removeAttribute('disabled'); el.removeAttribute('aria-disabled');
    el.removeAttribute('data-ai-open'); el.removeAttribute('data-wpt-web'); el.removeAttribute('data-wpt-default');
    el.removeAttribute('data-open-chatgpt'); el.removeAttribute('data-open-claude'); el.removeAttribute('title'); el.removeAttribute('target'); el.removeAttribute('rel');
    el.className = String(model.className || '').replace(/\bis-disabled\b/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    if (el.tagName === 'A') { el.setAttribute('href', '#'); el.setAttribute('role', 'button'); }
    else el.setAttribute('type', 'button');
    el.setAttribute('data-wpt-target', kind);
    setLabel(el, LABELS[kind]);
    var svg = el.querySelector('svg');
    if (kind === 'harness' && svg && svg.parentNode) svg.parentNode.removeChild(svg);
    else if (svg && kind === 'claude-app') { var use = svg.querySelector('use'); if (use) use.setAttribute('href', '#icon-claude'); }
    else if (svg && kind === 'chatgpt-app') { var u2 = svg.querySelector('use'); if (u2) u2.setAttribute('href', '#icon-chatgpt'); }
    el.title = 'Opens with the prompt filled in. Nothing is sent until you press Enter.';
    return el;
  }
  function enhance(scope) {
    scope = scope || doc;
    if (!scope.querySelectorAll) return;
    injectStyle();
    var list = scope.querySelectorAll('a[href="https://chatgpt.com/"], a[href="https://claude.ai/new"], [data-wpt-web]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.getAttribute('data-wpt-done')) continue;
      var kind = kindOf(el);
      if (!kind) continue;
      el.setAttribute('data-wpt-done', '1');
      el.setAttribute('data-wpt-web', kind === 'chatgpt-web' ? 'chatgpt' : 'claude');
      el.setAttribute('data-wpt-default', '1');
      if (el.tagName === 'A' && !el.getAttribute('data-wpt-base')) el.setAttribute('data-wpt-base', el.getAttribute('href'));
      setLabel(el, LABELS[kind]);
      if (kind === 'claude-web' && !(el.nextElementSibling && el.nextElementSibling.hasAttribute('data-wpt-target'))) {
        var after = el, chain = ['chatgpt-app', 'claude-app', 'harness'];
        for (var k = 0; k < chain.length; k++) {
          var t = makeTarget(el, chain[k]);
          after.parentNode.insertBefore(t, after.nextSibling);
          after = t;
        }
      }
    }
  }
  function isOff(el) {
    return el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true' || /\bis-disabled\b/.test(el.className || '');
  }
  doc.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-wpt-target],[data-wpt-web]') : null;
    if (!t) return;
    var prompt, kind;
    if (t.hasAttribute('data-wpt-target')) {
      e.preventDefault(); e.stopPropagation();
      kind = t.getAttribute('data-wpt-target');
      prompt = findPrompt(t);
      if (!prompt) { toast('Nothing to send yet. Fill in the builder first.'); return; }
      open(kind, prompt);
      return;
    }
    if (t.tagName === 'A' && !isOff(t)) {
      kind = t.getAttribute('data-wpt-web') + '-web';
      prompt = findPrompt(t);
      var base = t.getAttribute('data-wpt-base') || t.getAttribute('href');
      t.setAttribute('href', prompt ? webUrl(kind, prompt) : base);
      root.setTimeout(function () { t.setAttribute('href', base); }, 600);
    }
  }, true);

  var pending = 0;
  function schedule() { if (pending) return; pending = root.setTimeout(function () { pending = 0; enhance(doc); }, 120); }
  function boot() {
    enhance(doc);
    if (root.MutationObserver && doc.body) new root.MutationObserver(schedule).observe(doc.body, { childList: true, subtree: true });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();

  root.WengPromptTargets = {
    labels: LABELS, order: ORDER, webUrl: webUrl, webFits: webFits, open: open, copy: copy, toast: toast,
    findPrompt: findPrompt, enhance: enhance, limits: { url: URL_SAFE, cursor: CURSOR_MAX }
  };
})(typeof window !== 'undefined' ? window : this);
