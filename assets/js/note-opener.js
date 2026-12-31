// imported config.imgHostedUrl from index.php (which imported from 3dbrain.config.json)

/**
 * 
 * In the note: Share note modal has Copy button
 */
(function () {
    var onTopicsReady = function () {
        var copyButton = document.getElementById("copyButton");

        copyButton.addEventListener("click", function () {
            var copyText = document.getElementById("shareSnippet");
            copyText.select();
            document.execCommand("copy");
            // alert("Copied the text: " + copyText.value); // Optional: alert message
        });
    };
    if (window.__topicsReady) onTopicsReady();
    else document.addEventListener("topics-ready", onTopicsReady, { once: true });
})();

/**
 * 
 * In the note: shareTutorial share icon at the top generates the note share link
 * In the note: shareTutorialSection share icon at a heading generates the note section share link
 */
function shareTutorial() {
    document.getElementById("shareModalLabel").textContent = "Share this link";
    document.getElementById("shareSnippet").value = window.location.host + window.location.pathname + `?open=${encodeURI(document.getElementById("summary-title").textContent)}`
    document.getElementById("shareModal").modal("show");
}

function shareTutorialSection(trailingHash) {
    document.getElementById("shareModalLabel").textContent = "Share this link";
    document.getElementById("shareSnippet").value = window.location.host + encodeURI(window.location.pathname + `${trailingHash}`)
    document.getElementById("shareModal").modal("show");
}


function noteRowLabel(el) {
    const clone = el.cloneNode(true);
    clone.querySelectorAll(".custom-icon, .quiz-pill, .csv-pill, .kanban-folder-jump, .quiz-folder-jump").forEach((node) => node.remove());
    return clone.textContent.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function findCurrentNoteRow() {
    if (window.currentNoteId != null && window.currentNoteId !== "") {
        const byId = document.querySelector('.name.is-file[data-id="' + String(window.currentNoteId).replace(/"/g, "") + '"]');
        if (byId) return byId.closest("li");
    }

    const noteTitle = document.getElementById("summary-title")?.textContent?.trim();
    if (!noteTitle) return null;
    const match = Array.from(document.querySelectorAll(".name.is-file")).find((el) => noteRowLabel(el) === noteTitle);
    return match ? match.closest("li") : null;
}

let jumpHighlightTimer = null;

function highlightJumpedNote(noteLiElement) {
    const until = Date.now() + 10000;
    document.querySelectorAll("#topics-list li.highlight").forEach((el) => {
        el.classList.remove("highlight");
        delete el.dataset.jumpHighlightUntil;
    });
    noteLiElement.dataset.jumpHighlightUntil = String(until);
    noteLiElement.classList.add("highlight");
    if (jumpHighlightTimer) clearTimeout(jumpHighlightTimer);
    jumpHighlightTimer = setTimeout(() => {
        if (noteLiElement.dataset.jumpHighlightUntil !== String(until)) return;
        noteLiElement.classList.remove("highlight");
        delete noteLiElement.dataset.jumpHighlightUntil;
    }, 10000);
}

function goToItem() {
    const run = () => {
        const noteLiElement = findCurrentNoteRow();
        if (!noteLiElement) return;

        if (typeof toOpenUp_Exec === "function") {
            toOpenUp_Exec(noteLiElement);
        }

        highlightJumpedNote(noteLiElement);
        window.lastClickedNote = noteLiElement;

        requestAnimationFrame(() => {
            noteLiElement.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    };

    if (window.__topicsReady) run();
    else document.addEventListener("topics-ready", run, { once: true });
} // goToItem

(function () {
    const jumpBtn = document.getElementById("jump-to-note");
    const jumpWrapper = document.getElementById("jump-to-note-wrapper");
    const jumpMap = document.getElementById("jump-to-note-map");
    if (!jumpBtn || !jumpWrapper || !jumpMap) return;

    const revealJumpToNote = () => {
        jumpWrapper.hidden = false;
    };

    const closeJumpMap = () => {
        jumpMap.hidden = true;
        jumpBtn.setAttribute("aria-expanded", "false");
    };

    const revealRow = (row, isCurrentNote) => {
        if (typeof toOpenUp_Exec === "function") toOpenUp_Exec(row);
        if (isCurrentNote) {
            goToItem();
        } else {
            row.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        closeJumpMap();
    };

    const buildJumpMap = () => {
        const currentNote = findCurrentNoteRow();
        jumpMap.replaceChildren();
        if (!currentNote) return false;

        const path = [];
        let row = currentNote;
        while (row && row.matches("#topics-list li")) {
            path.unshift(row);
            row = row.parentElement?.closest("li");
        }

        const pathList = document.createElement("ol");
        pathList.className = "jump-to-note-map__path";
        path.forEach((pathRow, index) => {
            const name = pathRow.querySelector(":scope > .name");
            if (!name) return;

            const item = document.createElement("li");
            item.className = "jump-to-note-map__item";
            item.style.setProperty("--jump-path-depth", index);

            const action = document.createElement("button");
            action.type = "button";
            action.className = "jump-to-note-map__action";
            const isCurrentNote = pathRow === currentNote;
            if (isCurrentNote) action.classList.add("is-current");
            action.textContent = noteRowLabel(name);
            action.title = isCurrentNote ? "Reveal this note" : "Reveal this category";
            action.setAttribute("role", "menuitem");
            action.addEventListener("click", (event) => {
                event.preventDefault();
                event.stopPropagation();
                revealRow(pathRow, isCurrentNote);
            });

            item.append(action);
            pathList.append(item);
        });
        jumpMap.append(pathList);
        return pathList.childElementCount > 0;
    };

    jumpBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const isOpen = !jumpMap.hidden;
        if (isOpen) {
            closeJumpMap();
            return;
        }
        if (buildJumpMap()) {
            jumpMap.hidden = false;
            jumpBtn.setAttribute("aria-expanded", "true");
        }
    });

    document.addEventListener("click", (event) => {
        if (!event.target.closest("#jump-to-note-wrapper")) closeJumpMap();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !jumpMap.hidden) {
            closeJumpMap();
            jumpBtn.focus();
        }
    });

    document.addEventListener("noteOpened", revealJumpToNote);
    if (document.getElementById("summary-title")?.textContent.trim()) {
        revealJumpToNote();
    }
})();


/**
 * 
 * In the note: setTableOfContents makes TOC menu (aka #mobile-tap) at top right appear
 */

function setTocPanelOpen(open) {
    const tap = document.querySelector("#mobile-tap");
    if (tap) tap.classList.toggle("active", !!open);
    document.body.classList.toggle("toc-panel-open", !!open);
}

(function () {
    var onTopicsReady = function () {
        document.body.addEventListener("click", (event) => {
            if (event.target.closest("#toc-toggler") || event.target.closest("#toc")) return;
            setTocPanelOpen(false);
        })
        document.getElementById("toc-toggler").addEventListener("click", (event) => {
            event.preventDefault();
            const tap = document.querySelector("#mobile-tap");
            setTocPanelOpen(!(tap && tap.classList.contains("active")));
        });
    };
    if (window.__topicsReady) onTopicsReady();
    else document.addEventListener("topics-ready", onTopicsReady, { once: true });
})();

function setTableOfContents(tocEl, markdownContentEl) {
    // Check if TOC has already been numbered to prevent duplicates
    if (tocEl.classList.contains('toc-numbered')) {
        return;
    }
    
    var headings = [].slice.call(markdownContentEl.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    tocEl.innerHTML = "";

    // Create a map to store heading elements and their corresponding TOC links
    const headingToLinkMap = new Map();
    
    // Initialize counters for each heading level
    const counters = { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 };
    
    // Add class to prevent duplicate numbering
    tocEl.classList.add('toc-numbered');

    headings.forEach(function (heading, i) {
        // ref is either generic (toc-1) or the jump link of the subheading
        var ref = "toc" + i;
        if (heading.hasAttribute("id"))
            ref = heading.getAttribute("id");
        else
            heading.setAttribute("id", ref);

        var link = document.createElement("a");
        link.setAttribute("href", "#" + ref);
        
        // Get heading level and tag name
        const headingLevel = parseInt(heading.tagName[1]);
        const tagName = heading.tagName.toLowerCase();
        
        // Reset all deeper level counters (levels below current heading)
        for (let level = headingLevel + 1; level <= 6; level++) {
            counters[`h${level}`] = 0;
        }
        
        // Increment counter for this heading level
        counters[tagName]++;
        
        // Build the numbering string with hierarchical format (only current level)
        const formatType = ((headingLevel - 1) % 4) + 1; // Cycle through 1-4 every 4 levels
        const levelCounter = counters[tagName];
        
        let numbering = "";
        switch (formatType) {
            case 1: // Roman numerals (I, II, III, ...)
                numbering = toRomanNumeral(levelCounter);
                break;
            case 2: // Letters (A, B, C, ...)
                numbering = toLetter(levelCounter);
                break;
            case 3: // Numbers (1, 2, 3, ...)
                numbering = levelCounter.toString();
                break;
            case 4: // Lowercase Roman numerals (i, ii, iii, ...)
                numbering = toRomanNumeral(levelCounter).toLowerCase();
                break;
        }
        numbering += ". ";
        
        // Set the link text with numbering
        const headingClone = heading.cloneNode(true);
        headingClone.querySelectorAll(".heading-collapse-toggle").forEach((node) => node.remove());
        const originalText = headingClone.textContent.replaceAll("🔗", "").trim();
        link.textContent = numbering + originalText;
        link.classList.add("toc-link");

        link.addEventListener("click", (event) => {
            // Get the href from the link
            const href = link.getAttribute('href');
            
            // Update the URL in the address bar
            if (href && href.startsWith('#')) {
                // Update the URL hash
                window.location.hash = href;
                
                // Also update the browser history
                history.pushState(null, null, href);
            }
            
            const jumpedHeading = document.getElementById(ref);
            if (jumpedHeading) revealNoteHeading(jumpedHeading);

            // Make up for the document title covering the heading you jumped to.
            setTimeout(() => {
                window.scrollTo({ top: window.scrollY - 60 })
            }, 100);
        })

        var div = document.createElement("div");
        div.classList.add(heading.tagName.toLowerCase());

        // Add toc-group-end class if this is the last heading of its type before a different type
        if (i < headings.length - 1 && heading.tagName !== headings[i + 1].tagName) {
            div.classList.add("toc-group-end");
        }

        // Ensure the div doesn't interfere with link clicks
        // div.style.pointerEvents = "none";
        // link.style.pointerEvents = "auto";

        div.appendChild(link);
        div.dataset.headingId = ref;
        addTocHeadingCollapseActions(div, heading);
        tocEl.appendChild(div);

        // Store the mapping between heading and its TOC link
        headingToLinkMap.set(heading, link);
    });

    if (markdownContentEl.querySelector(".heading-collapsible")) {
        tocEl.insertBefore(createTocCollapseToolbar(), tocEl.firstChild);
        syncTocCollapseControls();
    }

    if (headings.length) {
        document.querySelector('#toc-toggler').classList.add('filled')
        document.querySelector('#toc-toggler').style.display = 'flex'
    } else {
        document.querySelector('#toc-toggler').classList.remove('filled')
        document.querySelector('#toc-toggler').style.display = 'none'
        setTocPanelOpen(false);
    }

    // Set up Intersection Observer to track which headings are in view
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const heading = entry.target;
            const link = headingToLinkMap.get(heading);
            
            if (entry.isIntersecting) {
                // Remove active class from all links
                tocEl.querySelectorAll('.toc-link').forEach(l => l.classList.remove('active'));
                // Add active class to current link
                link.classList.add('active');
            }
        });
    }, {
        // Adjust these values to control when a heading is considered "in view"
        rootMargin: '-20% 0px -80% 0px',
        threshold: 0
    });

    // Start observing all headings
    headings.forEach(heading => observer.observe(heading));
} // setTableOfContents

const headingCollapseBodies = new WeakMap();

function isNoteHeadingElement(element) {
    return !!(element && /^H[1-6]$/.test(element.tagName));
}

function noteHeadingLevel(element) {
    return parseInt(element.tagName[1], 10);
}

