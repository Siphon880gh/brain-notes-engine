<?php
  ini_set('display_errors', 1);
  ini_set('display_startup_errors', 1);
  error_reporting(E_ALL);

  // header("Cache-Control: no-cache, no-store, must-revalidate");
  // header("Pragma: no-cache");
  // header("Expires: 0");

  // Env variables
  include("./env/all/pcregrep.php");
  include("./env/dir-snippets.php");

  // Configurable
  $DEFAULT_THUMBNAIL_SIZE = "90x90"; // height x width
  $warningSearchWillFail_Arr = [];

  // UI theme gallery (themes/). Selected via env/config.json "theme".
  // That file is copied from env/templates-* by npm run build-*.
  // "showThemeSwitcher": true adds a top-right theme control.
  // "showNightDaySwitcher": true adds a Day/Night control beside it.
  $allowedThemes = ['generic', 'soft-cards', 'terminal', 'classic', '3d-games', 'business', 'health', 'home'];
  $themeId = 'generic';
  $showThemeSwitcher = false;
  $showNightDaySwitcher = false;
  $checkoutLatestNotes = false;
  $checkoutLatestGit = false;
  $themeCatalog = [];
  $cfg = null;
  $configPath = __DIR__ . '/env/config.json';
  if (is_readable($configPath)) {
      $cfg = json_decode(file_get_contents($configPath), true);
      if (is_array($cfg) && !empty($cfg['theme']) && in_array($cfg['theme'], $allowedThemes, true)) {
          $themeId = $cfg['theme'];
      }
      if (is_array($cfg) && isset($cfg['showThemeSwitcher']) && $cfg['showThemeSwitcher'] === true) {
          $showThemeSwitcher = true;
      }
      if (is_array($cfg) && isset($cfg['showNightDaySwitcher']) && $cfg['showNightDaySwitcher'] === true) {
          $showNightDaySwitcher = true;
      }
      if (is_array($cfg) && isset($cfg['checkoutLatestNotes']) && $cfg['checkoutLatestNotes'] === true) {
          $checkoutLatestNotes = true;
      }
      if (is_array($cfg) && isset($cfg['checkoutLatestGit']) && $cfg['checkoutLatestGit'] === true) {
          $checkoutLatestGit = true;
      }
  }
  $manifestPath = __DIR__ . '/themes/manifest.json';
  if (is_readable($manifestPath)) {
      $manifest = json_decode(file_get_contents($manifestPath), true);
      if (is_array($manifest) && !empty($manifest['themes']) && is_array($manifest['themes'])) {
          foreach ($manifest['themes'] as $themeMeta) {
              if (!is_array($themeMeta) || empty($themeMeta['id']) || !in_array($themeMeta['id'], $allowedThemes, true)) {
                  continue;
              }
              $themeCatalog[] = [
                  'id' => $themeMeta['id'],
                  'name' => !empty($themeMeta['name']) ? $themeMeta['name'] : $themeMeta['id'],
              ];
          }
      }
  }
  if (!$themeCatalog) {
      foreach ($allowedThemes as $allowedId) {
          $themeCatalog[] = ['id' => $allowedId, 'name' => $allowedId];
      }
  }
  $themeCssPath = 'themes/' . $themeId . '/theme.css';
  function brainAssetUrl($relativePath) {
      $clean = ltrim(str_replace('\\', '/', $relativePath), './');
      $full = __DIR__ . '/' . $clean;
      $version = is_file($full) ? filemtime($full) : time();
      return htmlspecialchars($relativePath . '?v=' . $version, ENT_QUOTES, 'UTF-8');
  }
  $themeConfigJson = json_encode([
      'showSwitcher' => $showThemeSwitcher,
      'showNightDaySwitcher' => $showNightDaySwitcher,
      'themes' => $themeCatalog,
      'allowed' => $allowedThemes,
  ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE);
?><!DOCTYPE html>
<html lang="en" data-theme="<?php echo htmlspecialchars($themeId, ENT_QUOTES, 'UTF-8'); ?>" data-mode="day">

<head>
    <title><?php include 'env/title-long.php'; ?></title>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php include("env/description-meta.php"); ?>

    <!-- CSS Assets -->
    <link href="<?php echo brainAssetUrl('assets/css/index.css'); ?>" rel="stylesheet">
    <link id="theme-css" href="<?php echo htmlspecialchars($themeCssPath, ENT_QUOTES, 'UTF-8'); ?>" rel="stylesheet">
    <script>
    window.DevBrainThemeConfig = <?php echo $themeConfigJson; ?>;
    (function () {
      var cfg = window.DevBrainThemeConfig;
      if (!cfg) return;
      try {
        var scope = (location.pathname || '/').replace(/index\.php$/i, '');
        if (scope.charAt(scope.length - 1) !== '/') scope += '/';
        if (cfg.showSwitcher) {
          var saved = localStorage.getItem('devbrain-theme:' + scope);
          if (saved && cfg.allowed.indexOf(saved) !== -1 && saved !== document.documentElement.getAttribute('data-theme')) {
            document.documentElement.setAttribute('data-theme', saved);
            var link = document.getElementById('theme-css');
            if (link) link.href = 'themes/' + saved + '/theme.css';
          }
        }
        if (cfg.showNightDaySwitcher) {
          var mode = localStorage.getItem('devbrain-color-mode:' + scope);
          if (mode === 'night' || mode === 'day') {
            document.documentElement.setAttribute('data-mode', mode);
          }
        }
      } catch (e) {}
    })();
    </script>
    <link href="assets/css/modal.css" rel="stylesheet">
    <link href="assets/css/mindmap.css" rel="stylesheet">
    <link href="assets/css/link-popover.css" rel="stylesheet">
    <link href="assets/css/encryption.css" rel="stylesheet">
    <link href="assets/css/private-auth.css" rel="stylesheet">

    <link href="assets/css/game.css" rel="stylesheet">
    <link href="<?php echo brainAssetUrl('assets/css/kanban-board.css'); ?>" rel="stylesheet">
    <link href="<?php echo brainAssetUrl('assets/css/quiz-player.css'); ?>" rel="stylesheet">
    <!-- <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" /> -->

    <!-- jQuery -->
    <script src="https://code.jquery.com/jquery-2.1.4.min.js"></script>

    <!-- jQuery UI -->
    <script src="https://code.jquery.com/ui/1.12.1/jquery-ui.min.js"></script>
    <link href="https://code.jquery.com/ui/1.12.1/themes/base/jquery-ui.min.css" rel="stylesheet"/>

    <!-- Designer: icon font libraries (Font Awesome and any others you add) -->
    <?php include __DIR__ . "/env/icon-fonts.php"; ?>
    
    <!-- Mermaid.js for mindmap generation -->
    <script src="https://cdn.jsdelivr.net/npm/mermaid@10.6.1/dist/mermaid.min.js"></script>

    <!-- Designer: Tailwind CSS -->
    <!-- <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css"> -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/components.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/utilities.min.css">

    <!-- Highlight.js -->
    <!-- default.min.css, dark.min.css -->
    <link rel="stylesheet" href="https://unpkg.com/highlightjs@9.16.2/styles/dark.css">
    <script src="https://unpkg.com/highlightjs@9.16.2/highlight.pack.min.js"></script>

    <!-- Highlight.js Badge -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/highlightjs-badge@0.1.9/highlightjs/styles/dark.css">
    <script src="https://cdn.jsdelivr.net/npm/highlightjs-badge@0.1.9/highlightjs-badge.min.js"></script>

    <!-- <_php echo("./game-init.php"); _> -->

    <?php
    // Load the JSON file
    $json = file_get_contents("env/urls.json");

    // Decode JSON data to PHP associative array
    $data = json_decode($json, true);

    // Extract URLs
    $commitsURL = $data['commitsURL'] ?? '';
    $openURL = $data['openURL'] ?? '';

    // Load the .env file as an array
    $env = parse_ini_file('.env');

    // Check if the variable exists and assign it to DIR_SNIPPETS
    if (isset($env['DIR_SNIPPETS'])) {
        $DIR_SNIPPETS = $env['DIR_SNIPPETS'];
    } else {
        die("DIR_SNIPPETS not found in .env file.");
    }

    // Set URLs to JavaScript variables in HTML
    $themeJson = json_encode($themeId);
    $showThemeSwitcherJson = $showThemeSwitcher ? 'true' : 'false';
    $showNightDaySwitcherJson = $showNightDaySwitcher ? 'true' : 'false';
    $checkoutLatestNotesJson = $checkoutLatestNotes ? 'true' : 'false';
    $checkoutLatestGitJson = $checkoutLatestGit ? 'true' : 'false';
    echo "<script>
        window.commitsURL = '{$commitsURL}';
        window.openURL = '{$openURL}';
        window.dirSnippets = '{$DIR_SNIPPETS}';
    </script>
    <script>
        window.config = window.config || {};
        window.config.theme = {$themeJson};
        window.config.showThemeSwitcher = {$showThemeSwitcherJson};
        window.config.showNightDaySwitcher = {$showNightDaySwitcherJson};
        window.config.checkoutLatestNotes = {$checkoutLatestNotesJson};
        window.config.checkoutLatestGit = {$checkoutLatestGitJson};
    </script>
";
    ?>

</head>

<body>
    <div class="hire-banner bg-yellow-300 w-full py-2 text-center opacity-80 relative" onmouseleave="setTimeout(()=> { this.style.height=0; this.style.padding=0; }, 2000);" style="transition: height 2s;">
        <button type="button" class="absolute right-4 top-1/2 transform -translate-y-1/2 bg-transparent text-2xl leading-none h-6 w-6 flex items-center justify-center opacity-60" aria-label="Dismiss announcement" onclick="this.parentElement.remove();">×</button>
        View Weng's work or hire him → <a target="_blank" href="https://wengindustries.com" class="text-blue-500 underline font-semibold">WengIndustries.com</a>
    </div>
    
    <div id="bottom-bar">
        <button id="jump-curriculum" class="bottom-btn">📗 See topics</button>
        <div id="folder-options-wrapper" class="folder-options-wrapper">
            <div id="folder-options-buttons" class="folder-options-buttons">
                <button id="ai-assist-btn" class="bottom-btn ai-btn">
                    <span class="fa fa-robot"></span>
                    <span class="ai-text">Ask folder</span>
                </button>
                <button id="share-folder-btn" class="bottom-btn share-folder-btn">
                    <span class="fa fa-share-alt"></span>
                    <span class="share-folder-text">Share folder</span>
                </button>
                <button id="track-learning-btn" class="bottom-btn track-learning-btn" title="Track this folder’s lessons, including subfolders, in completeness mode">
                    <span class="fa fa-check-square"></span>
                    <span class="track-learning-text">Track learning</span>
                </button>
            </div>
            <button id="folder-options-toggle" class="bottom-btn folder-options-toggle">
                <span class="fa fa-chevron-up folder-options-chevron"></span>
                <span class="folder-options-toggle-text">Folder Options</span>
            </button>
        </div>
    </div>

    <div id="scroll-arrows" class="scroll-arrows">
        <button type="button" id="scroll-arrow-up" class="scroll-arrow scroll-arrow--hidden" aria-label="Scroll to top" title="Scroll to top" aria-hidden="true" tabindex="-1">
            <span class="fas fa-arrow-up" aria-hidden="true"></span>
        </button>
        <button type="button" id="scroll-arrow-down" class="scroll-arrow scroll-arrow--hidden" aria-label="Scroll to topics" title="Scroll to topics" aria-hidden="true" tabindex="-1">
            <span class="fas fa-arrow-down" aria-hidden="true"></span>
        </button>
    </div>
    
    <div class="site-header mx-auto">
        <h1 id="title" class="clickable"><?php include 'env/title.php'; ?></h1>
        <div class="text-blue-800 mt-2 mb-8 clickable" data-toggle="modal" data-target="#promoModal">By Weng (Weng Fei Fung)</div>

        <div class="w-full flex flex-row flex-wrap justify-around gap-2">
            <?php include 'env/description-must.php'; ?>
        </div>
        
        <div class="w-full flex gap-4 md:gap-6 flex-col md:flex-row flex-wrap justify-around gap-2">
            <div>
                <!-- <div><a id="count-notes" href="#explore-curriculum">1457 Notes!</a></div> -->
                <div><span id="count-notes" href="#explore-curriculum"><i class="fas fa-spinner fa-spin mr-2"></i> Loading Notes</span></div>
                <div class="mt-2">
                    <?php
                    $showLatestChooser = $checkoutLatestNotes && $checkoutLatestGit;
                    if ($checkoutLatestNotes || $checkoutLatestGit) {
                        $latestActionLabel = $checkoutLatestNotes ? 'Check out latest notes' : 'Check out latest git commits';
                    ?>
                    <div id="latest-notes" class="latest-notes text-blue-800" data-checkout-latest-notes="<?php echo $checkoutLatestNotes ? 'true' : 'false'; ?>" data-checkout-latest-git="<?php echo $checkoutLatestGit ? 'true' : 'false'; ?>">
                        <button type="button" id="latest-notes-action" class="latest-notes__action"><?php echo htmlspecialchars($latestActionLabel, ENT_QUOTES, 'UTF-8'); ?></button>
                        <?php if ($showLatestChooser) { ?>
                        <button type="button" id="latest-notes-mode" class="latest-notes__mode" aria-haspopup="menu" aria-expanded="false" aria-controls="latest-notes-menu" aria-label="Latest notes options">
                            <span class="fas fa-chevron-down" aria-hidden="true"></span>
                        </button>
                        <div id="latest-notes-menu" class="latest-notes__menu" role="menu" hidden>
                            <button type="button" role="menuitemradio" data-mode="commits" aria-checked="false">Github Commits</button>
                            <button type="button" role="menuitemradio" data-mode="notes" aria-checked="true">Choose Notes</button>
                        </div>
                        <?php } ?>
                    </div>
                    <?php
                    } elseif (isset($commitsURL) && strlen($commitsURL)>0) {
                        echo "<a class='text-blue-800 no-underline' id='whats-changed' target='_blank' href='" . htmlspecialchars($commitsURL, ENT_QUOTES, 'UTF-8') . "' rel='nofollow'>Git newest notes</a>";
                    }
                    ?>
                </div>
            </div>
             <!-- Prevent Visual Reflow -->
            <div class="more-notes invisible">
                <div class="mn-header flex flex-col justify-center text-center font-medium" onclick="this.parentElement.classList.toggle('mobile-active')">More<br/>Notebooks</div>
                <ul class="mn-links flex flex-row justify-between p-0">

                    <li data-hide-if-url-contains="/devbrain/, codernotes">
                        <a class="text-blue-800" target="_blank" href="https://codernotes.wengindustries.com">💻 Software development / programming / coding</a>
                    </li>

                    <li data-hide-if-url-contains="/bizbrain/, biznotes">
                        <a class="text-blue-800" target="_blank" href="https://biznotes.wengindustries.com">💼 Business &<br/>Tech Startups</a>
                    </li>

                    <li data-hide-if-url-contains="/3dbrain/, 3dnotes">
                        <a class="text-blue-800" target="_blank" href="https://3dnotes.wengindustries.com">🎮 3d Modeling, Videogame Design,<br/>Video and Photo Editing</a>
                    </li>

                    <li data-hide-if-url-contains="/healthbrain/, healthnotes">
                        <a class="text-blue-800" target="_blank" href="https://healthnotes.wengindustries.com">⚕️ Health<br/>Notes</a>
                    </li>

                    <li data-hide-if-url-contains="/homebrain/, homenotes">
                        <a class="text-blue-800" target="_blank" href="https://homenotes.wengindustries.com">🏠 Home<br/>Economics</a>
                    </li>
                </ul>
            </div>
        </div>

    </div> <!-- .site-header end -->

    <div class="container-off">

        <div style="clear:both"></div>

        <!-- Wouldn't allow table of contents to z-index on top if you hadn't unset position away from relative -->
        <div class="card card-primary my-8" style="position:unset;">
            <div id="explore-curriculum" class="card-footer">
                <div id="explore-header" class="card-header p-2 flex flex-wrap justify-between items-center align-center">
                    <h2 class="p-0 m-0 text-center inline"><span class="fas fa-book-reader"></span> Open a lesson</h2>
                    <div class="flex flex-row flex-nowrap gap-4 justify-between items-center align-center">
                        <div id="random-note-wrapper" class="random-note-wrapper">
                                        <button id="get-random-note" class="bg-transparent"><h4>🔀 Random Note</h4></button>
                                        <button id="random-note-chevron" class="random-note-chevron" title="Options">
                                            <i class="fas fa-chevron-down"></i>
                                        </button>
                                        <div id="random-note-dropdown" class="random-note-dropdown" style="display: none;">
                                            <label class="random-note-option">
                                                <input type="checkbox" id="prioritize-images" checked>
                                                <span>Prioritize notes with pictures</span>
                                            </label>
                                        </div>
                                    </div>
                        <span id="summary-sharer" class="text-sm clickable hidden" style="margin-top:-3px;" href="javascript:void(0)" onclick='shareTutorial()'>
                            <span class="fas fa-share-alt"></span>
                        </span>
                    </div>
                </div>

                <div class="sides">

                    <div id="side-a" class="card-body side-by-side-possible mb-4 hidden">
                        <div style="position: sticky; top: 0; left: 0; transform: translateX(-25px); z-index: 1;">
                            <h2 id="summary-title-wrapper" class="inline cursor-pointer">
                                <div id="summary-title-inner" class="flex flex-row items-center justify-start gap-4 my-2 bg-white shadow-md border-b border-gray-200 z-10 rounded-tr-lg rounded-br-lg p-1.5">
                                    <span id="summary-collapser">»</span>
                                    <span id="summary-title" onclick="document.querySelector('#summary-collapser').click();"></span>
                                    <button type="button" id="learning-complete" class="practice-open" hidden aria-pressed="false">Mark complete</button>
                                    <button type="button" id="practice-open" class="practice-open" hidden aria-expanded="false" aria-controls="practice-panel">Practice</button>
                                    <div id="jump-to-note-wrapper" class="jump-to-note-wrapper" hidden>
                                        <button type="button" id="jump-to-note" class="practice-open jump-to-note-trigger" aria-expanded="false" aria-controls="jump-to-note-map">
                                            <span>Jump to</span>
                                            <span class="jump-to-note-trigger__separator" aria-hidden="true"></span>
                                            <i class="fas fa-chevron-down" aria-hidden="true"></i>
                                            <span class="sr-only">Show this note's category path</span>
                                        </button>
                                        <div id="jump-to-note-map" class="jump-to-note-map" role="menu" hidden></div>
                                    </div>
                                </div>
                            </h2>
                        </div>
                        <div id="summary-outer" style="height: 100%; margin-top: 20px; padding-left: 5px; padding-right: 5px;">
                            <div id="summary-left-bar" onclick="document.getElementById('summary-collapser').click()"></div>
                            <div id="summary-inner" style="height: 100%; resize: none; width:100%;"></div>
                        </div>
                    </div>

                    <div id="side-b" class="card-body side-by-side-possible mb-4">
                        <div id="explorer">

                            <div>
                                <?php

                                if(!`which $pcregrep 2>/dev/null`) {
                                    echo "<div class='error'>Error: Your server does not support pcregrep necessary to find text in files. Search will fail. Please contact your server administrator.</div>";
                                }

                                if(count($warningSearchWillFail_Arr)>0) {
                                    echo "<div class='error'>Error: A folder has illegal characters : or /. Search will produce inaccurate results when hitting such folder(s). Please contact your server administrator to rename these folders:
                                    <ul>";
                                    foreach($warningSearchWillFail_Arr as $illegalFolder) {
                                    echo "<li>$illegalFolder</li>";
                                    }
                                    echo "</ul></div>";
                                }

                                ?>

                                <div id="explorer-btns">
                                    <div class="info-flex-child">
                                        <div id="search-container">
                                            <label for="searcher-input">Search:</label>
                                            <!-- autocomplete="new-password" prevents Chrome from autofilling usernames/passwords -->
                                            <input name="search_query" id="searcher-input" inputmode="search" class="toolbar-off" type="search" role="searchbox"  aria-autocomplete="list" placeholder="" autocomplete="new-password" autocorrect="off" autocapitalize="off" spellcheck="false" readonly onfocus="this.removeAttribute('readonly');">
                                        </div>

                                        <div id="search-container-btns">
                                            <button id="searcher-btn-titles" class="override-ios-button-style cursor-pointer">
                                                <i class="fa fa-search"></i> Titles
                                            </button>

                                            <button id="searcher-btn-contents" class="override-ios-button-style cursor-pointer" title="Searches inside notes. Limited to 5 a day.">
                                                <i class="fa fa-search"></i> Contents
                                            </button>
                                            
                                            <button id="searcher-clear" class="border-0 cursor-pointer">
                                                <i class="fa fa-eraser"></i> Clear
                                            </button>
                                        </div>
                                    </div>
                                        
                                        
                                    <div class="info-flex-child">
                                        <button id="expand-all-folders"><span class="fa fa-eye cursor-pointer"> Toggle</button>
                                        <button id="print-btn" class="cursor-pointer"><span class="fa fa-print"> Print</button>
                                    </div>
                                </div>

                                <div id="printer-title"></div>
                                <div class="clear-both"></div>

                                <main id="topics-list">
                                    <!-- Topics tree is injected client-side from cachedResPartial.html (browser-cached via Last-Modified). See assets/js/index.js app.init(). -->
                                </main>

                                <div id="search-results" style="display:none;">
                                <h2>Search Results</h2>
                                <p id="search-content-quota" class="hidden"></p>
                                <div class="contents"></div>
                                </div>

                            </div> <!-- /.container -->

                            <div id="copied-message" style="display:none; position:fixed; border-radius:5px; top:0; right:0; color:green; background-color:rgba(255,255,255,1); padding: 5px 10px 5px 5px;">Copied!</div>
                            
                            <style id="style-toggle-all-expand">
                            </style>

                            <!-- <_php include("./skeleton.php"); _> -->


                    </div>
                </div>
            </div>
        </div>
        <!-- footer wrapping another pair of heading body -->


    </div>


    <!-- Modal -->
    <div class="modal" id="promoModal" style="display:none;">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
        <div class="modal-header" style="border-bottom:none;">
            <h3 class="modal-title mt-0" id="promoModalLabel">Who is Weng</h3>
            <button type="button" class="close" data-dismiss="modal" aria-label="Close">
            <span aria-hidden="true">&times;</span>
            </button>
        </div>
        <div class="modal-body py-0">
            <?php include 'env/whoami.php'; ?>
        </div>
        <div class="modal-footer flex justify-end" style="border-top:none">
            <button type="button" class="btn btn-secondary float-right p-2" data-dismiss="modal">Return</button>
        </div>
        </div>
    </div>
    </div>

    <?php if ($checkoutLatestNotes) { ?>
    <div class="modal" id="latestNotesModal" style="display:none;" role="dialog" aria-modal="true" aria-labelledby="latestNotesModalLabel">
        <div class="modal-dialog" role="document">
            <div class="modal-content latest-notes-modal">
                <div class="modal-header">
                    <h4 class="modal-title mt-0" id="latestNotesModalLabel">Latest notes</h4>
                    <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
                <div class="modal-body" id="latest-notes-list"></div>
                <div class="latest-notes-modal__footer">
                    <?php if ($checkoutLatestGit) { ?>
                    <a id="latest-notes-more" href="#" target="_blank" rel="nofollow noopener">Show more at Github commits</a>
                    <?php } ?>
                    <button type="button" class="btn btn-secondary p-2" data-dismiss="modal">Cancel</button>
                </div>
            </div>
        </div>
    </div>
    <?php } ?>

    <!-- <_php echo("./game-puzzler.php"); _> -->

    </div>
    <!-- /.container -->

          
    <!-- Modal -->
    <div class="modal" id="shareModal" style="display:none;">
        <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
            <h4 id="shareModalLabel" class="modal-title mt-0">Share this link</h4>
            <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
            </button>
            </div>
            <div class="modal-body">
            <!-- Embed Code Textarea -->
            <textarea id="shareSnippet" class="form-control mx-auto w-full" rows="3"></textarea>
            </div>
            <div class="modal-footer text-center">
                <!-- Copy to Clipboard Button -->
                <button type="button" class="btn btn-default mt-4 p-2" id="copyButton">
                    <i class="fas fa-copy"></i> Copy to Clipboard
                </button>
            </div>
        </div>
        </div>
    </div>

    <svg xmlns="http://www.w3.org/2000/svg" class="prompt-icon-sprite" aria-hidden="true">
        <symbol id="icon-chatgpt" viewBox="0 0 24 24">
            <path fill="#10a37f" d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zm-9.022 12.608a4.476 4.476 0 0 1-2.876-1.04l.142-.081 4.779-2.758a.795.795 0 0 0 .393-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.495 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.341 7.896a4.485 4.485 0 0 1 2.365-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.596 3.855-5.833-3.387 2.021-1.164a.08.08 0 0 1 .068 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.41-.667zm2.011-3.023-.142-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zM8.307 12.863l-2.02-1.163a.08.08 0 0 1-.038-.057V6.074a4.5 4.5 0 0 1 7.376-3.453l-.142.08-4.779 2.758a.795.795 0 0 0-.393.681zm1.098-2.365 2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z"/>
        </symbol>
        <symbol id="icon-claude" viewBox="0 0 24 24">
            <path fill="#d97757" d="M11.15.8h1.7l.62 6.55 4.55-4.55 1.2 1.2-4.55 4.55L23.2 9.15v1.7l-6.55.62 4.55 4.55-1.2 1.2-4.55-4.55-.62 6.55h-1.7l-.62-6.55-4.55 4.55-1.2-1.2 4.55-4.55L.8 10.85v-1.7l6.55-.62L2.8 3.98l1.2-1.2 4.55 4.55z"/>
        </symbol>
    </svg>

    <!-- Ask folder prompt builder -->
    <div class="modal" id="largePromptModal" style="display:none;">
        <div class="modal-dialog modal-lg" role="document">
        <div class="modal-content prompt-builder">
            <div class="modal-header">
            <h4 id="largePromptModalLabel" class="modal-title mt-0">Ask folder</h4>
            <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
            </button>
            </div>
            <div class="modal-body">
            <p class="prompt-builder__lead">Ask about <span id="ask-folder-name" class="prompt-builder__chip">this folder</span></p>
            <p class="prompt-builder__note">Popups need to be enabled. Prompts that do not fit in the chat link are copied so you can paste them. For bigger note sets, email weng@wengindustries.com.</p>
            <details class="why-not-auto">
              <summary class="why-not-auto__summary"><span class="why-not-auto__icon" aria-hidden="true">i</span> Why is this not automatic</summary>
              <div class="why-not-auto__body">
                <p>Weng provides this service for free and cannot cover the ongoing cost of AI tokens. That's why this Prompt Builder is designed to let users supply their own AI processing resources rather than having the app pay for them. This is also why AI processing isn't integrated directly into the app for a more seamless experience.</p>
                <p>There are several ways to accomplish this:</p>
                <ol>
                  <li><strong>Copy the generated prompt into ChatGPT or Claude:</strong> Users can use their existing AI subscriptions to process the prompt.</li>
                  <li><strong>Copy the generated prompt into an AI harness like Cursor or Claude Code:</strong> Users can leverage their own AI coding environments and available token allowances.</li>
                  <li><strong>Provide their own API key:</strong> The app could process prompts directly using the user's API key, with usage billed to the user. However, this requires trusting that the app does not store, log, or copy the key. This is generally easier to verify with a locally running application or a Chrome extension, although neither is inherently secure without reviewing how it handles credentials.</li>
                </ol>
                <p><strong>For now, letting you use your own AI tools is the most practical approach.</strong> It keeps the service free while allowing you to use AI resources you already have access to. This app uses the method best suited to its particular workflow.</p>
                <p>If the service eventually becomes commercial and can sustain the cost of AI tokens, AI processing could be integrated directly into the app for a more seamless experience.</p>
              </div>
            </details>
            <div class="prompt-builder__card">
                <label class="prompt-builder__label" for="ask-folder-question">Question</label>
                <input id="ask-folder-question" class="prompt-builder__input" type="text" maxlength="250" autocomplete="off" placeholder="What can I learn here?">
                <div id="ask-folder-suggestions" class="prompt-builder__suggestions" role="group" aria-label="Question suggestions">
                    <button type="button" class="is-current" data-question="What can I learn here?" aria-pressed="true">What can I learn here?</button>
                    <button type="button" data-question="How to get started?" aria-pressed="false">How to get started?</button>
                    <button type="button" data-question="What should I learn first?" aria-pressed="false">What should I learn first?</button>
                    <button type="button" data-question="Summarize these notes" aria-pressed="false">Summarize these notes</button>
                </div>
                <label class="prompt-builder__label" for="largePromptText">Dynamic prompt preview</label>
                <textarea id="largePromptText" class="prompt-builder__preview" rows="8" readonly spellcheck="false"></textarea>
                <p id="ask-folder-status" class="prompt-builder__limit" hidden></p>
                <div class="prompt-actions">
                    <button type="button" class="prompt-actions__copy" id="copyLargePromptButton">Copy prompt</button>
                    <span class="prompt-actions__open">Open in
                        <button type="button" class="prompt-actions__chat is-disabled" id="openChatGPTButton" data-wpt-web="chatgpt" disabled aria-disabled="true" title="Copy the prompt first">
                            <svg class="prompt-actions__icon" aria-hidden="true"><use href="#icon-chatgpt"></use></svg>
                            ChatGPT (Web)
                        </button>
                        <button type="button" class="prompt-actions__chat is-disabled" id="openClaudeButton" data-wpt-web="claude" disabled aria-disabled="true" title="Copy the prompt first">
                            <svg class="prompt-actions__icon" aria-hidden="true"><use href="#icon-claude"></use></svg>
                            Claude (Web)
                        </button>
                    </span>
                    <span id="ask-folder-handoff-hint" class="prompt-actions__hint" aria-live="polite">Copy the prompt first</span>
                </div>
            </div>
            </div>
            <div class="modal-footer prompt-builder__footer">
                <button type="button" class="prompt-builder__cancel" data-dismiss="modal">Cancel</button>
            </div>
        </div>
        </div>
    </div>

    <!-- Quiz CSV Modal -->
    <div class="modal" id="quizModal" style="display:none;">
        <div class="modal-dialog modal-lg" role="document">
        <div class="modal-content">
            <div class="modal-header">
            <h4 id="quizModalLabel" class="modal-title mt-0">Quiz</h4>
            <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                <span aria-hidden="true">&times;</span>
            </button>
            </div>
            <div class="modal-body">
            <p>If you want to take the quiz at my dedicated app, copy the CSV below and paste it into <a href="https://wengindustries.com/app/quiz-gsheet/gsheets/_Special%20-%20User%20Provides/Intake.php" target="_blank" rel="noopener noreferrer">Weng's Quiz app</a>.</p>
            <textarea id="quizCsvText" class="form-control mx-auto w-full" rows="10" readonly></textarea>
            </div>
            <div class="modal-footer text-center">
                <button type="button" class="btn btn-primary mt-4 p-2 bg-blue-300" id="copyQuizCsvButton">
                    <i class="fas fa-copy"></i> 1. Copy CSV
                </button>
                <button type="button" class="btn btn-success mt-4 p-2 ml-2 bg-blue-200" id="openQuizAppButton">
                    <i class="fas fa-external-link-alt"></i> 2. Open Quiz App
                </button>
                <button type="button" class="btn btn-secondary mt-4 p-2 ml-2" data-dismiss="modal">Close</button>
            </div>
        </div>
        </div>
    </div>

    <!-- Share the search -->
    <div id="share-search-title-wrapper" class="hidden">
        <span id="share-search-titles" class="hoverable cursor-pointer" data-toggle="modal" data-target="#shareModal">
            <i>Share the search:&nbsp;</i>
            <span class="fas fa-share-alt"></span>
        </span>
    </div>
    </div> <!-- #searcher-containers -->

    <!-- Table of Contents Button (shows only when TOC content detected) -->
    <button id="toc-toggler" class="toc-button" title="Table of Contents" style="display: none;">
        <i class="fas fa-list"></i>
        <div id="mobile-tap" style="display: none;"></div>
        <div id="toc"></div>
    </button>

    <!-- Mindmap Button (shows only when mindmap content detected) -->
    <button id="mindmap-button" class="mindmap-button" title="Mindmap" style="display: none;">
        <i class="fas fa-project-diagram"></i>
    </button>

    <!-- Mindmap Panel -->
    <div id="mindmap-panel" class="mindmap-panel">
        <div class="mindmap-header">
            <h3>Mindmap</h3>
            <div class="mindmap-controls">
                <button id="mindmap-cycle-type" class="mindmap-control-btn" title="Cycle Type">
                    <i class="fas fa-sync-alt"></i>
                </button>
                <div class="mindmap-divider"></div>
                <button id="mindmap-zoom-out" class="mindmap-control-btn" title="Zoom Out">
                    <i class="fas fa-search-minus"></i>
                </button>
                <button id="mindmap-zoom-reset" class="mindmap-control-btn" title="Reset Zoom">
                    <i class="fas fa-compress"></i>
                </button>
                <button id="mindmap-zoom-in" class="mindmap-control-btn" title="Zoom In">
                    <i class="fas fa-search-plus"></i>
                </button>
                <div class="mindmap-divider"></div>
                <button id="mindmap-reset-positions" class="mindmap-control-btn" title="Reset Node Positions">
                    <i class="fas fa-undo"></i>
                </button>
                <div class="mindmap-divider"></div>
                <button id="mindmap-fullscreen" class="mindmap-control-btn" title="Fullscreen">
                    <i class="fas fa-expand"></i>
                </button>
            </div>
            <button id="mindmap-close" class="mindmap-close">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <div id="mindmap-content" class="mindmap-content">
            <div class="mindmap-empty">No mindmap available for this document.</div>
        </div>
    </div>

    <!-- Fullscreen Modal -->
    <div id="mindmap-fullscreen-modal" class="mindmap-fullscreen-modal">
        <div class="mindmap-fullscreen-header">
            <h3>Mindmap - Fullscreen</h3>
            <div class="mindmap-fullscreen-controls">
                <button id="mindmap-fullscreen-cycle-type" class="mindmap-control-btn" title="Cycle Type">
                    <i class="fas fa-sync-alt"></i>
                </button>
                <div class="mindmap-divider"></div>
                <button id="mindmap-fullscreen-zoom-out" class="mindmap-control-btn" title="Zoom Out">
                    <i class="fas fa-search-minus"></i>
                </button>
                <button id="mindmap-fullscreen-zoom-reset" class="mindmap-control-btn" title="Reset Zoom">
                    <i class="fas fa-compress"></i>
                </button>
                <button id="mindmap-fullscreen-zoom-in" class="mindmap-control-btn" title="Zoom In">
                    <i class="fas fa-search-plus"></i>
                </button>
                <div class="mindmap-divider"></div>
                <button id="mindmap-fullscreen-reset-positions" class="mindmap-control-btn" title="Reset Node Positions">
                    <i class="fas fa-undo"></i>
                </button>
            </div>
            <button id="mindmap-fullscreen-close" class="mindmap-fullscreen-close">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <div id="mindmap-fullscreen-content" class="mindmap-fullscreen-content">
            <div class="mindmap-empty">No mindmap available for this document.</div>
        </div>
    </div>

    <script src="assets/js/vendors/MarkdownItLatex.umd.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/markdown-it@12.0.4/dist/markdown-it.min.js"></script>
    <script src="https://cdn.bootcdn.net/ajax/libs/markdown-it-emoji/1.4.0/markdown-it-emoji.min.js"></script>
    <script src="https://unpkg.com/markdown-it-anchor@8.6.5/dist/markdownItAnchor.umd.js"></script>
    
    <!-- D3.js for interactive mindmaps -->
    <script src="https://d3js.org/d3.v7.min.js"></script>

    <script>
    fetch("./config.json")
    .then(response => response.json())
    .then(data => {
        if(typeof window?.config === "undefined") {
            window.config = {};
        }
        window.config.imgHostedUrl = data.imgHostedUrl;
    });
    </script>
    <script src="assets/js/modal.js"></script>
    <script src="assets/js/encryption.js"></script>
    <script src="assets/js/private-auth.js"></script>
    <script src="<?php echo brainAssetUrl('assets/js/kanban-board.js'); ?>"></script>
    <script src="<?php echo brainAssetUrl('assets/js/quiz-player.js'); ?>"></script>
    <script src="<?php echo brainAssetUrl('assets/js/note-opener.js'); ?>"></script>
    <script src="assets/js/mindmap.js"></script>
    <script src="assets/js/theme-enhancer.js"></script>
    <script src="assets/js/track-learning.js"></script>
    <script src="env/icon-rules.js"></script>
    <script src="env/icon-resolve.js"></script>
    <script src="assets/js/prompt-targets.js" defer></script>
    <script src="assets/js/index.js"></script>
    <script src="<?php echo brainAssetUrl('assets/js/searchers.js'); ?>"></script>
    <script src="assets/js/link-popover.js"></script>
    <script src="assets/js/vendors/jquery.highlight-5.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/jquery-ui-touch-punch@0.2.3/jquery.ui.touch-punch.min.js"></script>
    <script src="assets/js/diff.js"></script>

    <div id="practice-modal" class="practice-modal" hidden>
        <section id="practice-panel" class="practice-panel" role="dialog" aria-modal="true" aria-labelledby="practice-title" hidden>
            <div class="practice-panel__bar">
                <h3 id="practice-title">Practice this lesson</h3>
                <div class="practice-modes" role="group" aria-label="Practice mode">
                    <button type="button" id="practice-mode-retype" class="is-active" aria-pressed="true">Retype</button>
                    <button type="button" id="practice-mode-rearrange" aria-pressed="false">Rearrange</button>
                    <button type="button" id="practice-mode-quiz" aria-pressed="false">Quiz</button>
                </div>
                <button type="button" id="practice-close">Close</button>
            </div>
            <div class="practice-panel__body">
                <p class="practice-narrow">
                    <button type="button" id="practice-narrow-open" aria-expanded="false" aria-controls="practice-scope">Too long to practice? Narrow the scope</button>
                </p>
                <p id="practice-scope-status" class="practice-scope-status" hidden></p>
                <div id="practice-scope" class="practice-scope" hidden>
                    <div class="practice-scope__choices" role="group" aria-label="Ways to shorten practice">
                        <button type="button" id="practice-scope-snippets">Code snippets</button>
                        <button type="button" id="practice-scope-headings">Table of contents</button>
                        <button type="button" id="practice-scope-highlight">Highlight a passage</button>
                        <button type="button" id="practice-scope-reset">Reset</button>
                    </div>
                    <div id="practice-scope-snippet-list" class="practice-scope__list" hidden></div>
                    <div id="practice-scope-heading-list" class="practice-scope__list" hidden></div>
                </div>
                <p id="practice-empty" class="practice-empty" hidden>This lesson has nothing to practice yet.</p>
                <div id="practice-retype">
                    <fieldset class="practice-difficulty">
                        <legend>Difficulty</legend>
                        <p id="practice-level-popover" class="practice-level-popover" role="tooltip"></p>
                        <label title="Highlights matching code as you type"><input type="radio" name="practice-level" value="1" checked> Level <span class="practice-level-key">1</span></label>
                        <label title="Covers stretches of the code and reveals them briefly"><input type="radio" name="practice-level" value="2"> Level <span class="practice-level-key">2</span></label>
                        <label title="Covers more of the code for longer"><input type="radio" name="practice-level" value="3"> Level <span class="practice-level-key">3</span></label>
                        <span class="practice-level-info-wrap">
                            <button type="button" id="practice-level-info" class="practice-level-info" aria-expanded="false" aria-controls="practice-level-info-popover" aria-label="About difficulty levels">
                                <i class="fas fa-info-circle" aria-hidden="true"></i>
                            </button>
                            <p id="practice-level-info-popover" class="practice-level-info-popover" role="tooltip"></p>
                        </span>
                    </fieldset>
                    <div class="practice-columns">
                        <div>
                            <h4>Correct code</h4>
                            <p class="practice-hint">Edit the sample if you want a shorter passage.</p>
                            <div id="practice-source" class="practice-source" contenteditable="true" spellcheck="false" data-level="1"></div>
                        </div>
                        <div>
                            <h4>Retype it</h4>
                            <p class="practice-hint">
                                <button type="button" id="practice-erase">Clear</button>
                                <span id="practice-accuracy"></span>
                            </p>
                            <textarea id="practice-input" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Type the code from the left"></textarea>
                        </div>
                    </div>
                </div>
                <div id="practice-rearrange" hidden>
                    <p class="practice-hint">Drag a line, or use the arrows, until the snippet is back in order.</p>
                    <button type="button" id="practice-shuffle">Shuffle</button>
                    <div id="practice-lines" class="practice-lines"></div>
                    <p id="practice-rearrange-status" class="practice-status"></p>
                </div>
                <div id="practice-quiz" hidden>
                    <p class="practice-hint">This prompt quizzes you on the open lesson. The chatbot asks how many questions you want, then returns a CSV code block followed by the questions.</p>
                    <p class="practice-quiz__suggest">
                        <span>Suggested reply</span>
                        <code id="practice-quiz-reply">1. 10. 2. You choose. 3. A Mix.</code>
                        <button type="button" id="practice-quiz-copy-reply">Copy reply</button>
                    </p>
                    <details class="why-not-auto">
                      <summary class="why-not-auto__summary"><span class="why-not-auto__icon" aria-hidden="true">i</span> Why is this not automatic</summary>
                      <div class="why-not-auto__body">
                        <p>Weng provides this service for free and cannot cover the ongoing cost of AI tokens. That's why this Prompt Builder is designed to let users supply their own AI processing resources rather than having the app pay for them. This is also why AI processing isn't integrated directly into the app for a more seamless experience.</p>
                        <p>There are several ways to accomplish this:</p>
                        <ol>
                          <li><strong>Copy the generated prompt into ChatGPT or Claude:</strong> Users can use their existing AI subscriptions to process the prompt.</li>
                          <li><strong>Copy the generated prompt into an AI harness like Cursor or Claude Code:</strong> Users can leverage their own AI coding environments and available token allowances.</li>
                          <li><strong>Provide their own API key:</strong> The app could process prompts directly using the user's API key, with usage billed to the user. However, this requires trusting that the app does not store, log, or copy the key. This is generally easier to verify with a locally running application or a Chrome extension, although neither is inherently secure without reviewing how it handles credentials.</li>
                        </ol>
                        <p><strong>For now, letting you use your own AI tools is the most practical approach.</strong> It keeps the service free while allowing you to use AI resources you already have access to. This app uses the method best suited to its particular workflow.</p>
                        <p>If the service eventually becomes commercial and can sustain the cost of AI tokens, AI processing could be integrated directly into the app for a more seamless experience.</p>
                      </div>
                    </details>
                    <label class="practice-quiz__label" for="practice-quiz-prompt">Prompt preview</label>
                    <textarea id="practice-quiz-prompt" readonly spellcheck="false"></textarea>
                    <div class="practice-quiz__actions prompt-actions">
                        <button type="button" id="practice-quiz-copy" class="prompt-actions__copy">Copy prompt</button>
                        <span class="prompt-actions__open">Open in
                            <button type="button" id="practice-quiz-chatgpt" class="prompt-actions__chat is-disabled" data-wpt-web="chatgpt" disabled aria-disabled="true" title="Copy the prompt first">
                                <svg class="prompt-actions__icon" aria-hidden="true"><use href="#icon-chatgpt"></use></svg>
                                ChatGPT (Web)
                            </button>
                            <button type="button" id="practice-quiz-claude" class="prompt-actions__chat is-disabled" data-wpt-web="claude" disabled aria-disabled="true" title="Copy the prompt first">
                                <svg class="prompt-actions__icon" aria-hidden="true"><use href="#icon-claude"></use></svg>
                                Claude (Web)
                            </button>
                        </span>
                        <span id="practice-quiz-handoff-hint" class="prompt-actions__hint" aria-live="polite">Copy the prompt first</span>
                        <a id="practice-quiz-app" class="practice-quiz__app" href="https://wengindustries.com/app/quiz-gsheet/gsheets/_Special%20-%20User%20Provides/Intake.php" target="_blank" rel="noopener noreferrer">Open quiz app</a>
                    </div>
                    <p id="practice-quiz-status" class="practice-status" aria-live="polite"></p>
                    <section id="practice-quiz-next" class="practice-quiz-next" hidden>
                        <h4>What to do now?</h4>
                        <div class="practice-quiz-next__option">
                            <p>You can get quizzed in here. The app tracks Score next to the date and percent scrolled.</p>
                            <label class="practice-quiz__label" for="practice-quiz-intake">Intake the CSV here</label>
                            <textarea id="practice-quiz-intake" spellcheck="false" placeholder="Paste the CSV code block from the chat"></textarea>
                            <button type="button" id="practice-quiz-intake-start">Start quiz from CSV</button>
                            <div id="practice-quiz-runner" class="practice-quiz-runner"></div>
                        </div>
                        <div class="practice-quiz-next__option">
                            <p>Or you can get quizzed at the chat page (ChatGPT or Claude). Ask it to give you the answer key, or to quiz you one question at a time.</p>
                        </div>
                        <div class="practice-quiz-next__option">
                            <p>Or you can get quizzed at the dedicated quiz app by copying the CSV to <a href="https://wengindustries.com/app/quiz-gsheet/gsheets/" target="_blank" rel="noopener noreferrer">https://wengindustries.com/app/quiz-gsheet/gsheets/</a>.</p>
                        </div>
                    </section>
                </div>
            </div>
        </section>
    </div>

    <div id="practice-highlight-modal" class="practice-highlight-modal" hidden>
        <div class="practice-highlight-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="practice-highlight-title">
            <div class="practice-highlight-modal__header">
                <h3 id="practice-highlight-title">Select a passage to practice</h3>
                <p>This is a separate copy of the lesson, not the original article. Drag across the passage you want.</p>
                <div class="practice-highlight-modal__actions">
                    <button type="button" id="practice-highlight-use" disabled>Practice this selection</button>
                    <button type="button" id="practice-highlight-cancel">Cancel</button>
                </div>
            </div>
            <div id="practice-highlight-article" class="practice-highlight-article"></div>
        </div>
    </div>

    <script src="assets/js/game.js"></script>

    <script src="<?php echo brainAssetUrl('./assets/js/image-modal.js'); ?>"></script>
</body>

</html>
