var app = {
    init: async function() {
        this.setupLatestNotes();

        // Inject the topics tree HTML partial before anything else reads #topics-list.
        // Served as a static .html so the browser can cache it via Last-Modified / 304.
        try {
            const partialHtml = await fetch("./cachedResPartial.html").then(r => r.text());
            const topicsList = document.getElementById("topics-list");
            if (topicsList) {
                topicsList.innerHTML = partialHtml;
                if (typeof applyIconRules === "function") applyIconRules(topicsList);
            }
        } catch (e) {
            console.error("Failed to load cachedResPartial.html", e);
        }
        window.__topicsReady = true;
        document.dispatchEvent(new CustomEvent("topics-ready"));

        const resource = await fetch("./cachedResData.json").then(response=>response.json());

        window.folders = resource.dirs;
        window.sortSpec = resource.sort_spec;
        
        // Load imaged notes data for random note prioritization
        try {
            const imagedResource = await fetch("./cachedResDataImaged.json").then(response=>response.json());
            window.foldersImaged = imagedResource.dirs;
        } catch (e) {
            console.warn("cachedResDataImaged.json not found, random note will use all notes");
            window.foldersImaged = [];
        }

        if (window.TrackLearning) window.TrackLearning.start();
        
        // initFolderDoms();
        
        this.setupCountNotes();
        this.setupPrint();
        this.setupTooltipInteraction();
        this.setupRefreshPage();
        
        this.setupMoreNotebooks();
        this.setupExploreInteractions();
        this.setupModalOpens();

        this.setupExpandAllFolders._init()
        window.lastClickedNote = null;
        this.setupJumpToTopics._init();
        this.setupScrollArrows();
        this.setupExpandNote();
        this.setupRandomNote._init();
        this.setupQuizModal();

    }, // init

    setupLatestNotes: function() {
        const root = document.getElementById("latest-notes");
        if (!root) return;

        const modal = document.getElementById("latestNotesModal");
        const actionBtn = document.getElementById("latest-notes-action");
        const modeBtn = document.getElementById("latest-notes-mode");
        const menu = document.getElementById("latest-notes-menu");
        const listEl = document.getElementById("latest-notes-list");
        const moreLink = document.getElementById("latest-notes-more");
        const checkoutLatestNotes = root.getAttribute("data-checkout-latest-notes") === "true";
        const checkoutLatestGit = root.getAttribute("data-checkout-latest-git") === "true";
        const showChooser = checkoutLatestNotes && checkoutLatestGit;
        const modeKey = "devbrain-latest-notes-mode";
        let mode = "notes";

        if (showChooser) {
            try {
                const saved = localStorage.getItem(modeKey);
                if (saved === "commits" || saved === "notes") mode = saved;
            } catch (e) {}
        }

        if (moreLink) moreLink.href = window.commitsURL;

        const syncMenu = () => {
            if (!menu) return;
            menu.querySelectorAll("[data-mode]").forEach((item) => {
                item.setAttribute("aria-checked", item.getAttribute("data-mode") === mode ? "true" : "false");
            });
        };
        const closeMenu = () => {
            if (!menu || !modeBtn) return;
            menu.hidden = true;
            modeBtn.setAttribute("aria-expanded", "false");
        };
        const openMenu = () => {
            if (!menu || !modeBtn) return;
            menu.hidden = false;
            modeBtn.setAttribute("aria-expanded", "true");
        };

        if (showChooser && modeBtn && menu) {
            syncMenu();

            modeBtn.addEventListener("click", (event) => {
                event.stopPropagation();
                if (menu.hidden) openMenu();
                else closeMenu();
            });

            menu.addEventListener("click", (event) => {
                const item = event.target.closest("[data-mode]");
                if (!item) return;
                mode = item.getAttribute("data-mode") === "commits" ? "commits" : "notes";
                try { localStorage.setItem(modeKey, mode); } catch (e) {}
                syncMenu();
                closeMenu();
            });

            document.addEventListener("click", (event) => {
                if (!root.contains(event.target)) closeMenu();
            });
        }

        const closeModal = () => {
            if (modal) modal.style.display = "none";
        };
        if (modal) {
            modal.querySelectorAll('[data-dismiss="modal"]').forEach((el) => {
                el.addEventListener("click", closeModal);
            });
            modal.addEventListener("click", (event) => {
                if (!event.target.closest(".modal-content")) closeModal();
            });
        }

        const noteLabel = (el) => {
            const clone = el.cloneNode(true);
            clone.querySelectorAll(".custom-icon, .quiz-pill, .csv-pill, .kanban-folder-jump, .quiz-folder-jump").forEach((node) => node.remove());
            return clone.textContent.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
        };

        const openMatchedNote = (title) => {
            const wanted = title.trim().toLowerCase();
            const files = Array.from(document.querySelectorAll(".name.is-file"));
            let file = files.find((el) => noteLabel(el) === wanted);
            if (!file) {
                const partial = files.filter((el) => noteLabel(el).includes(wanted));
                if (partial.length === 1) file = partial[0];
            }
            if (!file || !file.dataset.id || typeof openNote !== "function") return;
            const row = file.closest("li");
            if (row && typeof toOpenUp_Exec === "function") toOpenUp_Exec(row);
            openNote(file.dataset.id);
            const side = document.getElementById("side-a");
            if (side) side.scrollIntoView({ behavior: "smooth", block: "start" });
        };

        const searchTitle = (title) => {
            const go = () => {
                const input = document.getElementById("searcher-input");
                if (input) {
                    input.removeAttribute("readonly");
                    input.value = title;
                }
                if (typeof window.searchAllTitles === "function") {
                    window.searchAllTitles({
                        searchText: title,
                        jumpTo: false,
                        recommendContent: true
                    });
                }
                openMatchedNote(title);
            };
            if (window.__topicsReady) go();
            else document.addEventListener("topics-ready", go, { once: true });
        };

        const renderNotes = (groups) => {
            listEl.replaceChildren();
            if (!groups.length) {
                const empty = document.createElement("p");
                empty.className = "latest-notes-modal__empty";
                empty.textContent = "No notes in the last 5 days.";
                listEl.appendChild(empty);
                return;
            }
            groups.forEach((group) => {
                const heading = document.createElement("h5");
                heading.className = "latest-notes-modal__day";
                heading.textContent = group.dateLabel;
                listEl.appendChild(heading);
                group.notes.forEach((title) => {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "latest-notes-modal__note";
                    button.textContent = title;
                    button.addEventListener("click", () => {
                        closeModal();
                        searchTitle(title);
                    });
                    listEl.appendChild(button);
                });
            });
        };

        const loadNotes = async () => {
            listEl.replaceChildren();
            const loading = document.createElement("p");
            loading.className = "latest-notes-modal__empty";
            loading.textContent = "Loading recent notes…";
            listEl.appendChild(loading);

            try {
                const response = await fetch("./cachedLatestNotes.json");
                if (!response.ok) throw new Error("missing latest notes cache");
                const payload = await response.json();
                renderNotes(Array.isArray(payload.groups) ? payload.groups : []);
            } catch (e) {
                listEl.replaceChildren();
                const failed = document.createElement("p");
                failed.className = "latest-notes-modal__empty";
                failed.textContent = "Latest notes have not been built yet.";
                listEl.appendChild(failed);
            }
        };

        const openCommits = () => {
            if (window.commitsURL) window.open(window.commitsURL, "_blank", "noopener");
        };

        actionBtn.addEventListener("click", () => {
            closeMenu();
            if (!checkoutLatestNotes || (showChooser && mode === "commits")) {
                openCommits();
                return;
            }
            if (!modal) return;
            modal.style.display = "block";
            loadNotes();
        });

        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape") return;
            if (menu && !menu.hidden) closeMenu();
            else if (modal && modal.style.display === "block") closeModal();
        });
    }, // setupLatestNotes

    setupQuizModal: function() {
        document.getElementById('openQuizAppButton')?.addEventListener('click', function() {
            window.open('https://wengindustries.com/app/quiz-gsheet/gsheets/_Special%20-%20User%20Provides/Intake.php', '_blank');
        });
    }, // setupQuizModal
    
    setupCountNotes: function() {
        if (document?.getElementById("count-notes")) {
            const countNotes = document.querySelectorAll(".name.is-file:not(.is-quiz)").length;
            document.getElementById("count-notes").innerText = `${countNotes - 2} Notes!`;
        }
    }, // setupCountNotes

    setupPrint: function() {
        document.getElementById("print-btn").addEventListener("click", ()=>{
            window.print();
        })
    }, // setupPrint

    setupTooltipInteraction: function() {
        // Close tooltip if clicked outside
        setTimeout(() => {
            $('body').on('click', function (e) {
                //debugger;
                var $el = $(e.target);
                if ($el?.data('toggle') !== 'tooltip' && $el.closest(".tooltip").length === 0) {
                    $(".tooltip-inner").closest(".tooltip").prev().click();
                }
            });

        }, 100)
    }, // setupTooltipInteraction

    setupRefreshPage: function() {
        // Clicking title refreshes page
        document.getElementById("title").addEventListener("click", ()=>{
            window.location.search="";
        });
    }, // setupRefreshPage

    setupMoreNotebooks: function() {

        // Hide brain link that is the current brain
        document.querySelectorAll("[data-hide-if-url-contains]").forEach(el => {
            const willMatchUrlContains = el.getAttribute("data-hide-if-url-contains")
            const possibleMatches = willMatchUrlContains.split(',').map(s => s.trim());
            const matched = possibleMatches.some(match => window.location.href.indexOf(match) !== -1);
            if (matched) el.classList.add("hidden")
        });
        document.querySelector(".more-notes").classList.remove("invisible");

        // Handle clicks on the ::after pseudo-element area (mobile expand text)
        $(document).on('click', '.more-notes:not(.mobile-active)', function(e) {
            // Get the position of the click relative to the element
            const rect = this.getBoundingClientRect();
            const clickY = e.clientY - rect.top;
            const elementHeight = $(this).outerHeight();
            
            // Check if click is in the bottom area where ::after pseudo-element appears
            // The ::after element appears below the main content
            if (clickY > elementHeight - 25) { // 25px is approximate area of ::after content
                $(this).toggleClass('mobile-active');
                e.preventDefault();
                e.stopPropagation();
            }
        });
    }, // setupMoreNotebooks

    setupExploreInteractions: function() {

        const topicsList = document.getElementById("topics-list");
        if (topicsList) {
            const clearFolderHighlight = () => {
                const now = Date.now();
                topicsList.querySelectorAll(".accordion.meta.highlight").forEach(el => {
                    const until = Number(el.dataset.jumpHighlightUntil || 0);
                    if (until > now) return;
                    el.classList.remove("highlight");
                });
            };
            topicsList.addEventListener("click", clearFolderHighlight, true);
            topicsList.addEventListener("mouseenter", clearFolderHighlight, true);
        }

        document.querySelectorAll(".name.is-folder").forEach(el=>{
            el.addEventListener("click", (event)=>{
                const folderEl = event.target.closest('.name.is-folder');
                if (!folderEl) return;

                let interruptDefaultBehaavior = sendToOtherWorkhouses(folderEl)
                if(interruptDefaultBehaavior) {
                    return;
                }
                event.stopPropagation();
                event.preventDefault();

                const row = folderEl.closest('li');
                const ul = row?.querySelector('ul');
                if(ul) {
                    ul.style.display = ul.style.display === 'none' ? 'block' : 'none';
                }
            }); // click
        });
        document.querySelectorAll(".name.is-file").forEach(el=>{
            el.addEventListener("click", (event)=>{
                event.stopPropagation();
                event.preventDefault();
                const el = event.target.closest('.name.is-file');
                if (!el) return;
                const id = el.dataset["id"];
                const row = el.closest("li");

                if (el.classList.contains('is-quiz')) {
                    window.lastClickedNote = row;
                    openQuiz(id);
                    return;
                }
                
                window.lastClickedNote = row;

                if(el.parentElement.className.includes("highlight")) {
                    el.parentElement.classList.remove("highlight");
                }

                if(!document.getElementById("share-search-title-wrapper")?.className?.includes("hidden")) {
                    document.getElementById("share-search-title-wrapper").classList.add("hidden")
                }
                
                const btnGroup = row.querySelector(".note-item-buttons")
                if(!btnGroup.querySelector(".fa-book-reader")) {
                    btnGroup.append((()=>{
                        var iTag = document.createElement("i");
                        iTag.className = "fas fa-book-reader";
                        return iTag;
                    })())
                }

                if(!document.getElementById("share-search-title-wrapper")?.className?.includes("hidden")) {
                    document.getElementById("share-search-title-wrapper").classList.add("hidden")
                }

                openNote(id);
            }); // click
        });
    }, // setupExploreInteractions

    setupModalOpens: function() {
        document.querySelectorAll("[data-target]").forEach(el=>{

            el.addEventListener("click", (event)=>{
                var el = event.target;
                if(!el.matches("[data-target")) {
                    el = el.closest("[data-target]");
                }
                var qs = el.getAttribute("data-target");
                if(qs.length>1) {
                    qs = qs.substr(1);
                    document.getElementById(qs).modal("show");
                }
            });
        })
    }, // setupModalOpens

    setupExpandNote: function() {
        // UX: Can collapse summary reading to more easily reach the topics navigator
        document.getElementById("summary-collapser")?.addEventListener("click", (event) => {
            // Reset the bottom expand/collapse shortcut button
            if (event.target.className.includes("stated")) {
                event.target.classList.remove("stated");
                document.getElementById("summary-outer").classList.add("hidden");
            } else {
                event.target.classList.add("stated");
                document.getElementById("summary-outer").classList.remove("hidden");
            }

        });
    }, // setupExpandNote

    setupExpandAllFolders: {
        _init: function() {
            document.getElementById("expand-all-folders").addEventListener("click", ()=>{
                this.expandAllFolders();
            })
        }, // init

        expandAllFolders: function() {
            const $styleBlock = $("#style-toggle-all-expand");
            const isOn = $styleBlock.text().trim().length > 0;
            if (isOn) {
                $styleBlock.text("");
            } else {
                $styleBlock.html("ul { display: block !important; }");
            }
        } // expandAllFolders
    }, // setupExpandAllFolders

    setupJumpToTopics: {
        /**
         * Setup Jump to Topics
         * First click Jump to Topics will show folder of all the notes that the opened note is from
         * And if clicked within 2 seconds, jumps up to the top of the topics showing the search controls
         */
        thresholdJumpedTopics: false,
        _init: function() {
            document.querySelector("#jump-curriculum").addEventListener("click", ()=>{
                this.jumpToTopics();
            });
        },
        jumpToTopics: function() {
        
            if (!this.thresholdJumpedTopics && window.lastClickedNote) {
                window.lastClickedNote.closest("ul").scrollIntoView();
                // document.querySelector('#side-b').scrollIntoView({ behavior: 'smooth' });
                window.addEventListener("scrollend", () => {
                    window.scrollBy({ top: -30, left: 0, behavior: "smooth" });
                }, { once: true });
                this.thresholdJumpedTopics = true;
                setTimeout(() => {
                    this.thresholdJumpedTopics = false;
                }, 2000);
                return;
            }
            document.querySelector('#side-b').scrollIntoView({ behavior: 'smooth' });
        }, // jumpToTopics

    }, // setupJumpToTopics

    /**
     * Floating up/down arrows at the bottom-right corner
     * Up: to the opened lesson (even if collapsed), or to the page top when there's no lesson or already at it
     * Down: to the opened lesson's row in the topics, opening its folders up to the root; otherwise to the start of the topics
     * Each arrow folds away when it would do nothing
     */
    setupScrollArrows: function() {
        const upBtn = document.getElementById("scroll-arrow-up");
        const downBtn = document.getElementById("scroll-arrow-down");
        if (!upBtn || !downBtn) return;

        const THRESHOLD = 24;
        const LESSON_GAP = 10;

        const behavior = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        const maxScroll = () => Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
        const pageTopOf = (el) => el.getBoundingClientRect().top + window.scrollY;
        // Near the page bottom the browser can't reach the target, so compare with where it actually lands
        const isAt = (top) => Math.abs(window.scrollY - Math.min(Math.max(top, 0), maxScroll())) <= THRESHOLD;

        const openedLesson = () => {
            const side = document.getElementById("side-a");
            return side && !side.classList.contains("hidden") ? side : null;
        };

        const upTarget = () => {
            const lesson = openedLesson();
            if (lesson) {
                const top = Math.max(pageTopOf(lesson) - LESSON_GAP, 0);
                if (window.scrollY > top + THRESHOLD) return top;
            }
            return 0;
        };

        const lessonRow = () => {
            if (!openedLesson() || typeof findCurrentNoteRow !== "function") return null;
            return findCurrentNoteRow();
        };

        const topicsStart = () => document.getElementById("side-b");

        const isRowInView = (row) => {
            // A row inside a closed folder has no boxes
            if (!row.getClientRects().length) return false;
            const rect = row.getBoundingClientRect();
            return rect.top >= 0 && rect.bottom <= window.innerHeight;
        };

        const setHidden = (button, hidden) => {
            button.classList.toggle("scroll-arrow--hidden", hidden);
            if (hidden) {
                button.setAttribute("aria-hidden", "true");
                button.setAttribute("tabindex", "-1");
                if (document.activeElement === button) button.blur();
            } else {
                button.removeAttribute("aria-hidden");
                button.removeAttribute("tabindex");
            }
        };

        const update = () => {
            const top = upTarget();
            const upToLesson = top > 0;
            setHidden(upBtn, !upToLesson && window.scrollY <= THRESHOLD);
            upBtn.title = upToLesson ? "Scroll to lesson" : "Scroll to top";
            upBtn.setAttribute("aria-label", upBtn.title);

            const row = lessonRow();
            const start = topicsStart();
            if (row) {
                setHidden(downBtn, isRowInView(row));
                downBtn.title = "Scroll to lesson in topics";
            } else {
                setHidden(downBtn, !start || isAt(pageTopOf(start)));
                downBtn.title = "Scroll to topics";
            }
            downBtn.setAttribute("aria-label", downBtn.title);
        };

        let frame = null;
        const scheduleUpdate = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = null;
                update();
            });
        };

        upBtn.addEventListener("click", () => {
            window.scrollTo({ top: upTarget(), behavior: behavior() });
        });

        downBtn.addEventListener("click", () => {
            if (lessonRow() && typeof goToItem === "function") {
                goToItem();
            } else {
                const start = topicsStart();
                if (start) window.scrollTo({ top: Math.max(pageTopOf(start), 0), behavior: behavior() });
            }
        });

        window.addEventListener("scroll", scheduleUpdate, { passive: true });
        window.addEventListener("resize", scheduleUpdate);
        document.addEventListener("noteOpened", scheduleUpdate);
        // Opening or closing folders and collapsing the lesson move things without scrolling
        if (typeof ResizeObserver === "function") {
            new ResizeObserver(scheduleUpdate).observe(document.body);
        }
        update();
    }, // setupScrollArrows

    setupRandomNote: {
        _init: function() {
            const button = document.getElementById("get-random-note");
            const chevron = document.getElementById("random-note-chevron");
            const dropdown = document.getElementById("random-note-dropdown");
            
            button.addEventListener("click", () => {
                this.openRandomNote();
                button.disabled = true; // Disable the button
                setTimeout(() => {
                    button.disabled = false; // Re-enable the button after 2 seconds
                }, 2000); // 2000 milliseconds = 2 seconds
            });
            
            // Toggle dropdown on chevron click
            chevron.addEventListener("click", (e) => {
                e.stopPropagation();
                const isVisible = dropdown.style.display !== "none";
                dropdown.style.display = isVisible ? "none" : "block";
                chevron.classList.toggle("active", !isVisible);
            });
            
            // Close dropdown when clicking outside
            document.addEventListener("click", (e) => {
                if (!e.target.closest("#random-note-wrapper")) {
                    dropdown.style.display = "none";
                    chevron.classList.remove("active");
                }
            });
        },
        openRandomNote: function() {
            const prioritizeImages = document.getElementById("prioritize-images")?.checked ?? true;
            let noteElement = null;
            
            // If prioritize images is enabled and we have imaged notes
            if (prioritizeImages && window.foldersImaged && window.foldersImaged.length > 0) {
                // Filter to only .md files (not directories)
                const imagedNotes = window.foldersImaged.filter(item => item.current.endsWith('.md'));
                
                if (imagedNotes.length > 0) {
                    const i = Math.floor(Math.random() * imagedNotes.length);
                    const selectedNote = imagedNotes[i];
                    
                    // Find the correct ID by matching path_tp in the main folders array
                    const matchingFolder = window.folders.find(f => f.path_tp === selectedNote.path_tp);
                    if (matchingFolder) {
                        noteElement = document.querySelector(`.name.is-file[data-id="${matchingFolder.id}"]`);
                        if (noteElement) {
                            this.expandToNote(noteElement);
                            openNote(matchingFolder.id);
                            return;
                        }
                    }
                }
            }
            
            // Fallback: use all notes from DOM
            const notes = Array.from(document.querySelectorAll(".name.is-file:not(.is-quiz)"));
            const i = Math.floor(Math.random() * notes.length);
            noteElement = notes[i];
            const noteId = noteElement.dataset["id"];
            this.expandToNote(noteElement);
            openNote(noteId);
        },
        expandToNote: function(noteElement) {
            // Expand all parent folders to make the note visible when user navigates to topics
            if (!noteElement) return;
            
            let parent = noteElement.closest('ul');
            while (parent) {
                // Show this ul
                parent.style.display = 'block';
                // Move up to next parent ul
                parent = parent.parentElement?.closest('ul');
            }
            
            // Store reference for "Jump to Topics" functionality
            const row = noteElement.tagName.toLowerCase() === "li" ? noteElement : noteElement.closest("li");
            window.lastClickedNote = row;
            
            // Note: We don't auto-scroll here to keep user at the opened note content at top
            // User can use "See topics" button to jump to the note in the folder tree
        }
    }, // setupRandomNote

} // app