function collectHeadingSectionBodyNodes(heading) {
    const level = noteHeadingLevel(heading);
    const nodes = [];
    const section = heading.parentElement && heading.parentElement.classList.contains("heading-section")
        ? heading.parentElement
        : null;
    let node = heading.nextElementSibling;

    while (node) {
        if (section && node.parentElement !== section) break;
        if (!section && isNoteHeadingElement(node) && noteHeadingLevel(node) <= level) break;
        nodes.push(node);
        node = node.nextElementSibling;
    }

    return nodes;
}

function setHeadingSectionCollapsed(heading, collapsed) {
    const bodyNodes = headingCollapseBodies.get(heading) || [];
    const toggle = heading.querySelector(".heading-collapse-toggle");

    bodyNodes.forEach((node) => {
        node.classList.toggle("heading-section-body-hidden", collapsed);
    });

    heading.classList.toggle("is-collapsed", collapsed);
    heading.setAttribute("aria-expanded", collapsed ? "false" : "true");

    if (toggle) {
        toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
        toggle.setAttribute("aria-label", collapsed ? "Expand section" : "Collapse section");
        toggle.title = collapsed ? "Expand section" : "Collapse section";
    }

    syncTocCollapseControls();
}

function revealNoteHeading(heading) {
    if (!isNoteHeadingElement(heading)) return;

    const root = heading.closest("#summary-inner") || document;
    root.querySelectorAll("h1.heading-collapsible, h2.heading-collapsible, h3.heading-collapsible, h4.heading-collapsible, h5.heading-collapsible, h6.heading-collapsible").forEach((candidate) => {
        const bodyNodes = headingCollapseBodies.get(candidate) || [];
        const containsTarget = bodyNodes.some((node) => node === heading || node.contains(heading));
        if (containsTarget && candidate.classList.contains("is-collapsed")) {
            setHeadingSectionCollapsed(candidate, false);
        }
    });

    if (heading.classList.contains("is-collapsed")) {
        setHeadingSectionCollapsed(heading, false);
    }
}

function headingClickShouldToggle(event) {
    if (event.target.closest("a, img")) return false;
    const selection = window.getSelection && window.getSelection();
    if (selection && String(selection).trim()) return false;
    return true;
}

function enableHeadingSectionCollapse(container) {
    if (!container) return;

    container.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
        if (heading.classList.contains("heading-collapsible")) return;

        const bodyNodes = collectHeadingSectionBodyNodes(heading);
        if (!bodyNodes.length) return;

        headingCollapseBodies.set(heading, bodyNodes);
        heading.classList.add("heading-collapsible");
        heading.setAttribute("aria-expanded", "true");

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "heading-collapse-toggle";
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Collapse section");
        toggle.title = "Collapse section";
        toggle.innerHTML = '<i class="fas fa-chevron-down" aria-hidden="true"></i>';
        heading.insertBefore(toggle, heading.firstChild);

        heading.addEventListener("click", (event) => {
            if (!headingClickShouldToggle(event)) return;
            const collapsed = heading.getAttribute("aria-expanded") !== "false";
            setHeadingSectionCollapsed(heading, collapsed);
        });
    });

    if (window.location.hash) {
        try {
            const hashedHeading = container.querySelector(window.location.hash) || document.querySelector(window.location.hash);
            if (hashedHeading) revealNoteHeading(hashedHeading);
        } catch (e) {
            // Ignore hashes that are not valid selectors.
        }
    }
}

function collapsibleHeadingSelector() {
    return "h1.heading-collapsible, h2.heading-collapsible, h3.heading-collapsible, h4.heading-collapsible, h5.heading-collapsible, h6.heading-collapsible";
}

function getNoteHeadingRoot(heading) {
    return (heading && heading.closest("#summary-inner")) || document.getElementById("summary-inner") || document;
}

function collectAllCollapsibleHeadings(root) {
    return Array.from((root || getNoteHeadingRoot()).querySelectorAll(collapsibleHeadingSelector()));
}

function collectLevelCollapsibleHeadings(heading) {
    if (!isNoteHeadingElement(heading)) return [];
    const root = getNoteHeadingRoot(heading);
    const level = noteHeadingLevel(heading);
    return collectAllCollapsibleHeadings(root).filter((candidate) => noteHeadingLevel(candidate) === level);
}

function collectAncestryCollapsibleHeadings(heading) {
    if (!heading || !heading.classList.contains("heading-collapsible")) return [];

    const headings = [heading];
    const bodyNodes = headingCollapseBodies.get(heading) || collectHeadingSectionBodyNodes(heading);
    bodyNodes.forEach((node) => {
        if (isNoteHeadingElement(node) && node.classList.contains("heading-collapsible")) {
            headings.push(node);
        }
        if (node.querySelectorAll) {
            node.querySelectorAll(collapsibleHeadingSelector()).forEach((nested) => headings.push(nested));
        }
    });
    return headings;
}

function headingScopeIsFullyCollapsed(headings) {
    return headings.length > 0 && headings.every((heading) => heading.classList.contains("is-collapsed"));
}

function setHeadingScopeCollapsed(headings, collapsed) {
    headings.forEach((heading) => {
        if (!heading.classList.contains("heading-collapsible")) return;
        if (!collapsed) revealNoteHeading(heading);
        setHeadingSectionCollapsed(heading, collapsed);
    });
}

function tocHeadingFromItem(item) {
    const headingId = item && item.dataset ? item.dataset.headingId : "";
    return headingId ? document.getElementById(headingId) : null;
}

function stopTocControlEvent(event) {
    event.preventDefault();
    event.stopPropagation();
}

let tocCollapseToastTimer = 0;

function getTocCollapseToast() {
    let toast = document.getElementById("toc-collapse-toast");
    if (toast) return toast;
    toast = document.createElement("div");
    toast.id = "toc-collapse-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
    return toast;
}

function showTocCollapseToast(message) {
    if (!message) return;
    const toast = getTocCollapseToast();
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(tocCollapseToastTimer);
}

function hideTocCollapseToast() {
    const toast = document.getElementById("toc-collapse-toast");
    if (!toast) return;
    window.clearTimeout(tocCollapseToastTimer);
    tocCollapseToastTimer = window.setTimeout(() => {
        toast.classList.remove("is-visible");
    }, 80);
}

function setTocCollapseButtonContent(button, iconClass, label) {
    let icon = button.querySelector("i");
    if (!icon) {
        button.innerHTML = '<i class="fas ' + iconClass + '" aria-hidden="true"></i>';
    } else {
        icon.className = "fas " + iconClass;
    }
    button.removeAttribute("title");
    button.setAttribute("aria-label", label);
}

function createTocCollapseButton(iconClass, label, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "toc-collapse-btn";
    setTocCollapseButtonContent(button, iconClass, label);
    button.addEventListener("mouseenter", () => showTocCollapseToast(button.getAttribute("aria-label")));
    button.addEventListener("focus", () => showTocCollapseToast(button.getAttribute("aria-label")));
    button.addEventListener("mouseleave", () => {
        if (document.activeElement !== button) hideTocCollapseToast();
    });
    button.addEventListener("blur", () => {
        if (!button.matches(":hover")) hideTocCollapseToast();
    });
    button.addEventListener("click", (event) => {
        stopTocControlEvent(event);
        onClick(button);
        showTocCollapseToast(button.getAttribute("aria-label"));
    });
    return button;
}

function createTocCollapseToolbar() {
    const toolbar = document.createElement("div");
    toolbar.className = "toc-collapse-toolbar";

    const collapseAll = createTocCollapseButton("fa-compress", "Collapse all headings", () => {
        setHeadingScopeCollapsed(collectAllCollapsibleHeadings(), true);
    });
    collapseAll.dataset.tocAll = "collapse";

    const expandAll = createTocCollapseButton("fa-expand", "Expand all headings", () => {
        setHeadingScopeCollapsed(collectAllCollapsibleHeadings(), false);
    });
    expandAll.dataset.tocAll = "expand";

    toolbar.appendChild(collapseAll);
    toolbar.appendChild(expandAll);

    return toolbar;
}

function addTocHeadingCollapseActions(item, heading) {
    if (!heading.classList.contains("heading-collapsible")) return;

    const actions = document.createElement("div");
    actions.className = "toc-collapse-actions";

    const onlyButton = createTocCollapseButton("fa-minus", "Collapse this heading only", () => {
        const target = tocHeadingFromItem(item);
        if (!target) return;
        const collapsed = !target.classList.contains("is-collapsed");
        if (!collapsed) revealNoteHeading(target);
        setHeadingSectionCollapsed(target, collapsed);
    });
    onlyButton.dataset.tocScope = "only";

    const levelButton = createTocCollapseButton("fa-layer-group", "Collapse all at this level", () => {
        const target = tocHeadingFromItem(item);
        if (!target) return;
        const headings = collectLevelCollapsibleHeadings(target);
        setHeadingScopeCollapsed(headings, !headingScopeIsFullyCollapsed(headings));
    });
    levelButton.dataset.tocScope = "level";

    const ancestryButton = createTocCollapseButton("fa-sitemap", "Collapse down the ancestry", () => {
        const target = tocHeadingFromItem(item);
        if (!target) return;
        const headings = collectAncestryCollapsibleHeadings(target);
        setHeadingScopeCollapsed(headings, !headingScopeIsFullyCollapsed(headings));
    });
    ancestryButton.dataset.tocScope = "ancestry";

    actions.appendChild(onlyButton);
    actions.appendChild(levelButton);
    actions.appendChild(ancestryButton);
    item.appendChild(actions);
}

function syncTocCollapseControls() {
    const tocEl = document.getElementById("toc");
    if (!tocEl) return;

    const allHeadings = collectAllCollapsibleHeadings();
    const allCollapsed = headingScopeIsFullyCollapsed(allHeadings);
    const toolbar = tocEl.querySelector(".toc-collapse-toolbar");
    if (toolbar) {
        const buttons = toolbar.querySelectorAll(".toc-collapse-btn");
        if (buttons[0]) buttons[0].disabled = allHeadings.length === 0 || allCollapsed;
        if (buttons[1]) buttons[1].disabled = allHeadings.length === 0 || allHeadings.every((heading) => !heading.classList.contains("is-collapsed"));
    }

    tocEl.querySelectorAll("[data-heading-id]").forEach((item) => {
        const heading = tocHeadingFromItem(item);
        const collapsed = !!(heading && heading.classList.contains("is-collapsed"));
        item.classList.toggle("is-collapsed", collapsed);

        const onlyButton = item.querySelector('[data-toc-scope="only"]');
        if (onlyButton && heading) {
            const title = collapsed ? "Expand this heading only" : "Collapse this heading only";
            setTocCollapseButtonContent(onlyButton, collapsed ? "fa-plus" : "fa-minus", title);
            onlyButton.classList.toggle("is-collapsed", collapsed);
        }

        const levelButton = item.querySelector('[data-toc-scope="level"]');
        if (levelButton && heading) {
            const levelCollapsed = headingScopeIsFullyCollapsed(collectLevelCollapsibleHeadings(heading));
            const title = levelCollapsed ? "Expand all at this level" : "Collapse all at this level";
            setTocCollapseButtonContent(levelButton, "fa-layer-group", title);
            levelButton.classList.toggle("is-collapsed", levelCollapsed);
        }

        const ancestryButton = item.querySelector('[data-toc-scope="ancestry"]');
        if (ancestryButton && heading) {
            const ancestryCollapsed = headingScopeIsFullyCollapsed(collectAncestryCollapsibleHeadings(heading));
            const title = ancestryCollapsed ? "Expand down the ancestry" : "Collapse down the ancestry";
            setTocCollapseButtonContent(ancestryButton, "fa-sitemap", title);
            ancestryButton.classList.toggle("is-collapsed", ancestryCollapsed);
        }
    });
}

window.revealNoteHeading = revealNoteHeading;
window.enableHeadingSectionCollapse = enableHeadingSectionCollapse;

// Helper function to convert numbers to Roman numerals
function toRomanNumeral(num) {
    const values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
    const symbols = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
    
    let result = '';
    for (let i = 0; i < values.length; i++) {
        while (num >= values[i]) {
            result += symbols[i];
            num -= values[i];
        }
    }
    return result;
}

// Helper function to convert numbers to letters (A, B, C, ...)
function toLetter(num) {
    let result = '';
    while (num > 0) {
        num--; // Convert to 0-based index
        result = String.fromCharCode(65 + (num % 26)) + result;
        num = Math.floor(num / 26);
    }
    return result;
}

/**
 * 
 * In the note: scrollWithOffset so user sees it's been scrolled down pass the image
 */
