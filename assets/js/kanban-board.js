/**
 * Trello-like board for notes named kanban.md or *.kanban.md.
 * Card positions persist in this browser's localStorage.
 */
(function (window, document) {
    const STORAGE_PREFIX = "bizbrain.kanban.";
    const NOTICE_DISMISS_KEY = "bizbrain.kanban.storage-notice-dismissed-until";
    const NOTICE_DISMISS_MS = 7 * 24 * 60 * 60 * 1000;
    const TODO_NAME_RE = /^(to[\s-]?do|todo)$/i;
    const COLUMN_NAME_RE = /^(backlog|to[\s-]?do|todo|in[\s-]?progress|doing|review|complete|completed|done|blocked|archive|archived|notes|queue\b.*)$/i;

    function isKanbanNoteFilename(filename) {
        const name = String(filename || "").trim();
        return /^kanban\.md$/i.test(name) || /\.kanban\.md$/i.test(name);
    }

    function kanbanNotePathTp(noteId) {
        const id = String(noteId == null ? "" : noteId);
        const folders = window.folders || [];
        for (let i = 0; i < folders.length; i++) {
            if (String(folders[i].id) === id && folders[i].path_tp) {
                return folders[i].path_tp;
            }
        }

        const row = document.querySelector('.name.is-file[data-id="' + id.replace(/"/g, "") + '"]');
        if (!row) return "";
        const folderLi = row.parentElement && row.parentElement.closest("li[data-path]");
        const folder = folderLi ? (folderLi.getAttribute("data-path") || "") : "";
        const label = typeof noteRowLabel === "function" ? noteRowLabel(row) : (row.textContent || "").trim();
        const file = /\.md$/i.test(label) ? label : label + ".md";
        return folder ? folder + "/" + file : file;
    }

    function kanbanFolderKeyFromPath(pathTp) {
        const parts = String(pathTp || "").split("/").filter(Boolean);
        if (!parts.length) return "kanban";
        const folders = /\.md$/i.test(parts[parts.length - 1]) ? parts.slice(0, -1) : parts.slice();
        if (folders.length >= 2) {
            return folders[folders.length - 2] + " / " + folders[folders.length - 1];
        }
        if (folders.length === 1) return folders[0];
        return parts[parts.length - 1].replace(/\.md$/i, "") || "kanban";
    }

    function storageKeyForBoard(pathTp) {
        return STORAGE_PREFIX + kanbanFolderKeyFromPath(pathTp);
    }

    function readBoardState(pathTp) {
        try {
            const raw = window.localStorage.getItem(storageKeyForBoard(pathTp));
            if (!raw) return { cards: {} };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object") return { cards: {} };
            return { cards: parsed.cards && typeof parsed.cards === "object" ? parsed.cards : {} };
        } catch (e) {
            return { cards: {} };
        }
    }

    function isStorageNoticeDismissed() {
        try {
            const until = Number(window.localStorage.getItem(NOTICE_DISMISS_KEY) || 0);
            return Number.isFinite(until) && until > Date.now();
        } catch (e) {
            return false;
        }
    }

    function dismissStorageNoticeForWeek() {
        try {
            window.localStorage.setItem(NOTICE_DISMISS_KEY, String(Date.now() + NOTICE_DISMISS_MS));
            return true;
        } catch (e) {
            return false;
        }
    }

    function bindStorageNoticeDismiss(boardRoot) {
        const button = boardRoot && boardRoot.querySelector(".kanban-storage-dismiss");
        if (!button) return;
        button.addEventListener("click", function () {
            dismissStorageNoticeForWeek();
            const note = boardRoot.querySelector(".kanban-storage-note");
            if (note) note.remove();
        });
    }

    function writeBoardState(pathTp, state) {
        try {
            window.localStorage.setItem(storageKeyForBoard(pathTp), JSON.stringify({
                cards: state.cards || {},
                savedAt: Date.now()
            }));
            return true;
        } catch (e) {
            return false;
        }
    }

    function stripKanbanChrome(markdown) {
        return String(markdown || "")
            .replace(/%%\s*kanban:settings[\s\S]*?%%/gi, "")
            .replace(/^\uFEFF/, "")
            .trim();
    }

    function headingMatch(line) {
        const match = String(line || "").match(/^(#{1,6})\s+(.*?)\s*$/);
        if (!match) return null;
        return { level: match[1].length, text: match[2].replace(/\s+#+\s*$/, "").trim() };
    }

    function listMatch(line) {
        const match = String(line || "").match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        if (!match) return null;
        return {
            indent: match[1].replace(/\t/g, "    ").length,
            text: match[3]
        };
    }

    function checkboxParts(text) {
        const match = String(text || "").match(/^\[([ xX])\]\s*(.*)$/);
        if (!match) return null;
        return { checked: match[1].toLowerCase() === "x", text: match[2] };
    }

    function isTodoColumnName(name) {
        return TODO_NAME_RE.test(String(name || "").trim());
    }

    function looksLikeColumnName(name) {
        return COLUMN_NAME_RE.test(String(name || "").trim());
    }

    function slugCardId(text, used) {
        const base = String(text || "")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase()
            .slice(0, 180) || "card";
        let id = base;
        let n = 2;
        while (used[id]) {
            id = base + " #" + n;
            n += 1;
        }
        used[id] = true;
        return id;
    }

    function sectionHasListItems(lines) {
        return lines.some(function (line) {
            return !!listMatch(line);
        });
    }

    function collectCards(lines, usedIds) {
        const cards = [];
        let current = null;

        function flush() {
            if (!current) return;
            const body = current.lines.join("\n").trim();
            const first = current.lines[0] || "";
            const check = checkboxParts(first);
            const titleSource = check ? check.text : first;
            if (!String(titleSource || "").trim() && !body.replace(/^\[[ xX]\]\s*/, "").trim()) {
                current = null;
                return;
            }
            const markdown = current.lines.join("\n").replace(/^\[[ xX]\]\s*/, "");
            cards.push({
                id: slugCardId(markdown, usedIds),
                checked: !!(check && check.checked),
                markdown: markdown.trim()
            });
            current = null;
        }

        lines.forEach(function (line) {
            const item = listMatch(line);
            if (item && item.indent === 0) {
                flush();
                current = { lines: [item.text] };
                return;
            }
            if (current) {
                current.lines.push(line.replace(/^\t+/, "").replace(/^ {1,4}/, ""));
            }
        });
        flush();
        return cards;
    }

    function parseKanbanMarkdown(markdown) {
        const source = stripKanbanChrome(markdown);
        const lines = source.split("\n");
        const sections = [];
        let current = { heading: null, level: 0, lines: [] };

        lines.forEach(function (line) {
            const heading = headingMatch(line);
            if (heading) {
                sections.push(current);
                current = { heading: heading.text, level: heading.level, lines: [] };
                return;
            }
            current.lines.push(line);
        });
        sections.push(current);

        const kanbanColumnsIndex = sections.findIndex(function (section) {
            return section.level === 2 && /^kanban columns$/i.test(section.heading || "");
        });

        const intro = [];
        const columns = [];
        const usedIds = {};
        let boardTitle = "";

        sections.forEach(function (section, index) {
            if (!section.heading) {
                const text = section.lines.join("\n").trim();
                if (text) intro.push(text);
                return;
            }

            if (section.level === 1 && !boardTitle) {
                boardTitle = section.heading;
                const text = section.lines.join("\n").trim();
                if (text) intro.push(text);
                return;
            }

            if (section.level === 2 && /^kanban columns$/i.test(section.heading || "")) {
                return;
            }

            const afterKanbanColumns = kanbanColumnsIndex !== -1 && index > kanbanColumnsIndex;
            const isColumnHeading = kanbanColumnsIndex !== -1
                ? afterKanbanColumns && section.level >= 3
                : section.level === 2;

            if (!isColumnHeading) {
                const block = (section.level ? "#".repeat(section.level) + " " + section.heading + "\n" : "") + section.lines.join("\n");
                if (block.trim()) intro.push(block.trim());
                return;
            }

            const cards = collectCards(section.lines, usedIds);
            const firstListIndex = section.lines.findIndex(function (line) {
                const item = listMatch(line);
                return item && item.indent === 0;
            });
            const prefaceLines = firstListIndex === -1 ? section.lines : section.lines.slice(0, firstListIndex);
            const leftover = prefaceLines.filter(function (line) {
                return line.trim();
            }).join("\n").trim();
            const emptyColumn = !cards.length && !leftover;
            const isLeadingTitle = columns.length === 0 && emptyColumn && !looksLikeColumnName(section.heading);
            const treatAsColumn = !isLeadingTitle && (cards.length > 0 || looksLikeColumnName(section.heading) || emptyColumn);

            if (isLeadingTitle) {
                if (!boardTitle) boardTitle = section.heading;
                return;
            }

            if (!treatAsColumn) {
                const block = "#".repeat(section.level) + " " + section.heading + (leftover ? "\n" + leftover : "");
                intro.push(block.trim());
                return;
            }

            columns.push({
                name: section.heading,
                cards: cards,
                note: leftover
            });
        });

        return {
            title: boardTitle,
            intro: intro.join("\n\n").trim(),
            columns: columns
        };
    }

    function findTodoColumn(columns) {
        return columns.find(function (column) {
            return isTodoColumnName(column.name);
        }) || null;
    }

    function ensureTodoColumn(columns) {
        if (findTodoColumn(columns)) return columns;
        columns.push({ name: "To Do", cards: [], note: "" });
        return columns;
    }

    function applySavedPositions(parsed, saved) {
        const columns = parsed.columns.map(function (column) {
            return { name: column.name, cards: [], note: column.note || "" };
        });
        ensureTodoColumn(columns);

        const columnByName = {};
        columns.forEach(function (column) {
            columnByName[column.name] = column;
        });

        const todo = findTodoColumn(columns);
        const placed = [];

        parsed.columns.forEach(function (column) {
            column.cards.forEach(function (card, index) {
                const savedCard = saved.cards[card.id];
                let targetName = column.name;
                if (savedCard && savedCard.column && columnByName[savedCard.column]) {
                    targetName = savedCard.column;
                } else if (!columnByName[targetName]) {
                    targetName = todo.name;
                }
                placed.push({
                    card: card,
                    column: targetName,
                    order: savedCard && Number.isFinite(savedCard.order) ? savedCard.order : index,
                    originalIndex: index
                });
            });
        });

        placed.sort(function (a, b) {
            if (a.column !== b.column) return a.column < b.column ? -1 : 1;
            if (a.order !== b.order) return a.order - b.order;
            return a.originalIndex - b.originalIndex;
        });

        placed.forEach(function (entry) {
            columnByName[entry.column].cards.push(entry.card);
        });

        return columns;
    }

    function escapeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function renderMarkdownFragment(markdown, title) {
        const source = String(markdown || "").trim();
        if (!source) return "";

        let processed = source;
        let customPreviewData = { markdown: processed, previews: [] };
        if (typeof extractCustomWikiPreviews === "function") {
            customPreviewData = extractCustomWikiPreviews(processed);
            processed = customPreviewData.markdown;
        }
        processed = processed.replace(/==([^=]+)==/g, "<mark>$1</mark>");
        processed = processed.replace(/~~([^~]+)~~/g, "<del>$1</del>");

        let wikiLinkData = { markdown: processed, links: [] };
        if (typeof extractObsidianWikiLinks === "function") {
            wikiLinkData = extractObsidianWikiLinks(processed);
            processed = wikiLinkData.markdown;
        }

        let html = processed;
        if (window.markdownit) {
            const md = window.markdownit({
                html: true,
                linkify: { encode: true },
                breaks: true,
                typographer: false
            });
            html = md.render(processed);
        } else {
            html = "<p>" + escapeHtml(processed) + "</p>";
        }

        if (typeof replaceWikiLinksWithPreviews === "function") {
            html = replaceWikiLinksWithPreviews(html, customPreviewData.previews, wikiLinkData.links);
        }
        return html;
    }

    function snapshotBoard(boardEl) {
        const cards = {};
        boardEl.querySelectorAll(".kanban-column").forEach(function (columnEl) {
            const column = columnEl.getAttribute("data-column") || "";
            columnEl.querySelectorAll(".kanban-card").forEach(function (cardEl, index) {
                const id = cardEl.getAttribute("data-card-id");
                if (!id) return;
                cards[id] = { column: column, order: index };
            });
        });
        return { cards: cards };
    }

    function setSaveStatus(boardRoot, ok) {
        const status = boardRoot.querySelector(".kanban-save-status");
        if (!status) return;
        status.textContent = ok ? "Saved in this browser" : "Could not save in this browser";
    }

    function persistBoard(boardRoot, pathTp) {
        const boardEl = boardRoot.querySelector(".kanban-board");
        if (!boardEl) return;
        const ok = writeBoardState(pathTp, snapshotBoard(boardEl));
        setSaveStatus(boardRoot, ok);
    }

    function isMobileKanbanLayout() {
        return window.matchMedia("(max-width: 768px)").matches;
    }

    function isTouchKanban() {
        return window.matchMedia("(pointer: coarse)").matches;
    }

    function updateColumnCounts(boardEl) {
        if (!boardEl) return;
        const boardRoot = boardEl.closest(".kanban-note") || boardEl.parentElement;
        boardEl.querySelectorAll(".kanban-column").forEach(function (columnEl) {
            const count = columnEl.querySelectorAll(".kanban-card").length;
            const badge = columnEl.querySelector(".kanban-column-count");
            if (badge) badge.textContent = String(count);
            const empty = columnEl.querySelector(".kanban-empty");
            if (empty) {
                empty.hidden = count > 0;
                empty.textContent = (isMobileKanbanLayout() || isTouchKanban()) ? "No cards in this list" : "Drop cards here";
            }
            const columnName = columnEl.getAttribute("data-column") || "";
            if (boardRoot) {
                const tabCount = boardRoot.querySelector('.kanban-list-tab[data-column="' + attrSelectorValue(columnName) + '"] .kanban-list-tab-count');
                if (tabCount) tabCount.textContent = String(count);
            }
            columnEl.querySelectorAll(".kanban-card-move").forEach(function (selectEl) {
                if (selectEl.value !== columnName) selectEl.value = columnName;
            });
            syncCardReorderButtons(columnEl);
        });
    }

    function setCardMoveMode(actionsEl, mode) {
        if (!actionsEl || !mode) return;
        actionsEl.querySelectorAll("[data-move-mode]").forEach(function (button) {
            const selected = button.getAttribute("data-move-mode") === mode;
            button.setAttribute("aria-pressed", selected ? "true" : "false");
        });
        actionsEl.querySelectorAll("[data-move-panel]").forEach(function (panel) {
            panel.hidden = panel.getAttribute("data-move-panel") !== mode;
        });
    }

    function syncCardReorderButtons(columnEl) {
        if (!columnEl) return;
        const cards = Array.from(columnEl.querySelectorAll(".kanban-card"));
        cards.forEach(function (cardEl, index) {
            const atTop = index === 0;
            const atBottom = index === cards.length - 1;
            cardEl.querySelectorAll("[data-reorder]").forEach(function (button) {
                const action = button.getAttribute("data-reorder");
                button.disabled = (action === "top" || action === "up") ? atTop : atBottom;
            });
        });
    }

    function reorderCard(boardRoot, pathTp, cardEl, action) {
        const boardEl = boardRoot.querySelector(".kanban-board");
        const list = cardEl && cardEl.parentElement;
        if (!boardEl || !cardEl || !list || !list.classList.contains("kanban-card-list")) return;

        if (action === "top") {
            list.insertBefore(cardEl, list.firstElementChild);
        } else if (action === "up") {
            if (cardEl.previousElementSibling) list.insertBefore(cardEl, cardEl.previousElementSibling);
        } else if (action === "down") {
            if (cardEl.nextElementSibling) list.insertBefore(cardEl.nextElementSibling, cardEl);
        } else if (action === "bottom") {
            list.appendChild(cardEl);
        } else {
            return;
        }

        updateColumnCounts(boardEl);
        persistBoard(boardRoot, pathTp);
        cardEl.scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    function attrSelectorValue(value) {
        return String(value || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    }

    function syncCardDraggable(boardEl) {
        if (!boardEl) return;
        const allowDrag = !isMobileKanbanLayout() && !isTouchKanban();
        boardEl.querySelectorAll(".kanban-card").forEach(function (cardEl) {
            cardEl.setAttribute("draggable", allowDrag ? "true" : "false");
        });
    }

    function setActiveListTab(boardRoot, columnName) {
        if (!boardRoot) return;
        boardRoot.querySelectorAll(".kanban-list-tab").forEach(function (tab) {
            const selected = tab.getAttribute("data-column") === columnName;
            tab.setAttribute("aria-selected", selected ? "true" : "false");
            tab.tabIndex = selected ? 0 : -1;
        });
    }

    function columnClosestToBoardStart(boardEl) {
        const columns = Array.from(boardEl.querySelectorAll(".kanban-column"));
        if (!columns.length) return null;
        const boardLeft = boardEl.getBoundingClientRect().left;
        let closest = columns[0];
        let closestDistance = Infinity;
        columns.forEach(function (columnEl) {
            const distance = Math.abs(columnEl.getBoundingClientRect().left - boardLeft);
            if (distance < closestDistance) {
                closest = columnEl;
                closestDistance = distance;
            }
        });
        return closest;
    }

    function scrollBoardToColumn(boardEl, columnEl) {
        if (!boardEl || !columnEl) return;
        columnEl.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
    }

    function bindMobileListNav(boardRoot) {
        const boardEl = boardRoot.querySelector(".kanban-board");
        const tabs = boardRoot.querySelector(".kanban-list-tabs");
        if (!boardEl || !tabs) return;

        tabs.addEventListener("click", function (event) {
            const tab = event.target.closest(".kanban-list-tab");
            if (!tab) return;
            const columnName = tab.getAttribute("data-column") || "";
            const columnEl = boardEl.querySelector('.kanban-column[data-column="' + attrSelectorValue(columnName) + '"]');
            setActiveListTab(boardRoot, columnName);
            scrollBoardToColumn(boardEl, columnEl);
        });

        let scrollTick = 0;
        boardEl.addEventListener("scroll", function () {
            if (!isMobileKanbanLayout()) return;
            if (scrollTick) return;
            scrollTick = window.requestAnimationFrame(function () {
                scrollTick = 0;
                const columnEl = columnClosestToBoardStart(boardEl);
                if (columnEl) setActiveListTab(boardRoot, columnEl.getAttribute("data-column") || "");
            });
        }, { passive: true });
    }

    function moveCardToColumn(boardRoot, pathTp, cardEl, columnName) {
        const boardEl = boardRoot.querySelector(".kanban-board");
        if (!boardEl || !cardEl) return;
        const columnEl = boardEl.querySelector('.kanban-column[data-column="' + attrSelectorValue(columnName) + '"]');
        const list = columnEl && columnEl.querySelector(".kanban-card-list");
        if (!list) return;
        list.appendChild(cardEl);
        updateColumnCounts(boardEl);
        persistBoard(boardRoot, pathTp);
    }

    function bindBoardInteractions(boardRoot, pathTp) {
        const boardEl = boardRoot.querySelector(".kanban-board");
        if (!boardEl) return;

        let dragCard = null;

        syncCardDraggable(boardEl);

        boardEl.querySelectorAll(".kanban-card").forEach(function (cardEl) {
            cardEl.addEventListener("dragstart", function (event) {
                if (event.target.closest("a, button, select, summary, details")) {
                    event.preventDefault();
                    return;
                }
                dragCard = cardEl;
                cardEl.classList.add("is-dragging");
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", cardEl.getAttribute("data-card-id") || "");
            });

            cardEl.addEventListener("dragend", function () {
                cardEl.classList.remove("is-dragging");
                boardEl.querySelectorAll(".kanban-column.is-drop-target").forEach(function (columnEl) {
                    columnEl.classList.remove("is-drop-target");
                });
                dragCard = null;
            });
        });

        boardEl.querySelectorAll(".kanban-column").forEach(function (columnEl) {
            columnEl.addEventListener("dragover", function (event) {
                if (!dragCard) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                columnEl.classList.add("is-drop-target");

                const list = columnEl.querySelector(".kanban-card-list");
                const after = cardAfterPointer(list, event.clientY);
                if (!after) list.appendChild(dragCard);
                else list.insertBefore(dragCard, after);
            });

            columnEl.addEventListener("dragleave", function (event) {
                if (!columnEl.contains(event.relatedTarget)) {
                    columnEl.classList.remove("is-drop-target");
                }
            });

            columnEl.addEventListener("drop", function (event) {
                event.preventDefault();
                columnEl.classList.remove("is-drop-target");
                updateColumnCounts(boardEl);
                persistBoard(boardRoot, pathTp);
            });
        });

        boardEl.querySelectorAll(".kanban-card-move").forEach(function (selectEl) {
            selectEl.addEventListener("pointerdown", function (event) {
                event.stopPropagation();
            });
            selectEl.addEventListener("mousedown", function (event) {
                event.stopPropagation();
            });
            selectEl.addEventListener("click", function (event) {
                event.stopPropagation();
            });
            selectEl.addEventListener("change", function () {
                const cardEl = selectEl.closest(".kanban-card");
                const actions = selectEl.closest(".kanban-card-actions");
                moveCardToColumn(boardRoot, pathTp, cardEl, selectEl.value);
                if (actions) actions.open = false;
            });
        });

        boardEl.addEventListener("click", function (event) {
            const modeBtn = event.target.closest("[data-move-mode]");
            if (modeBtn && boardEl.contains(modeBtn)) {
                event.preventDefault();
                event.stopPropagation();
                setCardMoveMode(modeBtn.closest(".kanban-card-actions"), modeBtn.getAttribute("data-move-mode"));
                return;
            }
            const button = event.target.closest("[data-reorder]");
            if (!button || !boardEl.contains(button) || button.disabled) return;
            event.preventDefault();
            event.stopPropagation();
            const cardEl = button.closest(".kanban-card");
            reorderCard(boardRoot, pathTp, cardEl, button.getAttribute("data-reorder"));
        });

        const layoutQuery = window.matchMedia("(max-width: 768px), (pointer: coarse)");
        const onLayoutChange = function () {
            syncCardDraggable(boardEl);
            updateColumnCounts(boardEl);
        };
        if (typeof layoutQuery.addEventListener === "function") {
            layoutQuery.addEventListener("change", onLayoutChange);
        } else if (typeof layoutQuery.addListener === "function") {
            layoutQuery.addListener(onLayoutChange);
        }
    }

    function cardAfterPointer(list, y) {
        const cards = Array.from(list.querySelectorAll(".kanban-card:not(.is-dragging)"));
        let closest = { offset: Number.NEGATIVE_INFINITY, element: null };
        cards.forEach(function (card) {
            const box = card.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                closest = { offset: offset, element: card };
            }
        });
        return closest.element;
    }

    function finishNoteChrome(title, summaryInnerEl) {
        document.getElementById("summary-title").textContent = title;
        document.getElementById("summary-collapser").classList.remove("hidden");
        document.getElementById("summary-collapser").classList.add("stated");
        document.getElementById("summary-sharer").classList.remove("hidden");
        document.getElementById("summary-outer").classList.remove("hidden");
        summaryInnerEl.classList.remove("hidden");

        const tocEl = document.querySelector("#toc");
        if (tocEl && typeof setTableOfContents === "function") {
            tocEl.classList.remove("toc-numbered");
            setTableOfContents(tocEl, summaryInnerEl);
        }

        if (window.linkPopoverPreview) window.linkPopoverPreview.rescan();

        summaryInnerEl.querySelectorAll("a").forEach(function (a) {
            if ((window.openURL && a.href.includes(window.openURL)) || a.href.includes("localhost") || (a.innerText || "").includes("🔗")) {
                return;
            }
            if (a.protocol === "http:" || a.protocol === "https:") {
                a.setAttribute("target", "_blank");
            }
        });

        const explore = document.getElementById("explore-curriculum");
        if (explore) explore.scrollIntoView({ behavior: "smooth" });

        const summaryCollapser = document.getElementById("summary-collapser");
        if (summaryCollapser && !summaryCollapser.className.includes("stated")) {
            summaryCollapser.click();
        }

        if (typeof loadAnyPersistentNoteConfigs === "function") {
            loadAnyPersistentNoteConfigs();
        }
        document.dispatchEvent(new Event("noteOpened"));
    }

    function renderKanbanBoard(options) {
        const filename = options.filename || "";
        if (!isKanbanNoteFilename(filename)) return false;

        const parsed = parseKanbanMarkdown(options.markdown || "");
        if (!parsed.columns.length) return false;

        const pathTp = kanbanNotePathTp(options.noteId);
        const folderKey = kanbanFolderKeyFromPath(pathTp);
        const saved = readBoardState(pathTp);
        const columns = applySavedPositions(parsed, saved);
        const summaryInnerEl = options.summaryInnerEl;
        const title = options.title || "kanban";

        const keyNote = folderKey.indexOf(" / ") !== -1
            ? "the two folder names above this file"
            : "the folder this file sits in";

        let html = '<div class="kanban-note">';
        if (!isStorageNoticeDismissed()) {
            html += '<div class="kanban-storage-note">';
            html += "<p>Card moves on this board are saved in this browser's localStorage. The save key is " +
                escapeHtml(keyNote) + ": <strong>" + escapeHtml(folderKey) + "</strong>.</p>";
            html += '<button type="button" class="kanban-storage-dismiss">Dismiss for 1 week</button>';
            html += "</div>";
        }
        html += '<p class="kanban-save-status" aria-live="polite"></p>';

        if (parsed.title) {
            html += '<h1 class="kanban-board-title">' + escapeHtml(parsed.title) + "</h1>";
        }
        if (parsed.intro) {
            html += '<div class="kanban-intro">' + renderMarkdownFragment(parsed.intro, title) + "</div>";
        }

        html += '<div class="kanban-list-tabs" role="tablist" aria-label="Kanban lists">';
        columns.forEach(function (column, index) {
            html += '<button type="button" class="kanban-list-tab" role="tab" data-column="' +
                escapeHtml(column.name) + '" aria-selected="' + (index === 0 ? "true" : "false") +
                '" tabindex="' + (index === 0 ? "0" : "-1") + '">';
            html += "<span>" + escapeHtml(column.name) + "</span>";
            html += '<span class="kanban-list-tab-count">' + column.cards.length + "</span>";
            html += "</button>";
        });
        html += "</div>";

        html += '<div class="kanban-board" role="list">';
        columns.forEach(function (column) {
            html += '<section class="kanban-column" data-column="' + escapeHtml(column.name) + '" role="listitem">';
            html += '<header class="kanban-column-header"><h2>' + escapeHtml(column.name) + '</h2>';
            html += '<span class="kanban-column-count">' + column.cards.length + "</span></header>";
            if (column.note) {
                html += '<div class="kanban-column-note">' + renderMarkdownFragment(column.note, title) + "</div>";
            }
            html += '<div class="kanban-card-list">';
            column.cards.forEach(function (card) {
                html += '<article class="kanban-card' + (card.checked ? " is-done" : "") + '" data-card-id="' +
                    escapeHtml(card.id) + '" tabindex="0">';
                html += '<div class="kanban-card-body">' + renderMarkdownFragment(card.markdown, title) + "</div>";
                html += '<details class="kanban-card-actions">';
                html += "<summary>Move</summary>";
                html += '<div class="kanban-card-move-modes" role="group" aria-label="Move options">';
                html += '<button type="button" class="kanban-card-move-mode" data-move-mode="list" aria-pressed="true">List</button>';
                html += '<button type="button" class="kanban-card-move-mode" data-move-mode="adjacent" aria-pressed="false">Adjacent</button>';
                html += '<button type="button" class="kanban-card-move-mode" data-move-mode="tails" aria-pressed="false">Tails</button>';
                html += "</div>";
                html += '<div class="kanban-card-move-panel" data-move-panel="list">';
                html += '<select class="kanban-card-move" aria-label="Move card to list">';
                columns.forEach(function (target) {
                    html += '<option value="' + escapeHtml(target.name) + '"' +
                        (target.name === column.name ? " selected" : "") + ">" +
                        escapeHtml(target.name) + "</option>";
                });
                html += "</select></div>";
                html += '<div class="kanban-card-move-panel" data-move-panel="adjacent" hidden>';
                html += '<div class="kanban-card-reorder">';
                html += '<button type="button" class="kanban-card-reorder-btn" data-reorder="up"><i class="fas fa-arrow-up" aria-hidden="true"></i> Move up</button>';
                html += '<button type="button" class="kanban-card-reorder-btn" data-reorder="down"><i class="fas fa-arrow-down" aria-hidden="true"></i> Move down</button>';
                html += "</div></div>";
                html += '<div class="kanban-card-move-panel" data-move-panel="tails" hidden>';
                html += '<div class="kanban-card-reorder">';
                html += '<button type="button" class="kanban-card-reorder-btn" data-reorder="top"><i class="fas fa-angle-double-up" aria-hidden="true"></i> To top</button>';
                html += '<button type="button" class="kanban-card-reorder-btn" data-reorder="bottom"><i class="fas fa-angle-double-down" aria-hidden="true"></i> To bottom</button>';
                html += "</div></div>";
                html += "</details>";
                html += "</article>";
            });
            html += "</div>";
            html += '<p class="kanban-empty"' + (column.cards.length ? " hidden" : "") + ">Drop cards here</p>";
            html += "</section>";
        });
        html += "</div></div>";

        summaryInnerEl.classList.add("kanban-note-open");
        summaryInnerEl.innerHTML = html;

        const boardRoot = summaryInnerEl.querySelector(".kanban-note");
        bindStorageNoticeDismiss(boardRoot);
        bindBoardInteractions(boardRoot, pathTp);
        bindMobileListNav(boardRoot);
        updateColumnCounts(boardRoot.querySelector(".kanban-board"));
        finishNoteChrome(title, summaryInnerEl);
        return true;
    }

    function kanbanFileLabel(fileEl) {
        const clone = fileEl.cloneNode(true);
        clone.querySelectorAll(".custom-icon, .quiz-pill, .csv-pill, .kanban-folder-jump, .quiz-folder-jump").forEach(function (node) {
            node.remove();
        });
        return clone.textContent.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    }

    function isKanbanFileElement(fileEl) {
        const label = kanbanFileLabel(fileEl).toLowerCase();
        return label === "kanban" || label.endsWith(".kanban");
    }

    function kanbanFilesIn(root) {
        return Array.from(root.querySelectorAll(".name.is-file")).filter(isKanbanFileElement);
    }

    function folderChildList(folderLi) {
        return folderLi ? folderLi.querySelector(":scope > ul") : null;
    }

    function isFolderOpen(folderLi) {
        const ul = folderChildList(folderLi);
        return !!(ul && ul.style.display !== "none");
    }

    function kanbanFoldersUpTo(folderLi) {
        const folders = [];
        const seen = [];
        if (folderLi && kanbanFilesIn(folderLi).length) {
            folders.push(folderLi);
            seen.push(folderLi);
        }

        kanbanFilesIn(folderLi).forEach(function (fileEl) {
            let li = fileEl.closest("li");
            while (li && li !== folderLi) {
                const parentFolder = li.parentElement && li.parentElement.closest("li.accordion");
                if (!parentFolder || parentFolder === li) break;
                if (seen.indexOf(parentFolder) === -1 && folderLi.contains(parentFolder)) {
                    seen.push(parentFolder);
                    folders.push(parentFolder);
                }
                li = parentFolder;
            }
        });
        return folders;
    }

    function kanbanFoldersAreOpen(folderLi) {
        return kanbanFoldersUpTo(folderLi).some(isFolderOpen);
    }

    function revealKanbanBoardsFromFolder(folderLi) {
        const files = kanbanFilesIn(folderLi);
        if (!files.length) return;

        files.forEach(function (fileEl) {
            const row = fileEl.closest("li");
            if (row && typeof toOpenUp_Exec === "function") toOpenUp_Exec(row);
        });

        const firstRow = files[0].closest("li");
        if (!firstRow) return;

        document.querySelectorAll("#topics-list li.highlight").forEach(function (el) {
            el.classList.remove("highlight");
        });
        firstRow.classList.add("highlight");
        firstRow.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function closeKanbanFoldersUpTo(folderLi) {
        const folders = kanbanFoldersUpTo(folderLi);
        folders.sort(function (a, b) {
            return b.querySelectorAll("li").length - a.querySelectorAll("li").length;
        });
        folders.forEach(function (li) {
            const ul = folderChildList(li);
            if (ul) ul.style.display = "none";
        });

        document.querySelectorAll("#topics-list li.highlight").forEach(function (el) {
            el.classList.remove("highlight");
        });
        folderLi.classList.add("highlight");
        folderLi.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function toggleKanbanFoldersFromIcon(folderLi, button) {
        if (!folderLi) return;
        if (button.dataset.kanbanOpen === "1" || kanbanFoldersAreOpen(folderLi)) {
            closeKanbanFoldersUpTo(folderLi);
            button.dataset.kanbanOpen = "0";
            button.setAttribute("aria-expanded", "false");
            return;
        }
        revealKanbanBoardsFromFolder(folderLi);
        button.dataset.kanbanOpen = "1";
        button.setAttribute("aria-expanded", "true");
    }

    let kanbanFolderTooltipEl = null;

    function hideKanbanFolderTooltip() {
        if (!kanbanFolderTooltipEl) return;
        kanbanFolderTooltipEl.remove();
        kanbanFolderTooltipEl = null;
    }

    function showKanbanFolderTooltip(button) {
        hideKanbanFolderTooltip();
        const tip = document.createElement("div");
        tip.className = "kanban-folder-tooltip";
        tip.setAttribute("role", "tooltip");
        tip.textContent = "Has Kanban board";
        document.body.appendChild(tip);

        const rect = button.getBoundingClientRect();
        const tipRect = tip.getBoundingClientRect();
        let left = rect.left;
        let top = rect.bottom + 6;
        if (left + tipRect.width > window.innerWidth - 8) {
            left = Math.max(8, window.innerWidth - tipRect.width - 8);
        }
        if (top + tipRect.height > window.innerHeight - 8) {
            top = Math.max(8, rect.top - tipRect.height - 6);
        }
        tip.style.left = Math.round(left) + "px";
        tip.style.top = Math.round(top) + "px";
        kanbanFolderTooltipEl = tip;
    }

    function addKanbanIconToFolder(folderNameEl) {
        if (!folderNameEl || folderNameEl.querySelector(".kanban-folder-jump")) return;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "kanban-folder-jump";
        button.setAttribute("aria-label", "Has Kanban board");
        button.setAttribute("aria-expanded", "false");
        button.dataset.kanbanOpen = "0";
        button.innerHTML = '<i class="fas fa-columns" aria-hidden="true"></i>';
        button.addEventListener("mouseenter", function () {
            showKanbanFolderTooltip(button);
        });
        button.addEventListener("mouseleave", hideKanbanFolderTooltip);
        button.addEventListener("focus", function () {
            showKanbanFolderTooltip(button);
        });
        button.addEventListener("blur", hideKanbanFolderTooltip);
        button.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            hideKanbanFolderTooltip();
            const folderLi = folderNameEl.closest("li");
            toggleKanbanFoldersFromIcon(folderLi, button);
        });
        folderNameEl.appendChild(button);
    }

    function initKanbanFolderIcons() {
        const topicsList = document.getElementById("topics-list");
        if (!topicsList) return;

        kanbanFilesIn(topicsList).forEach(function (fileEl) {
            let li = fileEl.closest("li");
            while (li) {
                const folderLi = li.parentElement && li.parentElement.closest("li.accordion");
                if (!folderLi) break;
                const folderName = folderLi.querySelector(":scope > .name.is-folder");
                addKanbanIconToFolder(folderName);
                li = folderLi;
            }
        });
    }

    if (window.__topicsReady) initKanbanFolderIcons();
    else document.addEventListener("topics-ready", initKanbanFolderIcons, { once: true });

    const topicsListForTooltip = document.getElementById("topics-list");
    if (topicsListForTooltip) {
        topicsListForTooltip.addEventListener("scroll", hideKanbanFolderTooltip, { passive: true });
    }
    window.addEventListener("scroll", hideKanbanFolderTooltip, { passive: true });

    window.isKanbanNoteFilename = isKanbanNoteFilename;
    window.parseKanbanMarkdown = parseKanbanMarkdown;
    window.kanbanFolderKeyFromPath = kanbanFolderKeyFromPath;
    window.renderKanbanBoard = renderKanbanBoard;
    window.initKanbanFolderIcons = initKanbanFolderIcons;
})(window, document);