/**
 * Open a quiz CSV file in the quiz modal.
 * @param {string|number} id - cachedResData.json entry id
 */
function openQuiz(id) {
    fetch("local-open.php?id=" + id)
        .then(response => response.text())
        .then((yamlTextish) => {
            const titleMatch = yamlTextish.match(/^title:\s*(.*?)\n/);
            const htmlMatch = yamlTextish.match(/^html:\s*\|([\s\S]*)/m);

            let title = titleMatch ? titleMatch[1].replace(/^ {2}/gm, '').trim() : 'Quiz';
            title = title.replace(/\.quiz\.csv$/i, '');

            let csvContent = htmlMatch ? htmlMatch[1].replace(/^ {2}/gm, '') : '';
            if (csvContent) {
                csvContent = csvContent
                    .split(/\r?\n/)
                    .filter(line => !/^,+$/.test(line.trim()))
                    .join('\n')
                    .trim();
            }

            if (csvContent === '__PRIVATE_BLOCKED__') {
                openPrivateAuthAndRetryQuiz(id);
                return;
            }

            document.getElementById('quizCsvText').value = csvContent;
            document.getElementById('quizModalLabel').textContent = 'Quiz: ' + title;

            if (typeof startInAppQuiz === 'function') {
                startInAppQuiz({
                    title: title,
                    csv: csvContent,
                    noteId: id,
                    summaryInnerEl: document.getElementById('summary-inner')
                });
            } else {
                document.getElementById('quizModal').modal('show');
            }

            document.getElementById('copyQuizCsvButton').onclick = function() {
                const textarea = document.getElementById('quizCsvText');
                const button = this;
                const originalText = button.innerHTML;
                const onCopied = () => {
                    button.innerHTML = '<i class="fas fa-check"></i> Copied!';
                    button.classList.add('btn-success');
                    button.classList.remove('btn-primary');
                    setTimeout(() => {
                        button.innerHTML = originalText;
                        button.classList.remove('btn-success');
                        button.classList.add('btn-primary');
                    }, 2000);
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(textarea.value).then(onCopied);
                } else {
                    textarea.select();
                    textarea.setSelectionRange(0, 99999);
                    document.execCommand('copy');
                    onCopied();
                }
            };
        });
}