function scrollWithOffset(element, offset = -70) {
    // Scrolls to the element smoothly
    element.scrollIntoView({ behavior: "smooth" });

    // After a slight delay, apply the offset
    window.addEventListener("scrollend", () => {
        window.scrollBy({ top: offset, left: 0, behavior: "smooth" });
        console.log("scrollend");
    }, { once: true });
} // scrollWithOffset

const MEDIA_ALIGN_KEYS = {
    img: "wi__brain__img_align",
    yt: "wi__brain__yt_align",
};

const MEDIA_SIZE_KEYS = {
    img: "wi__brain__img_size",
    yt: "wi__brain__yt_size",
};

function mediaTypeFromWrapper(wrapper) {
    const media = wrapper && wrapper.children[0];
    if (media && media.classList.contains("responsive-iframe-container")) return "yt";
    return "img";
}

function getMediaAlign(type) {
    let saved = "";
    try {
        saved = localStorage.getItem(MEDIA_ALIGN_KEYS[type]) || "";
    } catch (e) {}
    if (saved === "left" || saved === "right" || saved === "center") return saved;
    return "center";
}

function alignIconClass(align) {
    if (align === "left") return "fas fa-align-left";
    if (align === "right") return "fas fa-align-right";
    return "fas fa-align-center";
}

function applyMediaAlignToWrapper(wrapper, align) {
    if (!wrapper) return;
    wrapper.classList.remove("align-left", "align-center", "align-right");
    wrapper.classList.add("align-" + align);
    const btn = wrapper.querySelector(".img-align-btn");
    if (btn) {
        btn.className = alignIconClass(align) + " clickable img-align-btn";
        btn.setAttribute("aria-label", mediaTypeFromWrapper(wrapper) === "yt" ? "Align video embeds" : "Align images");
    }
}

function applyMediaAlign(type, align) {
    try {
        localStorage.setItem(MEDIA_ALIGN_KEYS[type], align);
    } catch (e) {}
    document.querySelectorAll("#summary-inner .img-wrapper").forEach((wrapper) => {
        if (mediaTypeFromWrapper(wrapper) !== type) return;
        applyMediaAlignToWrapper(wrapper, align);
    });
}

function getMediaSize(type) {
    let saved = "";
    try {
        saved = localStorage.getItem(MEDIA_SIZE_KEYS[type]) || "";
    } catch (e) {}
    if (saved === "state-1" || saved === "state-2" || saved === "default") return saved;
    return "default";
}

function applyMediaSizeToElement(media, size) {
    if (!media) return;
    media.classList.remove("state-1", "state-2", "state-3");
    if (size === "state-1" || size === "state-2") media.classList.add(size);
}

function applyMediaSize(type, size) {
    try {
        localStorage.setItem(MEDIA_SIZE_KEYS[type], size);
    } catch (e) {}
    document.querySelectorAll("#summary-inner .img-wrapper").forEach((wrapper) => {
        if (mediaTypeFromWrapper(wrapper) !== type) return;
        applyMediaSizeToElement(wrapper.children[0], size);
    });
}

function closeMediaAlignPopover() {
    const pop = document.getElementById("media-align-popover");
    if (pop) pop.remove();
    document.removeEventListener("click", onMediaAlignDocumentClick, true);
    document.removeEventListener("keydown", onMediaAlignKeydown);
}

function onMediaAlignDocumentClick(event) {
    const pop = document.getElementById("media-align-popover");
    if (!pop) return;
    if (pop.contains(event.target) || event.target.closest(".img-align-btn")) return;
    closeMediaAlignPopover();
}

function onMediaAlignKeydown(event) {
    if (event.key === "Escape") closeMediaAlignPopover();
}

function closeMediaSizePopover() {
    const pop = document.getElementById("media-size-popover");
    if (pop) pop.remove();
    document.removeEventListener("click", onMediaSizeDocumentClick, true);
    document.removeEventListener("keydown", onMediaSizeKeydown);
}

function onMediaSizeDocumentClick(event) {
    const pop = document.getElementById("media-size-popover");
    if (!pop) return;
    if (pop.contains(event.target) || event.target.closest(".img-size-btn")) return;
    closeMediaSizePopover();
}

function onMediaSizeKeydown(event) {
    if (event.key === "Escape") closeMediaSizePopover();
}

function openMediaSizePopover(anchor, type) {
    const existing = document.getElementById("media-size-popover");
    if (existing && existing.dataset.anchorId === anchor.dataset.sizeAnchor) {
        closeMediaSizePopover();
        return;
    }
    closeMediaAlignPopover();
    closeMediaSizePopover();

    if (!anchor.dataset.sizeAnchor) {
        anchor.dataset.sizeAnchor = "size-" + Math.random().toString(36).slice(2);
    }

    const current = getMediaSize(type);
    const pop = document.createElement("div");
    pop.id = "media-size-popover";
    pop.className = "media-align-popover media-size-popover";
    pop.dataset.anchorId = anchor.dataset.sizeAnchor;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", type === "yt" ? "Video embed size" : "Image size");

    const options = document.createElement("div");
    options.className = "media-align-options";
    const levels = type === "yt"
        ? [["default", "Full"], ["state-1", "Large"], ["state-2", "Medium"]]
        : [["default", "Full"], ["state-1", "80%"], ["state-2", "65%"]];
    levels.forEach(([size, label]) => {
        const choice = document.createElement("button");
        choice.type = "button";
        choice.className = "media-align-choice" + (size === current ? " is-active" : "");
        choice.dataset.size = size;
        choice.innerHTML = "<span>" + label + "</span>";
        choice.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            applyMediaSize(type, size);
            closeMediaSizePopover();
        });
        options.appendChild(choice);
    });

    const note = document.createElement("p");
    note.className = "media-align-note";
    note.textContent = type === "yt"
        ? "This size applies to all video embeds in all notes."
        : "This size applies to all images in all notes.";

    pop.appendChild(options);
    pop.appendChild(note);
    document.body.appendChild(pop);

    const rect = anchor.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let left = rect.left;
    let top = rect.bottom + 6;
    if (left + popRect.width > window.innerWidth - 8) {
        left = window.innerWidth - popRect.width - 8;
    }
    if (left < 8) left = 8;
    if (top + popRect.height > window.innerHeight - 8) {
        top = rect.top - popRect.height - 6;
    }
    pop.style.left = left + "px";
    pop.style.top = top + "px";

    document.addEventListener("click", onMediaSizeDocumentClick, true);
    document.addEventListener("keydown", onMediaSizeKeydown);
}

function openMediaAlignPopover(anchor, type) {
    closeMediaSizePopover();
    const existing = document.getElementById("media-align-popover");
    if (existing && existing.dataset.anchorId === anchor.dataset.alignAnchor) {
        closeMediaAlignPopover();
        return;
    }
    closeMediaAlignPopover();

    if (!anchor.dataset.alignAnchor) {
        anchor.dataset.alignAnchor = "align-" + Math.random().toString(36).slice(2);
    }

    const current = getMediaAlign(type);
    const pop = document.createElement("div");
    pop.id = "media-align-popover";
    pop.className = "media-align-popover";
    pop.dataset.anchorId = anchor.dataset.alignAnchor;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", type === "yt" ? "Video embed alignment" : "Image alignment");

    const options = document.createElement("div");
    options.className = "media-align-options";
    [
        ["left", "Left"],
        ["center", "Center"],
        ["right", "Right"],
    ].forEach(([align, label]) => {
        const choice = document.createElement("button");
        choice.type = "button";
        choice.className = "media-align-choice" + (align === current ? " is-active" : "");
        choice.dataset.align = align;
        choice.innerHTML = '<i class="' + alignIconClass(align) + '" aria-hidden="true"></i><span>' + label + "</span>";
        choice.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            applyMediaAlign(type, align);
            closeMediaAlignPopover();
        });
        options.appendChild(choice);
    });

    const note = document.createElement("p");
    note.className = "media-align-note";
    note.textContent = type === "yt"
        ? "This alignment applies to all video embeds in all notes."
        : "This alignment applies to all images in all notes.";

    pop.appendChild(options);
    pop.appendChild(note);
    document.body.appendChild(pop);

    const rect = anchor.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let left = rect.left;
    let top = rect.bottom + 6;
    if (left + popRect.width > window.innerWidth - 8) {
        left = window.innerWidth - popRect.width - 8;
    }
    if (left < 8) left = 8;
    if (top + popRect.height > window.innerHeight - 8) {
        top = rect.top - popRect.height - 6;
    }
    pop.style.left = left + "px";
    pop.style.top = top + "px";

    document.addEventListener("click", onMediaAlignDocumentClick, true);
    document.addEventListener("keydown", onMediaAlignKeydown);
}

/**
 * New note is loaded. Check if any settings for img or youtube iframes have been saved to apply to all persistently
 */
function loadAnyPersistentNoteConfigs() {
    // Function to process each key
    function processKey(storageKey, selector) {
        var value = localStorage.getItem(storageKey);
        
        // console.log({value});
        // debugger;
        
        if (value) {
            var classesToAdd = [];
            if (value.includes('centered')) {
                classesToAdd.push('centered');
            }
            if (value.includes('state-1')) {
                classesToAdd.push('state-1');
            }
            if (value.includes('state-2')) {
                classesToAdd.push('state-2');
            }

            var elements = document.querySelectorAll(selector);
            elements.forEach(element=>{
                if (element) {
                    classesToAdd.forEach(function (cls) {
                        element.classList.add(cls);
                    });
                }
            });
        }
    }

    // Process 'wi__brain__img'
    processKey('wi__brain__img', '.img-wrapper > img');

    // Process 'wi__brain__yt'
    processKey('wi__brain__yt', '.img-wrapper > .responsive-iframe-container');

    document.querySelectorAll("#summary-inner .img-wrapper").forEach((wrapper) => {
        const mediaType = mediaTypeFromWrapper(wrapper);
        applyMediaAlignToWrapper(wrapper, getMediaAlign(mediaType));
        applyMediaSizeToElement(wrapper.children[0], getMediaSize(mediaType));
    });
} // loadAnyPersistentNoteConfigs

/**
 * Used by openNote to add image buttons into the note
 * 
 * @function enhanceWithImageButtons
 * @param {String} id "1"
 */
function enhanceWithImageButtons(img, type) {
    // Create a wrapper div with the specified classes
    const wrapperDiv = document.createElement('div');
    wrapperDiv.className = 'img-wrapper align-center';
    wrapperDiv.dataset.mediaType = type === "yt" ? "yt" : "img";

    // Insert the image inside the wrapper div
    img.parentNode.insertBefore(wrapperDiv, img);
    wrapperDiv.appendChild(img);

    // Create the sibling div with icons
    const iconContainer = document.createElement('div');
    iconContainer.className = 'flex flex-col justify-start img-btns';

    const iconGroupA = document.createElement('div');
    iconGroupA.className = 'flex flex-col gap-6 p-2';

    // Add the icons
    const icon1 = document.createElement('i');
    icon1.className = 'fas fa-search-plus clickable';
    icon1.onclick = (event) => {
        const imgWrapper = event.target.closest(".img-wrapper")
        // const img = imgWrapper.querySelector("img");
        const img = imgWrapper.children[0];
        function removeAllStates() {
            img.classList.remove("state-1");
            img.classList.remove("state-2");
            img.classList.remove("state-3");
        }
        if (img.className.includes("state-1")) {
            removeAllStates();
            img.classList.add("state-2");
        } else if (img.className.includes("state-2")) {
            removeAllStates();
        } else {
            img.classList.add("state-1");
        }
    } // icon1

    iconGroupA.appendChild(icon1);

    const mediaType = type === "yt" ? "yt" : "img";
    const iconSize = document.createElement("i");
    iconSize.className = "fas fa-search clickable img-size-btn";
    iconSize.title = mediaType === "yt" ? "Size all video embeds" : "Size all images";
    iconSize.setAttribute("role", "button");
    iconSize.setAttribute("tabindex", "0");
    iconSize.setAttribute("aria-label", iconSize.title);
    iconSize.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        openMediaSizePopover(iconSize, mediaType);
    };
    iconSize.onkeydown = (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openMediaSizePopover(iconSize, mediaType);
        }
    };
    iconGroupA.appendChild(iconSize);

    const iconAlign = document.createElement("i");
    iconAlign.className = alignIconClass(getMediaAlign(mediaType)) + " clickable img-align-btn";
    iconAlign.title = mediaType === "yt" ? "Align video embeds" : "Align images";
    iconAlign.setAttribute("role", "button");
    iconAlign.setAttribute("tabindex", "0");
    iconAlign.setAttribute("aria-label", iconAlign.title);
    iconAlign.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        openMediaAlignPopover(iconAlign, mediaType);
    };
    iconAlign.onkeydown = (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openMediaAlignPopover(iconAlign, mediaType);
        }
    };
    iconGroupA.appendChild(iconAlign);

    const icon3 = document.createElement('i');
    icon3.className = 'fas fa-level-down-alt clickable';
    icon3.onclick = (event) => {
        const imgWrapper = event.target.closest(".img-wrapper");
        const nextLine = (imgWrapper.parentElement.id === "summary-inner" ?
            imgWrapper.nextElementSibling :
            (() => {
                let currentElement = imgWrapper;

                // Traverse up until you find the #summary-inner parent
                while (currentElement && !currentElement?.nextElementSibling) {
                    currentElement = currentElement.parentElement; // Move to the parent element
                }

                // After the loop, correctChild will hold the correct previous sibling
                // console.log(currentElement);
                const nextElementSibling = currentElement?.nextElementSibling;

                if (nextElementSibling)
                    return nextElementSibling;
                else
                    return null;
            })(imgWrapper)
        );
        // nextLine.scrollIntoView({ behavior: "smooth", top:"-40px" });
        // debugger;
        scrollWithOffset(nextLine);
    } // icon3
    iconGroupA.appendChild(icon3);

    // Append the icon div as a sibling to the image's wrapper div
    iconContainer.append(iconGroupA);
    wrapperDiv.append(iconContainer);
    applyMediaAlignToWrapper(wrapperDiv, getMediaAlign(mediaType));
    applyMediaSizeToElement(img, getMediaSize(mediaType));
} // enhanceWithImageButtons

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * Remove custom preview payloads before MarkdownIt sees them. This lets a
 * payload contain multiple lines, Markdown, and HTML without rendering it in
 * the note or allowing its block syntax to split the custom preview token.
 */
function extractCustomWikiPreviews(markdownText) {
    const previews = [];
    const source = String(markdownText || '');
    const customPreviewPattern = /\[\[([^\]\r\n]+?)\]\]##([\s\S]*?)##/g;

    const markdown = source.replace(customPreviewPattern, (match, rawLabel, previewText, offset) => {
        if (isMarkdownCodePosition(source, offset)) return match;

        const label = rawLabel.trim();
        if (!label) return match;

        const placeholder = `\uE000DEVBRAINPREVIEW${previews.length}\uE001`;
        previews.push({ placeholder, label, previewText });
        return placeholder;
    });

    return { markdown, previews };
}

/**
 * Obsidian aliases and heading suffixes must not be part of ?open=.
 * [[Note|Alias]] and [[Note#Heading|Alias]] both open Note.
 */
function wikiNoteFilename(raw) {
    const target = String(raw || '').split('|')[0].split('#')[0].trim();
    return target.split('/').pop().replace(/\.md$/i, '').replace(/\.json$/i, '').trim();
}

function wikiNoteLabel(raw) {
    const text = String(raw || '');
    const pipe = text.indexOf('|');
    if (pipe === -1) return wikiNoteFilename(text);
    return text.slice(pipe + 1).trim() || wikiNoteFilename(text);
}

/**
 * Lift [[wiki links]] out before MarkdownIt so table cells are not split on `|`.
 */
function extractObsidianWikiLinks(markdownText) {
    const links = [];
    const source = String(markdownText || '');
    const markdown = source.replace(/\[\[([^\]\r\n]+?)\]\]/g, (match, raw, offset) => {
        if (offset > 0 && source[offset - 1] === '!') return match;
        if (isMarkdownCodePosition(source, offset)) return match;
        const filename = wikiNoteFilename(raw);
        if (!filename) return match;
        const placeholder = `\uE000DEVBRAINWIKI${links.length}\uE001`;
        links.push({ filename, label: wikiNoteLabel(raw) });
        return placeholder;
    });
    return { markdown, links };
}

/**
 * Keep syntax examples inside fenced and inline code literal.
 */
function isMarkdownCodePosition(markdownText, position) {
    const htmlPrefix = markdownText.slice(0, position).toLowerCase();
    const insideHtmlCode = ['code', 'pre'].some(tag => {
        return htmlPrefix.lastIndexOf(`<${tag}`) > htmlPrefix.lastIndexOf(`</${tag}>`);
    });
    if (insideHtmlCode) return true;

    const lines = markdownText.slice(0, position).split(/\r?\n/);
    let activeFence = null;

    for (const line of lines.slice(0, -1)) {
        const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
        if (!fenceMatch) continue;

        const marker = fenceMatch[1];
        if (!activeFence) {
            activeFence = { character: marker[0], length: marker.length };
        } else if (marker[0] === activeFence.character && marker.length >= activeFence.length) {
            activeFence = null;
        }
    }

    if (activeFence) return true;

    const currentLine = lines[lines.length - 1];
    let inlineDelimiterLength = 0;
    for (let i = 0; i < currentLine.length;) {
        if (currentLine[i] !== '`') {
            i++;
            continue;
        }

        let end = i;
        while (currentLine[end] === '`') end++;
        const runLength = end - i;
        if (inlineDelimiterLength === 0) inlineDelimiterLength = runLength;
        else if (runLength === inlineDelimiterLength) inlineDelimiterLength = 0;
        i = end;
    }

    return inlineDelimiterLength > 0;
}

/**
 * Convert preview placeholders and standard wiki links after MarkdownIt has
 * rendered the note.
 *
 * [[DOCUMENT NAME]]                  -> linked note preview
 * [[DOCUMENT NAME|Alias]]            -> same note; alias is display text only
 * [[TEXT]]##This is preview text##   -> custom text preview
 *
 * Processing text nodes keeps standard wiki syntax out of code blocks and
 * lets the DOM handle escaping for link labels and preview text.
 */
function replaceWikiLinksWithPreviews(htmlString, customPreviews = [], wikiLinks = []) {
    const template = document.createElement('template');
    template.innerHTML = htmlString;

    const textNodes = [];
    const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
    let textNode;
    while ((textNode = walker.nextNode())) {
        const parent = textNode.parentElement;
        if (parent && !parent.closest('a, code, pre, script, style')) {
            textNodes.push(textNode);
        }
    }

    const wikiPreviewPattern = /\uE000DEVBRAINPREVIEW(\d+)\uE001|\uE000DEVBRAINWIKI(\d+)\uE001|\[\[([^\]\r\n]+?)\]\]/g;

    textNodes.forEach(node => {
        const source = node.nodeValue;
        wikiPreviewPattern.lastIndex = 0;
        if (!wikiPreviewPattern.test(source)) return;

        wikiPreviewPattern.lastIndex = 0;
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        let match;

        while ((match = wikiPreviewPattern.exec(source)) !== null) {
            fragment.appendChild(document.createTextNode(source.slice(cursor, match.index)));

            const customPreview = match[1] !== undefined
                ? customPreviews[Number(match[1])]
                : null;
            const extractedWiki = match[2] !== undefined
                ? wikiLinks[Number(match[2])]
                : null;
            const leftoverWiki = match[3] !== undefined
                ? { filename: wikiNoteFilename(match[3]), label: wikiNoteLabel(match[3]) }
                : null;

            if (match[1] !== undefined && !customPreview) {
                fragment.appendChild(document.createTextNode(match[0]));
                cursor = wikiPreviewPattern.lastIndex;
                continue;
            }

            const link = document.createElement('a');

            if (customPreview) {
                link.textContent = wikiNoteLabel(customPreview.label);
                link.href = '#';
                link.dataset.customPreview = customPreview.previewText.trim();
            } else {
                const wiki = extractedWiki || leftoverWiki;
                if (!wiki || !wiki.filename) {
                    fragment.appendChild(document.createTextNode(match[0]));
                    cursor = wikiPreviewPattern.lastIndex;
                    continue;
                }
                link.textContent = wiki.label;
                link.target = '_blank';
                link.href = `${window.openURL}${encodeURIComponent(wiki.filename)}`;
            }

            fragment.appendChild(link);
            cursor = wikiPreviewPattern.lastIndex;
        }

        fragment.appendChild(document.createTextNode(source.slice(cursor)));
        node.replaceWith(fragment);
    });

    return template.innerHTML;
}

function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        const next = text[i + 1];

        if (inQuotes) {
            if (c === '"' && next === '"') {
                cell += '"';
                i++;
            } else if (c === '"') {
                inQuotes = false;
            } else {
                cell += c;
            }
        } else if (c === '"') {
            inQuotes = true;
        } else if (c === ',') {
            row.push(cell);
            cell = '';
        } else if (c === '\r' && next === '\n') {
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
            i++;
        } else if (c === '\n') {
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
        } else {
            cell += c;
        }
    }

    row.push(cell);
    if (!(row.length === 1 && row[0] === '' && rows.length > 0)) {
        rows.push(row);
    }

    while (rows.length && rows[rows.length - 1].every(c => c === '')) {
        rows.pop();
    }

    return rows;
}

function csvToHtmlTable(csvText) {
    const rows = parseCsvRows(csvText);
    if (!rows.length) {
        return '<p><em>(empty file)</em></p>';
    }

    let html = '<div class="csv-data-view"><table class="csv-table">';
    html += '<thead><tr>';
    rows[0].forEach(cell => {
        html += `<th>${escapeHtml(cell)}</th>`;
    });
    html += '</tr></thead>';

    if (rows.length > 1) {
        html += '<tbody>';
        rows.slice(1).forEach(row => {
            html += '<tr>';
            row.forEach(cell => {
                html += `<td>${escapeHtml(cell)}</td>`;
            });
            html += '</tr>';
        });
        html += '</tbody>';
    }

    html += '</table></div>';
    return html;
}

function renderCsvAsNote({ csvContent, title, summaryInnerEl }) {
    parent.document.querySelector(".side-by-side-possible.hidden")?.classList?.remove("hidden");
    summaryInnerEl.classList.remove("hidden");

    const displayTitle = title.replace(/\.csv$/i, '');
    const summaryHTML = '<p>This is the data:</p>' + csvToHtmlTable(csvContent);

    document.getElementById("summary-title").textContent = displayTitle;
    document.getElementById("summary-collapser").classList.remove("hidden");
    document.getElementById("summary-collapser").classList.add("stated");
    document.getElementById("summary-sharer").classList.remove("hidden");
    document.getElementById("summary-outer").classList.remove("hidden");

    summaryInnerEl.innerHTML = summaryHTML;

    window.document.getElementById("explore-curriculum").scrollIntoView({
        behavior: "smooth",
    });

    const tocEl = window.document.querySelector("#toc");
    tocEl.classList.remove('toc-numbered');
    setTableOfContents(tocEl, summaryInnerEl);

    const notePanel = window.document.querySelector("#summary-inner");
    const parentWindow = window;
    parentWindow.removeScrollProgressMarkers(notePanel);
    parentWindow.hydrateAnimationOnProgressMarkers(notePanel);
    parentWindow.addScrollProgressMarkers(notePanel);

    const summaryCollapser = document.getElementById("summary-collapser");
    if (!summaryCollapser.className.includes("stated")) {
        summaryCollapser.click();
    }

    loadAnyPersistentNoteConfigs();
    document.dispatchEvent(new Event('noteOpened'));
}

/**
 * @function openNote
 * @param {String} id "1"
 * @param {String} yamlTextish "title: ...\nhtml: ..."
 * 
 */