function openPrivateAuthAndRetryQuiz(quizId) {
    if (window.privateAuthManager) {
        window.privateAuthManager.showModal();

        const authHandler = (event) => {
            if (event.detail.authenticated) {
                window.privateAuthManager.hideModal();
                openQuiz(quizId);
                document.removeEventListener('privateAuthChanged', authHandler);
            }
        };

        document.addEventListener('privateAuthChanged', authHandler);
    }
}

app.init();

// #region TODO: BELOW NEED REFACTOR

/**
 * 
 * @param {*} html 
 * @param {*} prefixCurriculumUrl Blank string by default. Otherwise we show links next to documents with the URL prefix here.
 * @returns 
 */
function htmlToIndentedList(html, prefixCurriculumUrl="", maxDepth=2, maxItems=20) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
  
    function traverseList(ulElement, indent = 0, currentDepth = 0) {
      if (currentDepth >= maxDepth) {
        return '';
      }

      const items = [];
      const liElements = Array.from(ulElement.children).slice(0, maxItems);
      
      for (let li of liElements) {
        const textEl = li.querySelector('.name');
        if (textEl) {
          let label = textEl.textContent.trim();
  
          if (prefixCurriculumUrl && textEl.tagName === 'A' && textEl.href) {
            label += ` (${textEl.getAttribute('href')})`;
          }
  
          items.push(`${'\t'.repeat(indent)}${label}`);
        }
  
        const nestedUL = li.querySelector('ul');
        if (nestedUL) {
          const nestedItems = traverseList(nestedUL, indent + 1, currentDepth + 1);
          if (nestedItems) {
            items.push(nestedItems);
          }
        }
      }

      if (ulElement.children.length > maxItems) {
        items.push(`${'\t'.repeat(indent)}... ${ulElement.children.length - maxItems} more items`);
      }

      return items.join('\n');
    }
  
    const rootUL = doc.querySelector('ul');
    return rootUL ? traverseList(rootUL) : '';
  }
  
  function folderRow(el) {
    return el && el.closest ? el.closest('li.accordion.meta') : null;
  }

  function shareFolderLink(el) {
    const folderLi = folderRow(el);
    if (!folderLi) return false;
    const path = folderLi.getAttribute('data-path');
    if (!path) return false;
    const url = window.location.origin + window.location.pathname + '?folder=' + encodeURIComponent(path);
    document.getElementById('shareModalLabel').textContent = 'Share folder link';
    document.getElementById('shareSnippet').value = url;
    document.getElementById('shareModal').modal('show');
    return true;
  }

  const enums = {OPEN_FOLDER: 0, DONT_OPEN_FOLDER:1};
  let askFolderContext = null;

  function sanitizedAskQuestion() {
    const input = document.getElementById('ask-folder-question');
    return (input ? input.value : '')
        .replace(/[^\w\s?.,]/g, '')
        .trim()
        .slice(0, 250);
  }

  function askFolderPromptText() {
    if (!askFolderContext) return '';
    const userQuestion = sanitizedAskQuestion();
    const { basePath, hierarchyText } = askFolderContext;
    return `Given this hierarchy of topics, answer user's question. If it cannot answer user's question, then tell the user that the knowledge isn't part of the notes and that they can reach out to Weng if they want specific notes for this at "weng@wengindustries.com". But then provide your knowledge. You may visit the relative URLs to get more information if needed. The basepath for those relative URLs is ${basePath}

    User's question:
    ${userQuestion}

    Hiearchy of topics:
    """
    ${hierarchyText}
    """`;
  }

  let askFolderCopiedPrompt = null;

  function syncAskFolderHandoff() {
    const text = askFolderPromptText();
    const ready = askFolderCopiedPrompt !== null && askFolderCopiedPrompt === text;
    const why = askFolderCopiedPrompt === null ? 'Copy the prompt first' : 'Prompt changed, copy again';
    ['openChatGPTButton', 'openClaudeButton'].forEach((id) => {
        const button = document.getElementById(id);
        if (!button) return;
        button.classList.toggle('is-disabled', !ready);
        button.disabled = !ready;
        if (ready) {
            button.removeAttribute('aria-disabled');
            button.removeAttribute('title');
        } else {
            button.setAttribute('aria-disabled', 'true');
            button.title = why;
        }
    });
    const hint = document.getElementById('ask-folder-handoff-hint');
    if (hint) {
        hint.textContent = ready ? '' : why;
        hint.hidden = ready;
        hint.classList.toggle('is-stale', !ready && askFolderCopiedPrompt !== null);
    }
    return ready;
  }

  function refreshAskFolderPreview() {
    const preview = document.getElementById('largePromptText');
    const status = document.getElementById('ask-folder-status');
    const text = askFolderPromptText();
    if (preview) preview.value = text;
    if (status) {
        const tooLong = text.length > 4000;
        status.hidden = !tooLong;
        status.textContent = tooLong
            ? 'This prompt is too long to open directly. Copy it, then paste it into the chat.'
            : '';
    }
    syncAskFolderSuggestions();
    syncAskFolderHandoff();
    return text;
  }

  function syncAskFolderSuggestions() {
    const input = document.getElementById('ask-folder-question');
    const value = input ? input.value.trim() : '';
    document.querySelectorAll('#ask-folder-suggestions button').forEach((button) => {
        const match = button.dataset.question === value;
        button.classList.toggle('is-current', match);
        button.setAttribute('aria-pressed', match ? 'true' : 'false');
    });
  }

  function markAskFolderCopied(button) {
    if (!button) return;
    button.textContent = 'Copied';
    setTimeout(() => {
        button.textContent = 'Copy prompt';
    }, 1600);
  }

  function copyAskFolderPrompt() {
    const text = refreshAskFolderPreview();
    const button = document.getElementById('copyLargePromptButton');
    const preview = document.getElementById('largePromptText');
    const done = () => {
        askFolderCopiedPrompt = text;
        syncAskFolderHandoff();
        markAskFolderCopied(button);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => {
            if (preview) {
                preview.select();
                document.execCommand('copy');
            }
            done();
        });
        return;
    }
    if (preview) {
        preview.select();
        document.execCommand('copy');
    }
    done();
  }

  function openAskFolderChat(pasteUrl, queryUrl) {
    const text = refreshAskFolderPreview();
    const input = document.getElementById('ask-folder-question');
    const status = document.getElementById('ask-folder-status');
    const copyButton = document.getElementById('copyLargePromptButton');
    if (!syncAskFolderHandoff()) {
        if (copyButton) copyButton.focus();
        return;
    }
    if (!sanitizedAskQuestion()) {
        if (status) {
            status.hidden = false;
            status.textContent = 'Add a question first.';
        }
        if (input) input.focus();
        return;
    }
    const url = queryUrl + encodeURIComponent(text);
    if (text.length > 4000 || url.length > 7500) {
        copyAskFolderPrompt();
        window.open(pasteUrl, '_blank', 'noopener,noreferrer');
        return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function initAskFolderBuilder() {
    const input = document.getElementById('ask-folder-question');
    if (!input || input.dataset.bound === '1') return;
    input.dataset.bound = '1';
    input.addEventListener('input', refreshAskFolderPreview);
    const suggestions = document.getElementById('ask-folder-suggestions');
    if (suggestions) {
        suggestions.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-question]');
            if (!button) return;
            input.value = button.dataset.question;
            refreshAskFolderPreview();
        });
    }
    const copyButton = document.getElementById('copyLargePromptButton');
    const chatgptButton = document.getElementById('openChatGPTButton');
    const claudeButton = document.getElementById('openClaudeButton');
    if (copyButton) copyButton.addEventListener('click', copyAskFolderPrompt);
    if (chatgptButton) chatgptButton.addEventListener('click', () => openAskFolderChat(
        'https://chatgpt.com/?q=' + encodeURIComponent('I will paste the prompt.'),
        'https://chatgpt.com/?q='
    ));
    if (claudeButton) claudeButton.addEventListener('click', () => openAskFolderChat(
        'https://claude.ai/new?q=' + encodeURIComponent('I will paste the prompt.'),
        'https://claude.ai/new?q='
    ));
  }

  function askAboutFolder(el) {
    const folderLi = folderRow(el);
    if (!folderLi) return false;

    initAskFolderBuilder();
    askFolderContext = {
        basePath: window.location.origin + window.location.pathname,
        hierarchyText: htmlToIndentedList(folderLi.outerHTML, "./")
    };
    const nameEl = document.getElementById('ask-folder-name');
    const input = document.getElementById('ask-folder-question');
    if (nameEl) nameEl.textContent = el.textContent.trim() || 'this folder';
    if (input) input.value = 'What can I learn here?';
    askFolderCopiedPrompt = null;
    refreshAskFolderPreview();
    const folderOptions = document.getElementById('folder-options-wrapper');
    if (folderOptions) folderOptions.classList.remove('expanded');
    document.getElementById('largePromptModal').modal('show');
    if (input) {
        input.focus();
        input.select();
    }
    return enums.OPEN_FOLDER;
  }

  window.shareFolderLink = shareFolderLink;
  window.askAboutFolder = askAboutFolder;

  function sendToOtherWorkhouses(el) {
    if (window.modeTrackLearning) {
        if (typeof window.exitTrackLearningMode === 'function') window.exitTrackLearningMode();
        const folderLi = el.closest ? el.closest('li.accordion.meta[data-path]') : null;
        if (!folderLi || !window.TrackLearning) return false;
        const path = folderLi.getAttribute('data-path');
        if (!path) return false;
        Promise.resolve(window.TrackLearning.toggleFolder(path)).then((result) => {
            if (result && result.tracked) {
                const ul = folderLi.querySelector(':scope > ul');
                if (ul) ul.style.display = 'block';
            }
        });
        return true;
    }
    if (window.modeShareFolder) {
        window.modeShareFolder = false;
        const shareFolderBtn = document.getElementById('share-folder-btn');
        if (shareFolderBtn) {
            shareFolderBtn.classList.remove("active");
            shareFolderBtn.querySelector('.share-folder-text').innerHTML = 'Share folder';
        }
        return shareFolderLink(el);
    }
    if(window.modeAskAI) {
        window.modeAskAI = false;
        document.getElementById('ai-assist-btn').click();
        return askAboutFolder(el);
    } // modeAskAI

    

  } // sendToOtherWorkhouses


    // AI Assistant and Share Folder functionality
    function initFolderOptionsAndAI() {
        const folderOptionsWrapper = document.getElementById('folder-options-wrapper');
        const folderOptionsToggle = document.getElementById('folder-options-toggle');
        const aiBtn = document.getElementById('ai-assist-btn');
        const shareFolderBtn = document.getElementById('share-folder-btn');
        const trackLearningBtn = document.getElementById('track-learning-btn');
        let aiActive = false;
        let shareFolderActive = false;
        let trackLearningActive = false;

        if (folderOptionsToggle && folderOptionsWrapper) {
            folderOptionsToggle.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                folderOptionsWrapper.classList.toggle('expanded');
            });
            document.addEventListener('click', function(e) {
                if (!folderOptionsWrapper.contains(e.target)) {
                    folderOptionsWrapper.classList.remove('expanded');
                }
            });
        }


        function deactivateShareFolder() {
            if (shareFolderActive && shareFolderBtn) {
                window.modeShareFolder = false;
                shareFolderBtn.classList.remove("active");
                shareFolderBtn.querySelector('.share-folder-text').innerHTML = 'Share folder';
                shareFolderActive = false;
            }
        }
        function deactivateAI() {
            if (aiActive && aiBtn) {
                window.modeAskAI = false;
                aiBtn.classList.remove("active");
                aiBtn.querySelector('.ai-text').innerHTML = 'Ask folder';
                aiActive = false;
            }
        }
        function deactivateTrackLearning() {
            if (trackLearningActive && trackLearningBtn) {
                window.modeTrackLearning = false;
                trackLearningBtn.classList.remove("active");
                trackLearningBtn.querySelector('.track-learning-text').innerHTML = 'Track learning';
                trackLearningActive = false;
            }
        }
        window.exitTrackLearningMode = deactivateTrackLearning;
        window.exitAskFolderMode = deactivateAI;
        window.exitShareFolderMode = deactivateShareFolder;

        if (aiBtn) aiBtn.addEventListener('click', function() {
            if (!aiActive) {
                deactivateShareFolder();
                deactivateTrackLearning();
                window.modeAskAI = true;
                aiBtn.classList.add("active");
                aiBtn.querySelector('.ai-text').innerHTML = 'AI Active<br><small>Click a folder. Ask it!</small>';
                aiActive = true;
            } else {
                deactivateAI();
            }
        });

        if (shareFolderBtn) {
            shareFolderBtn.addEventListener('click', function() {
                if (!shareFolderActive) {
                    deactivateAI();
                    deactivateTrackLearning();
                    window.modeShareFolder = true;
                    shareFolderBtn.classList.add("active");
                    shareFolderBtn.querySelector('.share-folder-text').innerHTML = 'Active<br><small>Click a folder</small>';
                    shareFolderActive = true;
                } else {
                    deactivateShareFolder();
                }
            });
        }

        if (trackLearningBtn) {
            trackLearningBtn.addEventListener('click', function() {
                if (!trackLearningActive) {
                    deactivateAI();
                    deactivateShareFolder();
                    window.modeTrackLearning = true;
                    trackLearningBtn.classList.add("active");
                    trackLearningBtn.querySelector('.track-learning-text').innerHTML = 'Active<br><small>Click a folder</small>';
                    trackLearningActive = true;
                } else {
                    deactivateTrackLearning();
                }
            });
        }
    }

    if (window.__topicsReady) {
        initFolderOptionsAndAI();
    } else {
        document.addEventListener('topics-ready', initFolderOptionsAndAI, { once: true });
    }

// #endregion