function openNote(id) {
    window.currentNoteId = id;
    fetch("local-open.php?id=" + id)
        .then(response => response.text()).then((yamlTextish) => {
            const titleMatch = yamlTextish.match(/^title:\s*(.*?)\n/);
            const htmlMatch = yamlTextish.match(/^html:\s*\|([\s\S]*)/m);

            // Extract the title
            let title = titleMatch ? titleMatch[1].replace(/^ {2}/gm, '') : null;
            const rawFilename = title ? title.trim() : '';
            title = title?.replace(/\.md$/i, ""); // Remove .md from the title
            title = title?.replace(/\.json$/i, ""); // Remove .json from the title
            if (!title) { title = ""; }

            // Extract and clean up HTML content
            let summary = htmlMatch ? htmlMatch[1].replace(/^ {2}/gm, '') : null;
            
            // Check if this is a blocked private file
            if (summary && summary.trim() === '__PRIVATE_BLOCKED__') {
                handlePrivateBlockedContent(title, id);
                return;
            }

            if (summary) {
                summary = summary.trim();
            }

            if (/\.quiz\.csv$/i.test(rawFilename)) {
                if (typeof openQuiz === 'function') {
                    openQuiz(id);
                    return;
                }
            }

            if (/\.csv$/i.test(rawFilename) && !/\.quiz\.csv$/i.test(rawFilename)) {
                const summaryInnerEl = parent.document.querySelector("#summary-inner");
                summaryInnerEl.classList.remove("kanban-note-open");
                summaryInnerEl.classList.remove("quiz-note-open");
                renderCsvAsNote({ csvContent: summary || '', title: rawFilename, summaryInnerEl });
                return;
            }
            
            console.log('Initial summary (raw):', JSON.stringify(summary));
            console.log('Initial summary length:', summary?.length);

            // Trim any leading/trailing whitespace before checking for frontmatter
            if (summary) {
                summary = summary.trim();
            }

            // Extract frontmatter from the HTML content
            const frontmatterMatch = summary?.match(/^---\n([\s\S]*?)\n---/);
            console.log('Frontmatter match:', frontmatterMatch);
            console.log('Frontmatter regex test:', /^---\n([\s\S]*?)\n---/.test(summary));
            console.log('First 20 chars of summary:', summary?.substring(0, 20));
            
            const frontmatter = frontmatterMatch ? frontmatterMatch[1] : '';
            console.log('Frontmatter content:', frontmatter);
            
            // Parse frontmatter properties
            const frontmatterProps = {};
            if (frontmatter) {
                frontmatter.split('\n').forEach(line => {
                    const [key, ...valueParts] = line.split(':');
                    if (key && valueParts.length) {
                        frontmatterProps[key.trim()] = valueParts.join(':').trim();
                    }
                });
            }
            console.log('Parsed frontmatter props:', frontmatterProps);

            // Remove frontmatter from content before processing
            if (frontmatterMatch) {
                // Count the number of lines in the frontmatter (including the --- markers)
                const frontmatterLines = frontmatterMatch[0].split('\n').length;
                // Split the content into lines
                const contentLines = summary.split('\n');
                // Remove the frontmatter lines from the start
                summary = contentLines.slice(frontmatterLines).join('\n');
                console.log('Summary after removing frontmatter:', summary);
            }

            parent.document.querySelector(".side-by-side-possible.hidden")?.classList?.remove("hidden");

            // Show notes in textarea

            let summaryInnerEl = parent.document.querySelector("#summary-inner");
            summaryInnerEl.classList.remove("hidden");
            summaryInnerEl.classList.remove("kanban-note-open");
            summaryInnerEl.classList.remove("quiz-note-open");

            if (typeof renderKanbanBoard === "function" && renderKanbanBoard({
                markdown: summary,
                title: title,
                filename: rawFilename,
                noteId: id,
                summaryInnerEl: summaryInnerEl,
                frontmatterProps: frontmatterProps
            })) {
                return;
            }

            var md = window.markdownit({
                html: true,
                linkify: {
                    encode: true
                },
                breaks: false,
                typographer: false
            }).use(window.MarkdownItLatex)
                .use(window.markdownItAnchor, {
                    level: [1, 2, 3, 4, 5, 6], // Apply to all heading levels
                    slugify: function (s) {
                        s = s.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-]/g, '');

                        if(s?.length) {
                            if (!/[a-zA-Z]/.test(s[0])) {
                                s = "at" + s;
                            }
                        }

                        return s;

                    },
                    permalink: true,
                    permalinkHref: (slug, state) => {
                        let s = slug;
                        href = "javascript:window.shareTutorialSection('?open=" + encodeURI(title) + "#" + s + "');"; // ?open=Data%20Lake.md#Section1
                        return href;
                    },
                    permalinkSymbol: '🔗' // Set to true if you want a permalink symbol
                    // Other options as needed
                });

            const customPreviewData = extractCustomWikiPreviews(summary);
            summary = customPreviewData.markdown;

            // md.renderer.rules.newline = (tokens, idx) => {
            //     return '\n';
            // };

            // Fixes: I have separate lines in md format. How come they're run-on's when rendered with markdown?
            // Principle: Markdown's Line Break Rules: In Markdown, simply pressing "Enter" once at the end of a line does not create a new paragraph or line break in the rendered output. Instead, lines directly below each other without an empty line between them are treated as part of the same paragraph and are joined together.
            // Solution: Add two spaces at the end of each line to force a line break, unless the adjacent line is a blank line.
            if(summary) {
                summary = (function doubleNewLine(text) {
                    return text.replace(/(.+)(\n)(?!\n)/g, "$1  \n");
                })(summary);
            }
            
            // Obsidian glitch where pasted images are in the format of links
            // Thus preventing MarkdownIt from rendering them as images
            // ![[Pasted image 20250130224740.png]] => ![](Pasted image 20250130224740.png)
            if(summary) {
                summary = (function pastedImagesToImg(text) {
                    // OLD: Convert Obsidian pasted image format to standard markdown image format
                    // text = text.replace(/!\[\[Pasted image ([^\]]+)\]\]/g, '![](Pasted image $1)');

                    // NEW: Go by file extension and not starting with http
                    text = text.replace(/!\[\[(?!http)([^\/\]]+\.(png|bmp|jpg|jpeg|gif))\]\]/gi, '![]($1)');

                    // Replace spaces with encoded spaces in image filenames
                    text = text.replace(/!\[\]\(([^)]*)\)/g, (match, p1) => {
                        return `![](${p1.replace(/ /g, '%20')})`;
                    });
                    return text;
                })(summary);
            }

            // Convert Obsidian highlight syntax ==text== to <mark>text</mark>
            if(summary) {
                summary = (function convertHighlights(text) {
                    // Match ==text== but not inside code blocks
                    return text.replace(/==([^=]+)==/g, '<mark>$1</mark>');
                })(summary);
            }

            // Convert strikethrough syntax ~~text~~ to <del>text</del>
            if(summary) {
                summary = (function convertStrikethrough(text) {
                    // Match ~~text~~ but not inside code blocks
                    return text.replace(/~~([^~]+)~~/g, '<del>$1</del>');
                })(summary);
            }

            summary = convertNotesToDetails(summary, md);
            
            // Add your text transformations here
            if(summary) {
                // Replace $...$ with @...@ for LaTeX content, preserving surrounding whitespace
                summary = (function yourTextTransformation(text) {
                    text = text.replace(/(\s|^)\$([^$]+)\$(\s|$)/g, '$1`@$2@`$3');
                    return text;
                })(summary);

                // Center layout if requested in frontmatter yaml (brain_layout: center)
                if(frontmatterProps?.brain_layout === "center") {
                    summary = (function centerLayout(text) {
                        text = "<center>" + text + "</center>";
                        return text;
                    })(summary);
                }
            }

            // Check for AGE encryption before rendering
            console.log('🔍 Checking for AGE encryption...', {
                hasEncryptionManager: !!window.encryptionManager,
                summaryLength: summary?.length,
                summaryPreview: summary?.substring(0, 100) + '...',
                isAgeEncrypted: window.encryptionManager?.isAgeEncrypted(summary)
            });
            
            if (window.encryptionManager && window.encryptionManager.isAgeEncrypted(summary)) {
                console.log('🔒 AGE encryption detected! Handling encrypted content...');
                handleEncryptedContent(summary, title, summaryInnerEl, frontmatterProps);
                return; // Exit early for encrypted content
            } else {
                console.log('📄 No encryption detected, rendering normally...');
            }

            const wikiLinkData = extractObsidianWikiLinks(summary);
            summary = wikiLinkData.markdown;

            var summaryHTML = md.render(summary);

            // Img src domain with base url (only for images without a domain):
            summaryHTML = summaryHTML.replace(/\<img src="([^"]+)"/g, function(match, p1) {
                // Skip images that already have a protocol (full URLs)
                if (p1.startsWith('http://') || p1.startsWith('https://')) {
                    return match;
                }
                return rewriteLocalNoteImageTag(p1);
            });

            document.getElementById("summary-title").textContent = title;
            document.getElementById("summary-collapser").classList.remove("hidden");
            document.getElementById("summary-collapser").classList.add("stated");
            document.getElementById("summary-sharer").classList.remove("hidden");
            document.getElementById("summary-outer").classList.remove("hidden");
            // parent.document.querySelector("#dashboard").classList.add("active");

            // When copied HTML from W3School to Obsidian, it's a special space character. 
            // This special space character will get rid of // from https:// in src
            // So lets convert back to typical space

            summaryHTML = summaryHTML.replaceAll(/\xA0/g, " ");

            summaryHTML = replaceWikiLinksWithPreviews(summaryHTML, customPreviewData.previews, wikiLinkData.links);


            summaryInnerEl.innerHTML = summaryHTML;
            bindNoteImageFallbacks(summaryInnerEl);

            // Apply hierarchical indentation based on heading levels
            applyHierarchicalIndentationWithResets(summaryInnerEl);

            // Re-scan for link popover previews after content is loaded
            if (window.linkPopoverPreview) {
                window.linkPopoverPreview.rescan();
            }

            // setTimeout(() => {
                // target blank for links
                summaryInnerEl.querySelectorAll("a").forEach(a => {
                    if (a.href.includes(window.openURL) || a.href.includes("localhost") || a.innerText.includes("🔗"))
                        return true;

                    a.setAttribute("target", "_blank");


                    // Exit quickly if this is the wrong type of URL
                    if (a.protocol !== 'http:' && a.protocol !== 'https:') {
                        // Good
                    } else if (a.hostname.includes('youtube.com') || a.hostname.includes('youtu.be')) {
                        // Find the ID of the YouTube video
                        var id, matches;
                        if (a.hostname.includes('youtube.com')) {
                            // For URLs like https://www.youtube.com/watch?v=xLrLlu6KDss
                            matches = a.search.match(/[?&]v=([^&]*)/);
                            id = matches && matches[1];
                            
                            // Handle YouTube Shorts URLs like https://www.youtube.com/shorts/xLrLlu6KDss
                            if (!id && a.pathname.includes('/shorts/')) {
                                matches = a.pathname.match(/\/shorts\/([^/?]+)/);
                                id = matches && matches[1];
                            }
                            
                            // Handle YouTube Live URLs like https://www.youtube.com/live/xLrLlu6KDss
                            if (!id && a.pathname.includes('/live/')) {
                                matches = a.pathname.match(/\/live\/([^/?]+)/);
                                id = matches && matches[1];
                            }
                        } else if (a.hostname.includes('youtu.be')) {
                            // For URLs like https://youtu.be/xLrLlu6KDss or https://youtu.be/xLrLlu6KDss?si=xxx
                            // Extract just the video ID, ignoring query parameters
                            id = a.pathname.substr(1).split('?')[0];
                        }

                        // Check that the ID only has valid YouTube ID characters (alphanumeric, hyphen, underscore)
                        // to prevent XSS vulnerabilities.
                        var validatedID;
                        if (id && id.match(/^[a-zA-Z0-9_-]+$/)) {
                            validatedID = id;
                        }

                        // Add the embedded YouTube video, and remove the link.
                        // Use youtube-nocookie.com for privacy-enhanced mode and add referrerpolicy to fix Error 153.
                        // Share links use t=60s; the embed player only seeks when given start in whole seconds.
                        if (validatedID) {
                            $(a).before(youtubeEmbedHtml(validatedID, a));
                            const $ytWrapper = $(a).prev('.responsive-iframe-container');
                            enhanceWithImageButtons($ytWrapper[0], "yt");
                            $(a).remove();
                        }

                    } // ^ youtube


                }) // for all a in the tutorial
            // }, 250);

            // Scroll up
            // Jump up to content
            // window.document.getElementById("summary-title").scrollIntoView();
            window.document.getElementById("explore-curriculum").scrollIntoView({
                behavior: "smooth",
            });

            // Image buttons
            window.document
                .querySelector("#summary-inner")
                .querySelectorAll('img').forEach(img => {
                    if (img.classList.contains("youtube-facade-poster")) return;
                    enhanceWithImageButtons(img, "img");
                });
            bindYoutubeFacades(summaryInnerEl);

            // Render table of contents at top right
            let tocEl = window.document.querySelector("#toc")
            let markdownContentEl = window.document.querySelector("#summary-inner")
            // Reset TOC numbering class for new note
            tocEl.classList.remove('toc-numbered');
            enableHeadingSectionCollapse(markdownContentEl);
            setTableOfContents(tocEl, markdownContentEl);

            // Add progress markers on the left
            const notePanel = window.document.querySelector("#summary-inner");
            const parentWindow = window;
            parentWindow.removeScrollProgressMarkers(notePanel);
            parentWindow.hydrateAnimationOnProgressMarkers(notePanel);
            parentWindow.addScrollProgressMarkers(notePanel);

            // If had been collapsed, make it not collapsed
            var summaryCollapser = document.getElementById("summary-collapser");
            if (!summaryCollapser.className.includes("stated")) {
                summaryCollapser.click();
            }

            // Load any persistent settings for images and Youtube embeds
            loadAnyPersistentNoteConfigs();

            // Dispatch noteOpened event
            document.dispatchEvent(new Event('noteOpened'));

            // Initialize mindmap feature after content is loaded
            if (typeof initializeMindmapFeature === 'function') {
                initializeMindmapFeature();
            }
            if (typeof onMarkdownContentUpdated === 'function') {
                onMarkdownContentUpdated();
            }

            try {
                setTimeout(function () {
                    var pres = document.querySelectorAll("pre>code");
                    for (var i = 0; i < pres.length; i++) {
                        hljs.highlightBlock(pres[i]);
                    }
                    
                    // Add line numbers and copy button to code blocks
                    addLineNumbersToCodeBlocks();
                }, 10);
            } catch(e) {
                console.log("Error highlighting code blocks", e);
            }
            
            // Make frontmatter properties accessible globally
            window.currentNoteFrontmatter = frontmatterProps;
        }) // fetch md
}; // openNote

/**
 * Add line numbers and copy button to all code blocks
 * Creates a line numbers gutter on the left side and copy button on top-right
 */
function addLineNumbersToCodeBlocks() {
    const codeBlocks = document.querySelectorAll('#summary-inner pre > code');
    
    codeBlocks.forEach(function(codeElement) {
        const preElement = codeElement.parentElement;
        
        // Skip if already has line numbers
        if (preElement.classList.contains('has-line-numbers')) {
            return;
        }
        
        // Mark as processed
        preElement.classList.add('has-line-numbers');
        
        // Get the code text and split into lines
        const codeText = codeElement.textContent;
        const lines = codeText.split('\n');
        
        // Remove trailing empty line if exists (common in code blocks)
        if (lines.length > 0 && lines[lines.length - 1] === '') {
            lines.pop();
        }
        
        // Create line numbers container
        const lineNumbersDiv = document.createElement('div');
        lineNumbersDiv.className = 'line-numbers-gutter';
        
        // Generate line numbers
        for (let i = 1; i <= lines.length; i++) {
            const lineNum = document.createElement('span');
            lineNum.className = 'line-number';
            lineNum.textContent = i;
            lineNumbersDiv.appendChild(lineNum);
        }
        
        // Create copy button
        const copyButton = document.createElement('button');
        copyButton.className = 'code-copy-btn';
        copyButton.innerHTML = '<i class="fa fa-copy"></i> Copy';
        copyButton.title = 'Copy to clipboard';
        
        // Add click handler for copy functionality
        copyButton.addEventListener('click', function() {
            const textToCopy = codeElement.textContent;
            
            navigator.clipboard.writeText(textToCopy).then(function() {
                // Success - show checkmark
                copyButton.innerHTML = '<i class="fa fa-check"></i> Copied!';
                copyButton.classList.add('copied');
                
                // Reset after 2 seconds
                setTimeout(function() {
                    copyButton.innerHTML = '<i class="fa fa-copy"></i> Copy';
                    copyButton.classList.remove('copied');
                }, 2000);
            }).catch(function(err) {
                // Fallback for older browsers
                const textarea = document.createElement('textarea');
                textarea.value = textToCopy;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                try {
                    document.execCommand('copy');
                    copyButton.innerHTML = '<i class="fa fa-check"></i> Copied!';
                    copyButton.classList.add('copied');
                    setTimeout(function() {
                        copyButton.innerHTML = '<i class="fa fa-copy"></i> Copy';
                        copyButton.classList.remove('copied');
                    }, 2000);
                } catch (e) {
                    console.error('Copy failed:', e);
                }
                document.body.removeChild(textarea);
            });
        });
        
        // Wrap the code block structure
        const wrapper = document.createElement('div');
        wrapper.className = 'code-block-wrapper';
        
        // Insert wrapper before pre element
        preElement.parentNode.insertBefore(wrapper, preElement);
        
        // Move pre element into wrapper and add components
        wrapper.appendChild(copyButton);
        wrapper.appendChild(lineNumbersDiv);
        wrapper.appendChild(preElement);
    });
}

function addScrollProgressMarkers(div) {
    const windowHeight = window.innerHeight;
    const divHeight = div.scrollHeight;
    let percentageMarkers = [];

    // Determine how many markers to add based on div height vs. window height
    if (divHeight > 3 * windowHeight) {
        percentageMarkers = [10, 20, 30, 40, 50, 60, 70, 80, 90];
    } else if (divHeight > 2 * windowHeight) {
        percentageMarkers = [25, 50, 75];
    } else if (divHeight > windowHeight) {
        percentageMarkers = [33, 66];
    }

    // Create marker elements and position them
    percentageMarkers.forEach(percentage => {
        const marker = document.createElement('div');
        marker.classList.add('scroll-marker');
        marker.style.top = `${(percentage / 100) * divHeight}px`;
        marker.textContent = `${percentage}%`;

        div.appendChild(marker);
    });

} // addScrollProgressMarkers

function hydrateAnimationOnProgressMarkers(div) {
    window.addEventListener('scroll', hydrateAnimationScrollHandler.bind(this, div));
    window.addEventListener('resize', () => {

        removeScrollProgressMarkers();
        addScrollProgressMarkers(div);
        hydrateAnimationScrollHandler(div);

    });
} // hydrateAnimationOnProgressMarkers

function hydrateAnimationScrollHandler(div) {
    // Update markers' opacity based on scroll position, with only those in top quarter visible
    const divRect = div.getBoundingClientRect(); // Get div's position relative to viewport
    document.querySelectorAll('.scroll-marker').forEach((marker, i) => {
        const markerRect = marker.getBoundingClientRect(); // Marker position relative to viewport

        // Check if marker falls within the top quarter of the viewport
        if (markerRect.top <= window.innerHeight / 4) {
            marker.classList.add("past");
        } else {
            marker.classList.remove("past");
        }
    });
} // hydrateAnimationScrollHandler

function removeScrollProgressMarkers(div) {
    // Select all markers within the div
    const markers = document.querySelectorAll('.scroll-marker');

    // Remove each marker element
    markers.forEach(marker => marker.remove());

    // Optionally, remove the scroll event listener if it's no longer needed
    window.removeEventListener('scroll', hydrateAnimationScrollHandler);
} // removeScrollProgressMarkers

/**
 * Apply hierarchical indentation to content based on heading levels
 * @param {HTMLElement} container - The container element with rendered markdown
 */
function applyHierarchicalIndentation(container) {
    const elements = Array.from(container.children);
    const headingLevels = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'];
    
    // Create a new container for the restructured content
    const newContainer = document.createElement('div');
    
    let i = 0;
    while (i < elements.length) {
        const element = elements[i];
        const tagName = element.tagName;
        
        if (headingLevels.includes(tagName)) {
            const headingLevel = parseInt(tagName[1]);
            const indentLevel = Math.max(0, headingLevel - 2);
            
            // Create a wrapper for this section
            const sectionWrapper = document.createElement('div');
            sectionWrapper.classList.add('heading-section');
            sectionWrapper.classList.add(`indent-level-${indentLevel}`);
            
            // Add the heading to the wrapper
            const headingClone = element.cloneNode(true);
            sectionWrapper.appendChild(headingClone);
            
            // Collect content and process nested headings
            let j = i + 1;
            const sectionContent = [];
            
            while (j < elements.length) {
                const nextElement = elements[j];
                const nextTagName = nextElement.tagName;
                
                if (headingLevels.includes(nextTagName)) {
                    const nextHeadingLevel = parseInt(nextTagName[1]);
                    if (nextHeadingLevel <= headingLevel) {
                        break; // Stop if we hit a heading of same or higher level
                    }
                }
                
                sectionContent.push(nextElement.cloneNode(true));
                j++;
            }
            
            // If there's content in this section, recursively process it
            if (sectionContent.length > 0) {
                const contentContainer = document.createElement('div');
                sectionContent.forEach(el => contentContainer.appendChild(el));
                
                // Recursively apply indentation to nested content
                applyHierarchicalIndentationRecursive(contentContainer, headingLevel);
                
                // Add the processed content to the section wrapper
                Array.from(contentContainer.children).forEach(child => {
                    sectionWrapper.appendChild(child);
                });
            }
            
            newContainer.appendChild(sectionWrapper);
            i = j;
        } else {
            // Non-heading element at root level
            newContainer.appendChild(element.cloneNode(true));
            i++;
        }
    }
    
    // Replace the original content
    container.innerHTML = '';
    Array.from(newContainer.children).forEach(child => {
        container.appendChild(child);
    });
} // applyHierarchicalIndentation

/**
 * Recursively apply hierarchical indentation to nested content
 * @param {HTMLElement} container - The container element with content
 * @param {number} parentLevel - The heading level of the parent section
 */
function applyHierarchicalIndentationRecursive(container, parentLevel) {
    const elements = Array.from(container.children);
    const headingLevels = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'];
    
    const processedElements = [];
    
    let i = 0;
    while (i < elements.length) {
        const element = elements[i];
        const tagName = element.tagName;
        
        if (headingLevels.includes(tagName)) {
            const headingLevel = parseInt(tagName[1]);
            
            // Only process headings that are deeper than the parent level
            if (headingLevel > parentLevel) {
                const indentLevel = Math.max(0, headingLevel - 2);
                
                // Create a wrapper for this nested section
                const sectionWrapper = document.createElement('div');
                sectionWrapper.classList.add('heading-section');
                sectionWrapper.classList.add(`indent-level-${indentLevel}`);
                
                // Add the heading to the wrapper
                const headingClone = element.cloneNode(true);
                sectionWrapper.appendChild(headingClone);
                
                // Collect content for this nested section
                let j = i + 1;
                const sectionContent = [];
                
                while (j < elements.length) {
                    const nextElement = elements[j];
                    const nextTagName = nextElement.tagName;
                    
                    if (headingLevels.includes(nextTagName)) {
                        const nextHeadingLevel = parseInt(nextTagName[1]);
                        if (nextHeadingLevel <= headingLevel) {
                            break; // Stop if we hit a heading of same or higher level
                        }
                    }
                    
                    sectionContent.push(nextElement.cloneNode(true));
                    j++;
                }
                
                // If there's content in this nested section, recursively process it
                if (sectionContent.length > 0) {
                    const contentContainer = document.createElement('div');
                    sectionContent.forEach(el => contentContainer.appendChild(el));
                    
                    // Recursively apply indentation to even deeper nested content
                    applyHierarchicalIndentationRecursive(contentContainer, headingLevel);
                    
                    // Add the processed content to the section wrapper
                    Array.from(contentContainer.children).forEach(child => {
                        sectionWrapper.appendChild(child);
                    });
                }
                
                processedElements.push(sectionWrapper);
                i = j;
            } else {
                // Heading at same or higher level - shouldn't happen in this context
                processedElements.push(element.cloneNode(true));
                i++;
            }
        } else {
            // Non-heading element
            processedElements.push(element.cloneNode(true));
            i++;
        }
    }
    
    // Replace the container content with processed elements
    container.innerHTML = '';
    processedElements.forEach(element => {
        container.appendChild(element);
    });
} // applyHierarchicalIndentationRecursive

/**
 * Apply hierarchical indentation with support for reset markers (<<<)
 * @param {HTMLElement} container - The container element with rendered markdown
 */
function applyHierarchicalIndentationWithResets(container) {
    // First, find all elements that contain the reset marker
    const allElements = Array.from(container.querySelectorAll('*'));
    const resetMarkers = [];
    
    // Look for paragraphs or other elements that contain only "<<<" 
    allElements.forEach((element, index) => {
        if (element.textContent.trim() === '<<<') {
            resetMarkers.push(element);
        }
    });
    
    // If no reset markers found, use the original function
    if (resetMarkers.length === 0) {
        applyHierarchicalIndentation(container);
        return;
    }
    
    // Split content into sections based on reset markers
    const sections = [];
    const containerChildren = Array.from(container.children);
    let currentSection = [];
    
    containerChildren.forEach(child => {
        if (resetMarkers.includes(child)) {
            // This is a reset marker - finish current section and start new one
            if (currentSection.length > 0) {
                sections.push(currentSection);
                currentSection = [];
            }
            // Don't include the reset marker in any section
        } else {
            currentSection.push(child);
        }
    });
    
    // Add the last section if it has content
    if (currentSection.length > 0) {
        sections.push(currentSection);
    }
    
    // Clear the container
    container.innerHTML = '';
    
    // Process each section independently
    sections.forEach(sectionElements => {
        // Create a temporary container for this section
        const sectionContainer = document.createElement('div');
        sectionElements.forEach(element => {
            sectionContainer.appendChild(element.cloneNode(true));
        });
        
        // Apply hierarchical indentation to this section
        applyHierarchicalIndentation(sectionContainer);
        
        // Add the processed section back to the main container
        Array.from(sectionContainer.children).forEach(child => {
            container.appendChild(child);
        });
    });
} // applyHierarchicalIndentationWithResets

/**
 * Handle encrypted content display and decryption
 */
function handleEncryptedContent(encryptedContent, title, summaryInnerEl, frontmatterProps) {
    // Set title
    document.getElementById("summary-title").textContent = title;
    document.getElementById("summary-collapser").classList.remove("hidden");
    document.getElementById("summary-collapser").classList.add("stated");
    document.getElementById("summary-sharer").classList.remove("hidden");
    document.getElementById("summary-outer").classList.remove("hidden");

    // Show encrypted content indicator
    const encryptedIndicator = `
        <div class="encrypted-content-indicator">
            <i class="fas fa-lock"></i>
            <div>
                <div class="font-semibold">This note contains encrypted content</div>
                <div class="text-sm opacity-75">Enter the password to decrypt and view the content</div>
            </div>
            <button onclick="requestDecryption('${title.replace(/'/g, "\\'")}')">
                <i class="fas fa-unlock"></i> Decrypt
            </button>
        </div>
    `;

    summaryInnerEl.innerHTML = encryptedIndicator;

    // Scroll to content
    window.document.getElementById("explore-curriculum").scrollIntoView({
        behavior: "smooth",
    });

    // Store encrypted content for later decryption
    summaryInnerEl.dataset.encryptedContent = encryptedContent;
    summaryInnerEl.dataset.frontmatterProps = JSON.stringify(frontmatterProps || {});
    
    // Encrypted content stored for decryption
}

/**
 * Request password and decrypt content
 */
function requestDecryption(title) {
    const summaryInnerEl = window.document.querySelector("#summary-inner");
    const encryptedContent = summaryInnerEl.dataset.encryptedContent;
    const frontmatterProps = JSON.parse(summaryInnerEl.dataset.frontmatterProps || '{}');

    if (!encryptedContent) {
        console.error('❌ No encrypted content found');
        return;
    }

    // Show password dialog
    window.passwordDialog.show(async (password) => {
        try {
            // Show loading state
            summaryInnerEl.innerHTML = `
                <div class="decryption-loading">
                    <i class="fas fa-spinner fa-spin"></i>
                    <div>Decrypting content...</div>
                </div>
            `;

            // Decrypt content
            const decryptedContent = await window.encryptionManager.decrypt(encryptedContent, password);

            // Process and render decrypted content
            await renderDecryptedContent(decryptedContent, title, summaryInnerEl, frontmatterProps);

            // Close password dialog
            window.passwordDialog.hide();

        } catch (error) {
            console.error('Decryption failed:', error);
            
            // Extract debug info if available
            let debugInfo = '';
            if (error.debug_content_preview) {
                debugInfo = `
                    <div class="mt-2 p-2 bg-gray-100 rounded text-sm">
                        <strong>Debug - Content Preview:</strong><br>
                        <code>${error.debug_content_preview}</code>
                    </div>
                `;
            }
            
            // Show error in content area
            summaryInnerEl.innerHTML = `
                <div class="decryption-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <strong>Decryption Failed:</strong> ${error.message}
                    ${debugInfo}
                    <div class="mt-2">
                        <button onclick="requestDecryption('${title.replace(/'/g, "\\'")}')">
                            <i class="fas fa-redo"></i> Try Again
                        </button>
                    </div>
                </div>
            `;
            
            throw error; // Re-throw to show error in password dialog
        }
    });
}

/**
 * Render decrypted content using the same pipeline as regular content
 */
async function renderDecryptedContent(decryptedContent, title, summaryInnerEl, frontmatterProps) {
    // Initialize markdown renderer (same as in openNote)
    var md = window.markdownit({
        html: true,
        linkify: {
            encode: true
        },
        breaks: false,
        typographer: false
    }).use(window.MarkdownItLatex)
        .use(window.markdownItAnchor, {
            level: [1, 2, 3, 4, 5, 6],
            slugify: function (s) {
                s = s.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-]/g, '');
                if(s?.length) {
                    if (!/[a-zA-Z]/.test(s[0])) {
                        s = "at" + s;
                    }
                }
                return s;
            },
            permalink: true,
            permalinkHref: (slug, state) => {
                let s = slug;
                href = "javascript:window.shareTutorialSection('?open=" + encodeURI(title) + "#" + s + "');";
                return href;
            },
            permalinkSymbol: '🔗'
        });

    // Apply same content processing as regular notes
    const customPreviewData = extractCustomWikiPreviews(decryptedContent);
    let processedContent = customPreviewData.markdown;

    // Apply line break fixes
    processedContent = processedContent.replace(/(.+)(\n)(?!\n)/g, "$1  \n");

    // Fix Obsidian image links
    processedContent = processedContent.replace(/!\[\[(?!http)([^\/\]]+\.(png|bmp|jpg|jpeg|gif))\]\]/gi, '![]($1)');
    processedContent = processedContent.replace(/!\[\]\(([^)]*)\)/g, (match, p1) => {
        return `![](${p1.replace(/ /g, '%20')})`;
    });

    // Convert Obsidian highlight syntax ==text== to <mark>text</mark>
    processedContent = processedContent.replace(/==([^=]+)==/g, '<mark>$1</mark>');

    // Convert strikethrough syntax ~~text~~ to <del>text</del>
    processedContent = processedContent.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    // Convert Obsidian notes to details
    processedContent = convertNotesToDetails(processedContent, md);

    // Apply center layout if requested
    if(frontmatterProps?.brain_layout === "center") {
        processedContent = "<center>" + processedContent + "</center>";
    }

    const wikiLinkData = extractObsidianWikiLinks(processedContent);
    processedContent = wikiLinkData.markdown;

    // Render markdown
    var summaryHTML = md.render(processedContent);

    // Fix image URLs (only for images without a domain)
    summaryHTML = summaryHTML.replace(/\<img src="([^"]+)"/g, function(match, p1) {
        // Skip images that already have a protocol (full URLs)
        if (p1.startsWith('http://') || p1.startsWith('https://')) {
            return match;
        }
        return rewriteLocalNoteImageTag(p1);
    });

    // Fix special characters
    summaryHTML = summaryHTML.replaceAll(/\xA0/g, " ");

    // Replace document links and custom text previews.
    summaryHTML = replaceWikiLinksWithPreviews(summaryHTML, customPreviewData.previews, wikiLinkData.links);

    // Add decrypted content wrapper
    summaryHTML = `<div class="decrypted-content">${summaryHTML}</div>`;

    // Set content
    summaryInnerEl.innerHTML = summaryHTML;
    bindNoteImageFallbacks(summaryInnerEl);

    // Apply hierarchical indentation
    applyHierarchicalIndentationWithResets(summaryInnerEl);

    // Re-scan for link popover previews
    if (window.linkPopoverPreview) {
        window.linkPopoverPreview.rescan();
    }

    // Highlight code blocks and add line numbers
    try {
        setTimeout(function () {
            var pres = summaryInnerEl.querySelectorAll("pre>code");
            for (var i = 0; i < pres.length; i++) {
                hljs.highlightBlock(pres[i]);
            }
            
            // Add line numbers and copy button to code blocks
            addLineNumbersToCodeBlocks();
        }, 10);
    } catch(e) {
        console.log("Error highlighting code blocks in decrypted content", e);
    }

    // Start fade-out timer after 1 second
    setTimeout(() => {
        const decryptedContentEl = summaryInnerEl.querySelector('.decrypted-content');
        if (decryptedContentEl) {
            decryptedContentEl.classList.add('fade-out');
        }
    }, 1000);

    // Handle links and embeds (same as regular notes)
    summaryInnerEl.querySelectorAll("a").forEach(a => {
        if (a.href.includes(window.openURL) || a.href.includes("localhost") || a.innerText.includes("🔗"))
            return true;

        a.setAttribute("target", "_blank");

        // Handle YouTube embeds
        if (a.protocol === 'http:' || a.protocol === 'https:') {
            if (a.hostname.includes('youtube.com') || a.hostname.includes('youtu.be')) {
                var id, matches;
                if (a.hostname.includes('youtube.com')) {
                    matches = a.search.match(/[?&]v=([^&]*)/);
                    id = matches && matches[1];
                    
                    // Handle YouTube Shorts URLs like https://www.youtube.com/shorts/xLrLlu6KDss
                    if (!id && a.pathname.includes('/shorts/')) {
                        matches = a.pathname.match(/\/shorts\/([^/?]+)/);
                        id = matches && matches[1];
                    }
                    
                    // Handle YouTube Live URLs like https://www.youtube.com/live/xLrLlu6KDss
                    if (!id && a.pathname.includes('/live/')) {
                        matches = a.pathname.match(/\/live\/([^/?]+)/);
                        id = matches && matches[1];
                    }
                } else if (a.hostname.includes('youtu.be')) {
                    // For URLs like https://youtu.be/xLrLlu6KDss or https://youtu.be/xLrLlu6KDss?si=xxx
                    id = a.pathname.substr(1).split('?')[0];
                }

                // Check that the ID only has valid YouTube ID characters (alphanumeric, hyphen, underscore)
                var validatedID;
                if (id && id.match(/^[a-zA-Z0-9_-]+$/)) {
                    validatedID = id;
                }

                // Use youtube-nocookie.com for privacy-enhanced mode and add referrerpolicy to fix Error 153.
                // Share links use t=60s; the embed player only seeks when given start in whole seconds.
                if (validatedID) {
                    $(a).before(youtubeEmbedHtml(validatedID, a));
                    const $ytWrapper = $(a).prev('.responsive-iframe-container');
                    if (typeof enhanceWithImageButtons === 'function') {
                        enhanceWithImageButtons($ytWrapper[0], "yt");
                    }
                    $(a).remove();
                }
            }
        }
    });

    // Add image buttons
    summaryInnerEl.querySelectorAll('img').forEach(img => {
        if (img.classList.contains("youtube-facade-poster")) return;
        if (typeof enhanceWithImageButtons === 'function') {
            enhanceWithImageButtons(img, "img");
        }
    });
    bindYoutubeFacades(summaryInnerEl);

    // Generate table of contents
    let tocEl = window.document.querySelector("#toc");
    let markdownContentEl = summaryInnerEl;
    tocEl.classList.remove('toc-numbered');
    enableHeadingSectionCollapse(markdownContentEl);
    if (typeof setTableOfContents === 'function') {
        setTableOfContents(tocEl, markdownContentEl);
    }

    // Generate mindmap if available
    if (typeof generateMindmapFromLists === 'function') {
        generateMindmapFromLists();
    }
}

// Share URLs use t=60, t=60s, t=1m30s, or t=1h2m3s. Embeds only honor start as whole seconds.
function youtubeTimestampToSeconds(raw) {
    if (raw == null) return 0;
    const value = String(raw).trim();
    if (/^\d+s?$/i.test(value)) return parseInt(value, 10);

    const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
    if (!match || !(match[1] || match[2] || match[3])) return 0;
    const hours = parseInt(match[1] || "0", 10);
    const minutes = parseInt(match[2] || "0", 10);
    const seconds = parseInt(match[3] || "0", 10);
    return hours * 3600 + minutes * 60 + seconds;
}

function youtubeEmbedStartSeconds(anchor) {
    const params = new URLSearchParams(anchor.search || "");
    let raw = params.get("start") || params.get("t");
    if (!raw && anchor.hash) {
        const hash = anchor.hash.replace(/^#/, "");
        const hashParams = new URLSearchParams(hash);
        raw = hashParams.get("start") || hashParams.get("t");
    }
    const seconds = youtubeTimestampToSeconds(raw);
    if (!Number.isFinite(seconds) || seconds <= 0) return 0;
    return seconds;
}

function youtubeEmbedSrc(validatedID, anchor) {
    let src = "https://www.youtube-nocookie.com/embed/" + validatedID;
    const start = youtubeEmbedStartSeconds(anchor);
    if (start > 0) src += "?start=" + start;
    return src;
}

function hostedImageBase() {
    if (window.config && window.config.imgHostedUrl) return window.config.imgHostedUrl;
    if (typeof config !== "undefined" && config && config.imgHostedUrl) return config.imgHostedUrl;
    return "";
}

function encodeUriPath(relPath) {
    return String(relPath).split("/").map(function(part) {
        return encodeURIComponent(part);
    }).join("/");
}

function currentNoteFolderRelPath() {
    const row = typeof findCurrentNoteRow === "function" ? findCurrentNoteRow() : null;
    if (!row) return "";
    const folderLi = row.parentElement && row.parentElement.closest("li[data-path]");
    return folderLi ? (folderLi.getAttribute("data-path") || "") : "";
}

function noteImageFallbackUrls(filename) {
    const decoded = decodeURIComponent(String(filename || "").replace(/\+/g, "%20"));
    const folder = currentNoteFolderRelPath();
    const rels = [];
    if (folder) {
        rels.push(folder + "/images/" + decoded);
        rels.push(folder + "/" + decoded);
    }
    rels.push("images/" + decoded);
    rels.push(decoded);

    const host = window.location.hostname || "";
    const local = host.indexOf("localhost") !== -1 || host === "127.0.0.1";
    return rels.map(function(rel) {
        if (local) return "img-pathing.php?image=" + encodeURIComponent(rel);
        return "curriculum/" + encodeUriPath(rel);
    });
}

function rewriteLocalNoteImageTag(filename) {
    const hosted = hostedImageBase();
    const fallbacks = noteImageFallbackUrls(filename);
    const primary = hosted ? (hosted + filename) : (fallbacks[0] || filename);
    const rest = fallbacks.filter(function(url) { return url !== primary; });
    return '<img src="' + primary + '" data-img-fallbacks="' + rest.join("|") + '" onerror="advanceNoteImageFallback(this)"';
}

function advanceNoteImageFallback(img) {
    if (!img) return;
    const list = (img.getAttribute("data-img-fallbacks") || "").split("|").filter(Boolean);
    const next = list.shift();
    img.setAttribute("data-img-fallbacks", list.join("|"));
    if (next) img.src = next;
}

function bindNoteImageFallbacks(root) {
    const scope = root || document;
    scope.querySelectorAll("img[data-img-fallbacks]").forEach(function(img) {
        if (!img.getAttribute("onerror")) {
            img.setAttribute("onerror", "advanceNoteImageFallback(this)");
        }
        const currentSrc = img.getAttribute("src") || "";
        if (img.complete && img.naturalWidth === 0 && currentSrc.indexOf("curriculum/") !== 0 && currentSrc.indexOf("img-pathing.php") !== 0) {
            advanceNoteImageFallback(img);
        }
    });
}

function nearestPrecedingNoteImage(anchor) {
    const root = (anchor && anchor.closest && anchor.closest("#summary-inner")) || document.getElementById("summary-inner");
    if (!root) return null;
    const imgs = Array.from(root.querySelectorAll("img")).filter(function(img) {
        return !img.classList.contains("youtube-facade-poster");
    });
    let prev = null;
    for (let i = 0; i < imgs.length; i++) {
        if (imgs[i].compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING) prev = imgs[i];
        else break;
    }
    return prev;
}

function noteImageTimestampSeconds(img) {
    const src = decodeURIComponent(String((img && (img.getAttribute("src") || img.src)) || ""));
    const match = src.match(/(\d+)m(\d+)s/i);
    if (!match) return null;
    return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

function matchingTimestampNoteImage(anchor, start) {
    const root = (anchor && anchor.closest && anchor.closest("#summary-inner")) || document.getElementById("summary-inner");
    if (!root) return null;
    const imgs = Array.from(root.querySelectorAll("img")).filter(function(img) {
        return !img.classList.contains("youtube-facade-poster");
    });
    let preceding = null;
    let following = null;
    for (let i = 0; i < imgs.length; i++) {
        if (noteImageTimestampSeconds(imgs[i]) !== start) continue;
        if (imgs[i].compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING) preceding = imgs[i];
        else if (!following) following = imgs[i];
    }
    return preceding || following;
}

function noteImagePosterUrl(img) {
    if (!img) return "";
    const fallbacks = (img.getAttribute("data-img-fallbacks") || "").split("|").filter(Boolean);
    const local = fallbacks.find(function(url) {
        return url.indexOf("curriculum/") === 0 || url.indexOf("img-pathing.php") === 0;
    });
    if (local) return local;
    if (img.naturalWidth > 0) return img.currentSrc || img.src;
    return img.getAttribute("src") || "";
}

function youtubePosterUrl(validatedID, anchor) {
    const start = youtubeEmbedStartSeconds(anchor);
    if (start > 0) {
        const matched = matchingTimestampNoteImage(anchor, start);
        const prev = nearestPrecedingNoteImage(anchor);
        const chosen = matched || prev;
        const poster = noteImagePosterUrl(chosen);
        if (poster) return poster;
    }
    return "https://i.ytimg.com/vi/" + validatedID + "/hq720.jpg";
}

function fallbackYoutubePoster(img) {
    if (!img || img.dataset.posterFallback === "1") return;
    const src = img.getAttribute("src") || "";
    if (src.indexOf("/hq720.jpg") === -1) return;
    if (img.naturalWidth > 120) return;
    img.dataset.posterFallback = "1";
    img.src = src.replace("/hq720.jpg", "/mqdefault.jpg");
}

function youtubeEmbedHtml(validatedID, anchor) {
    const poster = youtubePosterUrl(validatedID, anchor);
    const embed = youtubeEmbedSrc(validatedID, anchor);
    const start = youtubeEmbedStartSeconds(anchor);
    const autoplay = embed + (embed.indexOf("?") === -1 ? "?" : "&") + "autoplay=1";
    const label = start > 0 ? ("Play video from " + start + " seconds") : "Play video";
    return '<div class="responsive-iframe-container" data-youtube-embed="' + autoplay + '">' +
        '<button type="button" class="youtube-facade" aria-label="' + label + '">' +
        '<img class="youtube-facade-poster" src="' + poster + '" alt=""' +
        (poster.indexOf("/hq720.jpg") !== -1 ? ' onerror="fallbackYoutubePoster(this)" onload="fallbackYoutubePoster(this)"' : "") +
        ">" +
        '<span class="youtube-facade-play" aria-hidden="true"></span>' +
        "</button></div>";
}

function bindYoutubeFacades(root) {
    const scope = root || document;
    scope.querySelectorAll(".youtube-facade").forEach(function(btn) {
        if (btn.dataset.bound === "1") return;
        btn.dataset.bound = "1";
        btn.addEventListener("click", function() {
            const wrap = btn.closest(".responsive-iframe-container");
            if (!wrap) return;
            const src = wrap.getAttribute("data-youtube-embed");
            if (!src) return;
            wrap.innerHTML = '<iframe src="' + src + '" frameborder="0" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
        });
    });
}

function escapeCalloutText(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Obsidian callouts: > [!note] Title, > [!info] Title, and the other common types.
// A trailing - starts collapsed; a trailing + starts open and foldable.
function convertNotesToDetails(inputText, md) {
    const lines = String(inputText || "").split("\n");
    const outputLines = [];
    let i = 0;
    const calloutRe = /^>\s*\[!([A-Za-z0-9_-]+)\]([+-]?)\s*(.*)$/;

    while (i < lines.length) {
        const line = lines[i];
        const calloutMatch = line.match(calloutRe);

        if (!calloutMatch) {
            outputLines.push(line);
            i++;
            continue;
        }

        const type = calloutMatch[1].toLowerCase();
        // A plain [!note] is this app's collapsible section, so it starts collapsed.
        const fold = calloutMatch[2] || (type === "note" ? "-" : "");
        let title = (calloutMatch[3] || "").trim();
        if (!title) title = type.charAt(0).toUpperCase() + type.slice(1);

        i++;
        const contentLines = [];
        while (i < lines.length && lines[i].startsWith(">")) {
            contentLines.push(lines[i].replace(/^>\s?/, "").replace(/\s+$/, ""));
            i++;
        }

        const body = contentLines.join("\n").trim();
        const titleHtml = md ? md.renderInline(title) : escapeCalloutText(title);
        const typeClass = "callout callout-" + type.replace(/[^a-z0-9_-]/g, "");

        if (fold === "-" || fold === "+") {
            outputLines.push(
                '<details class="' + typeClass + '"' + (fold === "+" ? " open" : "") + ">" +
                '<summary class="callout-title">' + titleHtml + "</summary>" +
                '<div class="callout-body">\n\n' + body + "\n\n</div>" +
                "</details>"
            );
        } else {
            outputLines.push(
                '<div class="' + typeClass + '">' +
                '<div class="callout-title">' + titleHtml + "</div>" +
                '<div class="callout-body">\n\n' + body + "\n\n</div>" +
                "</div>"
            );
        }
        outputLines.push("");
    }

    return outputLines.join("\n");
}

/**
 * Handle blocked private content - shows login prompt
 * @param {string} title - The title of the note
 * @param {number|string} noteId - The ID of the note for re-opening after auth
 */
function handlePrivateBlockedContent(title, noteId) {
    parent.document.querySelector(".side-by-side-possible.hidden")?.classList?.remove("hidden");

    let summaryInnerEl = parent.document.querySelector("#summary-inner");
    summaryInnerEl.classList.remove("hidden");

    document.getElementById("summary-title").textContent = title;
    document.getElementById("summary-collapser").classList.remove("hidden");
    document.getElementById("summary-collapser").classList.add("stated");
    document.getElementById("summary-sharer").classList.add("hidden"); // Hide share for private content
    document.getElementById("summary-outer").classList.remove("hidden");

    // Show blocked content UI
    const blockedHTML = `
        <div class="private-content-blocked">
            <div class="icon-wrapper">
                <i class="fas fa-lock"></i>
            </div>
            <h3>Private Note</h3>
            <p>This note is protected and requires authentication to view.</p>
            <button onclick="openPrivateAuthAndRetry(${noteId})">
                <i class="fas fa-key"></i> Login to View
            </button>
        </div>
    `;

    summaryInnerEl.innerHTML = blockedHTML;

    // Scroll to content
    window.document.getElementById("explore-curriculum").scrollIntoView({
        behavior: "smooth",
    });

    // Hide TOC for blocked content
    document.querySelector('#toc-toggler').style.display = 'none';
    setTocPanelOpen(false);
    
    // Hide mindmap button for blocked content
    const mindmapButton = document.querySelector('#mindmap-button');
    if (mindmapButton) {
        mindmapButton.style.display = 'none';
    }
}

/**
 * Open the private auth modal and retry opening the note after successful auth
 * @param {number|string} noteId - The ID of the note to re-open after authentication
 */
function openPrivateAuthAndRetry(noteId) {
    if (window.privateAuthManager) {
        window.privateAuthManager.showModal();
        
        // Listen for successful authentication
        const authHandler = (event) => {
            if (event.detail.authenticated) {
                // Close the auth modal
                window.privateAuthManager.hideModal();
                
                // Re-open the note using the stored ID
                openNote(noteId);
                
                // Remove listener after handling
                document.removeEventListener('privateAuthChanged', authHandler);
            }
        };
        
        document.addEventListener('privateAuthChanged', authHandler);
    }
}
