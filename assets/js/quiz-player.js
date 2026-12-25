/**
 * In-app quiz player for *.quiz.csv notes, plus folder icons for ancestors of quizzes.
 * Question types follow Weng's quiz-gsheet app: multiple choice, true/false,
 * select-all, ranked, mix and match, and flash cards.
 */
(function (window, document) {
    const DEDICATED_APP_URL = "https://wengindustries.com/app/quiz-gsheet/gsheets/_Special%20-%20User%20Provides/Intake.php";

    function parseCsv(text) {
        const rows = [];
        let row = [];
        let cell = "";
        let quoted = false;
        const source = String(text || "").replace(/^\uFEFF/, "");
        for (let i = 0; i < source.length; i++) {
            const ch = source[i];
            if (quoted) {
                if (ch === '"') {
                    if (source[i + 1] === '"') {
                        cell += '"';
                        i++;
                    } else quoted = false;
                } else cell += ch;
            } else if (ch === '"') quoted = true;
            else if (ch === ",") {
                row.push(cell);
                cell = "";
            } else if (ch === "\n") {
                row.push(cell);
                rows.push(row);
                row = [];
                cell = "";
            } else if (ch !== "\r") cell += ch;
        }
        if (cell.length || row.length) {
            row.push(cell);
            rows.push(row);
        }
        return rows.filter(function (line) {
            return line.some(function (value) { return String(value).trim() !== ""; });
        });
    }

    function questionsFromCsv(raw) {
        const rows = parseCsv(raw);
        if (!rows.length) return [];
        const head = rows[0].map(function (cell) { return cell.trim().toLowerCase(); });
        const headered = head.indexOf("question") !== -1 && (head.indexOf("question type") !== -1 || head.indexOf("correct choice") !== -1);
        function col(names, fallback) {
            if (!headered) return fallback;
            for (let i = 0; i < names.length; i++) {
                const at = head.indexOf(names[i]);
                if (at !== -1) return at;
            }
            return fallback;
        }
        const iNumber = col(["number"], 0);
        const iTitle = col(["title"], 1);
        const iQuestion = col(["question"], 2);
        const iInstruction = col(["instruction"], 3);
        const iType = col(["question type"], 4);
        const iCorrect = col(["correct choice"], 5);
        let choiceIndexes = [];
        let hintIndexes = [];
        if (headered) {
            for (let c = 0; c < head.length; c++) {
                if (/^choice\b/.test(head[c])) choiceIndexes.push(c);
                else if (/\bhint\b/.test(head[c])) hintIndexes.push(c);
            }
        }
        if (!choiceIndexes.length) {
            for (let c = iCorrect + 1; c < (rows[1] || rows[0]).length; c++) choiceIndexes.push(c);
        }
        const questions = [];
        for (let r = headered ? 1 : 0; r < rows.length; r++) {
            const cells = rows[r];
            if (String(cells[iNumber] || "").trim() === "-1") continue;
            const question = String(cells[iQuestion] || "").trim();
            if (!question) continue;
            const choices = [];
            choiceIndexes.forEach(function (c) {
                const value = String(cells[c] || "").trim();
                if (value) choices.push(String(cells[c]));
            });
            const hints = [];
            hintIndexes.forEach(function (c) {
                const value = String(cells[c] || "").trim();
                if (value) hints.push(value);
            });
            questions.push({
                title: String(cells[iTitle] || "").trim(),
                question: question,
                instruction: String(cells[iInstruction] || "").trim(),
                type: String(cells[iType] || "").trim(),
                correct: String(cells[iCorrect] || "").trim(),
                choices: choices,
                hint: hints.join("\n\n")
            });
        }
        return questions;
    }

    function questionKind(q) {
        const type = q.type.toLowerCase().replace(/\s+/g, " ");
        if (type === "true false" || type === "true/false" || type === "tf" || type === "t/f") return "tf";
        if (type === "ranked" || type === "rank" || type === "ord" || type === "seq" || type === "order") return "rank";
        if (type === "mix and match" || type === "mix & match" || type === "mm" || type === "match") return "mm";
        if (type === "flash card" || type === "flash cards" || type === "flashcard" || type === "fc" || type === "flash") return "fc";
        if (type === "picture") return q.correct.indexOf(",") !== -1 ? "sata" : "picture";
        if (type === "video" || type === "absolute pitch" || type === "relative pitch") {
            return q.correct.indexOf(",") !== -1 ? "sata" : "media";
        }
        if (q.correct.indexOf(",") !== -1) return "sata";
        return "mc";
    }

    function kindLabel(kind) {
        if (kind === "tf") return "True or false";
        if (kind === "sata") return "Select all that apply";
        if (kind === "rank") return "Ranked";
        if (kind === "mm") return "Mix and match";
        if (kind === "fc") return "Flash card";
        if (kind === "picture") return "Picture";
        if (kind === "media") return "Media";
        return "Multiple choice";
    }

    function shuffleItems(list) {
        const copy = list.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function splitMarker(text, marker) {
        const lines = String(text).split(/\r?\n/);
        const at = lines.findIndex(function (line) { return line.trim() === marker; });
        if (at === -1) return null;
        return {
            left: lines.slice(0, at).join("\n").trim(),
            right: lines.slice(at + 1).join("\n").trim()
        };
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function numberSet(values) {
        return values.map(function (value) { return parseInt(value, 10); })
            .filter(function (value) { return !Number.isNaN(value); })
            .sort(function (a, b) { return a - b; })
            .join(",");
    }

    function showNoteChrome(title, summaryInnerEl) {
        const hiddenSide = document.querySelector(".side-by-side-possible.hidden");
        if (hiddenSide) hiddenSide.classList.remove("hidden");
        const titleEl = document.getElementById("summary-title");
        if (titleEl) titleEl.textContent = title;
        const collapser = document.getElementById("summary-collapser");
        if (collapser) {
            collapser.classList.remove("hidden");
            collapser.classList.add("stated");
        }
        const sharer = document.getElementById("summary-sharer");
        if (sharer) sharer.classList.remove("hidden");
        const outer = document.getElementById("summary-outer");
        if (outer) outer.classList.remove("hidden");
        summaryInnerEl.classList.remove("hidden");
        const explore = document.getElementById("explore-curriculum");
        if (explore) explore.scrollIntoView({ behavior: "smooth" });
        document.dispatchEvent(new Event("noteOpened"));
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve) {
            const area = document.createElement("textarea");
            area.value = text;
            document.body.appendChild(area);
            area.select();
            document.execCommand("copy");
            area.remove();
            resolve();
        });
    }

    function renderDedicatedAppOption(root, csv) {
        const wrap = el("div", "quiz-dedicated");
        const toggle = el("button", "quiz-dedicated__toggle", "If you want to take the quiz at my dedicated app");
        toggle.type = "button";
        const panel = el("div", "quiz-dedicated__panel");
        panel.hidden = true;
        panel.appendChild(el("p", "", "Copy this CSV, then paste it into the dedicated quiz app."));
        const area = document.createElement("textarea");
        area.className = "quiz-dedicated__csv";
        area.readOnly = true;
        area.rows = 8;
        area.value = csv;
        panel.appendChild(area);
        const actions = el("div", "quiz-dedicated__actions");
        const copyBtn = el("button", "quiz-btn", "Copy CSV");
        copyBtn.type = "button";
        copyBtn.addEventListener("click", function () {
            copyText(csv).then(function () {
                copyBtn.textContent = "Copied!";
                setTimeout(function () { copyBtn.textContent = "Copy CSV"; }, 1600);
            });
        });
        const openBtn = el("button", "quiz-btn quiz-btn--secondary", "Open dedicated quiz app");
        openBtn.type = "button";
        openBtn.addEventListener("click", function () {
            copyText(csv).then(function () {
                window.open(DEDICATED_APP_URL, "_blank", "noopener,noreferrer");
            });
        });
        actions.appendChild(copyBtn);
        actions.appendChild(openBtn);
        panel.appendChild(actions);
        toggle.addEventListener("click", function () {
            panel.hidden = !panel.hidden;
        });
        wrap.appendChild(toggle);
        wrap.appendChild(panel);
        root.appendChild(wrap);
    }

    function startInAppQuiz(options) {
        const title = options.title || "Quiz";
        const csv = options.csv || "";
        const summaryInnerEl = options.summaryInnerEl || document.getElementById("summary-inner");
        if (!summaryInnerEl) return false;

        const throttled = /too many requests/i.test(title) || (/Slow down/i.test(csv) && csv.indexOf("Question Type") === -1);
        const questions = throttled ? [] : shuffleItems(questionsFromCsv(csv));
        summaryInnerEl.classList.remove("kanban-note-open");
        summaryInnerEl.classList.add("quiz-note-open");
        summaryInnerEl.innerHTML = "";

        const root = el("div", "quiz-player");
        const header = el("header", "quiz-player__header");
        header.appendChild(el("h3", "quiz-player__title", throttled ? "Please wait" : title));
        const progress = el("p", "quiz-player__progress", "");
        header.appendChild(progress);
        root.appendChild(header);

        const stage = el("div", "quiz-player__stage");
        root.appendChild(stage);
        if (!throttled) renderDedicatedAppOption(root, csv);
        summaryInnerEl.appendChild(root);
        showNoteChrome(throttled ? "Please wait" : title, summaryInnerEl);

        if (throttled) {
            stage.appendChild(el("p", "quiz-player__empty", csv.replace(/\*\*/g, "").trim() || "Slow down. You're opening notes too quickly. Please wait a moment and try again."));
            progress.textContent = "";
            return true;
        }

        if (!questions.length) {
            stage.appendChild(el("p", "quiz-player__empty", "This quiz file has no questions yet."));
            progress.textContent = "";
            return true;
        }

        let index = 0;
        let score = 0;
        let answered = false;

        function setProgress() {
            progress.textContent = (index + 1) + " / " + questions.length;
        }

        function finish() {
            stage.innerHTML = "";
            progress.textContent = questions.length + " / " + questions.length;
            const done = el("div", "quiz-finish");
            done.appendChild(el("h4", "", "Finished"));
            done.appendChild(el("p", "quiz-finish__score", "Score " + score + " / " + questions.length));
            const again = el("button", "quiz-btn", "Play again");
            again.type = "button";
            again.addEventListener("click", function () {
                startInAppQuiz(options);
            });
            done.appendChild(again);
            stage.appendChild(done);
        }

        function gradeCurrent(card, q, kind) {
            if (kind === "rank") {
                const order = Array.from(card.querySelectorAll(".quiz-rank")).map(function (row) {
                    return row.getAttribute("data-index");
                });
                return order.every(function (value, i) { return value === String(i); });
            }
            if (kind === "mm") {
                const selects = Array.from(card.querySelectorAll("select"));
                return selects.length > 0 && selects.every(function (select) {
                    return select.value === select.getAttribute("data-answer");
                });
            }
            if (kind === "sata") {
                const wanted = numberSet(q.correct.split(","));
                const got = numberSet(Array.from(card.querySelectorAll("input:checked")).map(function (input) {
                    return input.value;
                }));
                return wanted !== "" && wanted === got;
            }
            if (kind === "fc") {
                const picked = card.querySelector("input:checked");
                return !!picked && picked.value === String(q.correct).trim();
            }
            const picked = card.querySelector("input:checked");
            return !!picked && picked.value === String(q.correct).trim();
        }

        function renderQuestion() {
            answered = false;
            stage.innerHTML = "";
            setProgress();
            const q = questions[index];
            const kind = questionKind(q);
            const card = el("article", "quiz-card");
            card.setAttribute("data-kind", kind);
            card.appendChild(el("p", "quiz-card__kind", kindLabel(kind)));
            if (q.title) card.appendChild(el("h4", "quiz-card__title", q.title));

            if (kind === "fc") {
                const sides = splitMarker(q.question, "====") || { left: q.question, right: "" };
                card.appendChild(el("p", "quiz-card__text", sides.left));
                const back = el("p", "quiz-card__back", sides.right);
                back.hidden = true;
                const flip = el("button", "quiz-btn quiz-btn--secondary", "Show answer");
                flip.type = "button";
                flip.addEventListener("click", function () {
                    back.hidden = false;
                    flip.hidden = true;
                    const choices = card.querySelector(".quiz-card__choices");
                    if (choices) choices.hidden = false;
                    const confirm = card.querySelector(".quiz-card__confirm");
                    if (confirm) confirm.hidden = false;
                });
                card.appendChild(flip);
                card.appendChild(back);
            } else if (kind === "picture") {
                const img = document.createElement("img");
                img.className = "quiz-card__media";
                img.src = q.question;
                img.alt = q.title || "Quiz picture";
                card.appendChild(img);
            } else if (kind === "media") {
                const media = document.createElement(q.type.toLowerCase() === "video" ? "video" : "audio");
                media.className = "quiz-card__media";
                media.controls = true;
                media.src = q.question.split(",").pop().trim();
                card.appendChild(media);
                if (q.type.toLowerCase() === "relative pitch") {
                    card.appendChild(el("p", "quiz-card__text", q.question));
                }
            } else {
                card.appendChild(el("p", "quiz-card__text", kind === "mm" ? q.question.split("\n")[0] : q.question));
            }

            if (q.instruction) card.appendChild(el("p", "quiz-card__instruction", q.instruction));

            if (q.hint) {
                const hintBtn = el("button", "quiz-hint-toggle", "Show hint");
                hintBtn.type = "button";
                const hint = el("p", "quiz-card__hint", q.hint);
                hint.hidden = true;
                hintBtn.addEventListener("click", function () {
                    hint.hidden = !hint.hidden;
                    hintBtn.textContent = hint.hidden ? "Show hint" : "Hide hint";
                });
                card.appendChild(hintBtn);
                card.appendChild(hint);
            }

            const choices = el("div", "quiz-card__choices");
            if (kind === "rank") {
                shuffleItems(q.choices.map(function (text, choiceIndex) {
                    return { text: text, index: choiceIndex };
                })).forEach(function (item) {
                    const row = el("div", "quiz-rank");
                    row.setAttribute("data-index", String(item.index));
                    row.setAttribute("draggable", "true");
                    row.appendChild(el("span", "quiz-rank__label", item.text));
                    const up = el("button", "quiz-rank__move", "Up");
                    const down = el("button", "quiz-rank__move", "Down");
                    up.type = "button";
                    down.type = "button";
                    up.addEventListener("click", function () {
                        if (row.previousElementSibling) row.parentNode.insertBefore(row, row.previousElementSibling);
                    });
                    down.addEventListener("click", function () {
                        if (row.nextElementSibling) row.parentNode.insertBefore(row.nextElementSibling, row);
                    });
                    row.addEventListener("dragstart", function (event) {
                        event.dataTransfer.setData("text/plain", item.index);
                        row.classList.add("is-dragging");
                    });
                    row.addEventListener("dragend", function () {
                        row.classList.remove("is-dragging");
                    });
                    row.addEventListener("dragover", function (event) {
                        event.preventDefault();
                    });
                    row.addEventListener("drop", function (event) {
                        event.preventDefault();
                        const dragging = choices.querySelector(".is-dragging");
                        if (dragging && dragging !== row) choices.insertBefore(dragging, row);
                    });
                    row.appendChild(up);
                    row.appendChild(down);
                    choices.appendChild(row);
                });
            } else if (kind === "mm") {
                const pairs = [];
                const lefts = [];
                q.choices.forEach(function (choice) {
                    const pair = splitMarker(choice, "===");
                    if (pair && pair.left && pair.right) {
                        pairs.push(pair);
                        lefts.push(pair.left);
                    } else if (String(choice).trim()) lefts.push(String(choice).trim());
                });
                const options = shuffleItems(lefts);
                pairs.forEach(function (pair) {
                    const row = el("label", "quiz-match");
                    row.appendChild(el("span", "quiz-match__right", pair.right));
                    const select = document.createElement("select");
                    select.setAttribute("data-answer", pair.left);
                    const blank = document.createElement("option");
                    blank.value = "";
                    blank.textContent = "Choose";
                    select.appendChild(blank);
                    options.forEach(function (left) {
                        const option = document.createElement("option");
                        option.value = left;
                        option.textContent = left;
                        select.appendChild(option);
                    });
                    row.appendChild(select);
                    choices.appendChild(row);
                });
            } else {
                const multi = kind === "sata";
                const choiceList = (kind === "mc" || kind === "tf" || kind === "picture" || kind === "media")
                    ? shuffleItems(q.choices.map(function (text, choiceIndex) {
                        return { text: text, index: choiceIndex };
                    }))
                    : q.choices.map(function (text, choiceIndex) {
                        return { text: text, index: choiceIndex };
                    });
                choiceList.forEach(function (item) {
                    const row = el("label", "quiz-choice");
                    const input = document.createElement("input");
                    input.type = multi ? "checkbox" : "radio";
                    input.name = "in-app-quiz-choice";
                    input.value = String(item.index + 1);
                    row.appendChild(input);
                    row.appendChild(document.createTextNode(" " + item.text));
                    choices.appendChild(row);
                });
            }
            if (kind === "fc") choices.hidden = true;
            card.appendChild(choices);

            const result = el("p", "quiz-card__result", "");
            result.hidden = true;
            card.appendChild(result);

            const needsConfirm = kind === "sata" || kind === "rank" || kind === "mm" || kind === "fc";
            const confirm = el("button", "quiz-btn quiz-card__confirm", kind === "rank" ? "Finished ordering" : "Check answer");
            confirm.type = "button";
            if (kind === "fc") confirm.hidden = true;
            if (!needsConfirm) confirm.hidden = true;

            function reveal(ok) {
                answered = true;
                if (ok) score += 1;
                card.classList.toggle("is-correct", ok);
                card.classList.toggle("is-incorrect", !ok);
                result.hidden = false;
                result.textContent = ok ? "Correct" : "Not quite";
                confirm.hidden = true;
                nextBtn.hidden = false;
                card.querySelectorAll("input, select, button.quiz-rank__move").forEach(function (node) {
                    node.disabled = true;
                });
            }

            confirm.addEventListener("click", function () {
                if (answered) return;
                reveal(gradeCurrent(card, q, kind));
            });

            if (!needsConfirm) {
                choices.addEventListener("change", function () {
                    if (answered) return;
                    reveal(gradeCurrent(card, q, kind));
                });
            }

            const nextBtn = el("button", "quiz-btn quiz-card__next", index === questions.length - 1 ? "See score" : "Next question");
            nextBtn.type = "button";
            nextBtn.hidden = true;
            nextBtn.addEventListener("click", function () {
                index += 1;
                if (index >= questions.length) finish();
                else renderQuestion();
            });

            if (needsConfirm) card.appendChild(confirm);
            card.appendChild(nextBtn);
            stage.appendChild(card);
        }

        renderQuestion();
        return true;
    }

    function quizFileLabel(fileEl) {
        const clone = fileEl.cloneNode(true);
        clone.querySelectorAll(".custom-icon, .quiz-pill, .csv-pill, .kanban-folder-jump, .quiz-folder-jump").forEach(function (node) {
            node.remove();
        });
        return clone.textContent.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    }

    function quizFilesIn(root) {
        return Array.from(root.querySelectorAll(".name.is-file.is-quiz"));
    }

    function folderChildList(folderLi) {
        return folderLi ? folderLi.querySelector(":scope > ul") : null;
    }

    function isFolderOpen(folderLi) {
        const ul = folderChildList(folderLi);
        return !!(ul && ul.style.display !== "none");
    }

    function quizFoldersUpTo(folderLi) {
        const folders = [];
        const seen = [];
        if (folderLi && quizFilesIn(folderLi).length) {
            folders.push(folderLi);
            seen.push(folderLi);
        }
        quizFilesIn(folderLi).forEach(function (fileEl) {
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

    function quizFoldersAreOpen(folderLi) {
        return quizFoldersUpTo(folderLi).some(isFolderOpen);
    }

    function revealQuizzesFromFolder(folderLi) {
        const files = quizFilesIn(folderLi);
        if (!files.length) return;
        files.forEach(function (fileEl) {
            const row = fileEl.closest("li");
            if (row && typeof toOpenUp_Exec === "function") toOpenUp_Exec(row);
        });
        const firstRow = files[0].closest("li");
        if (!firstRow) return;
        document.querySelectorAll("#topics-list li.highlight").forEach(function (node) {
            node.classList.remove("highlight");
        });
        firstRow.classList.add("highlight");
        firstRow.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function closeQuizFoldersUpTo(folderLi) {
        const folders = quizFoldersUpTo(folderLi);
        folders.sort(function (a, b) {
            return b.querySelectorAll("li").length - a.querySelectorAll("li").length;
        });
        folders.forEach(function (li) {
            const ul = folderChildList(li);
            if (ul) ul.style.display = "none";
        });
        document.querySelectorAll("#topics-list li.highlight").forEach(function (node) {
            node.classList.remove("highlight");
        });
        folderLi.classList.add("highlight");
        folderLi.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function toggleQuizFoldersFromIcon(folderLi, button) {
        if (!folderLi) return;
        if (button.dataset.quizOpen === "1" || quizFoldersAreOpen(folderLi)) {
            closeQuizFoldersUpTo(folderLi);
            button.dataset.quizOpen = "0";
            button.setAttribute("aria-expanded", "false");
            return;
        }
        revealQuizzesFromFolder(folderLi);
        button.dataset.quizOpen = "1";
        button.setAttribute("aria-expanded", "true");
    }

    let quizFolderTooltipEl = null;

    function hideQuizFolderTooltip() {
        if (!quizFolderTooltipEl) return;
        quizFolderTooltipEl.remove();
        quizFolderTooltipEl = null;
    }

    function showQuizFolderTooltip(button) {
        hideQuizFolderTooltip();
        const tip = document.createElement("div");
        tip.className = "quiz-folder-tooltip";
        tip.setAttribute("role", "tooltip");
        tip.textContent = "Has quiz";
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
        quizFolderTooltipEl = tip;
    }

    function addQuizIconToFolder(folderNameEl) {
        if (!folderNameEl || folderNameEl.querySelector(".quiz-folder-jump")) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quiz-folder-jump";
        button.setAttribute("aria-label", "Has quiz");
        button.setAttribute("aria-expanded", "false");
        button.dataset.quizOpen = "0";
        button.innerHTML = '<i class="fas fa-question-circle" aria-hidden="true"></i>';
        button.addEventListener("mouseenter", function () { showQuizFolderTooltip(button); });
        button.addEventListener("mouseleave", hideQuizFolderTooltip);
        button.addEventListener("focus", function () { showQuizFolderTooltip(button); });
        button.addEventListener("blur", hideQuizFolderTooltip);
        button.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            hideQuizFolderTooltip();
            toggleQuizFoldersFromIcon(folderNameEl.closest("li"), button);
        });
        folderNameEl.appendChild(button);
    }

    function initQuizFolderIcons() {
        const topicsList = document.getElementById("topics-list");
        if (!topicsList) return;
        quizFilesIn(topicsList).forEach(function (fileEl) {
            let li = fileEl.closest("li");
            while (li) {
                const folderLi = li.parentElement && li.parentElement.closest("li.accordion");
                if (!folderLi) break;
                addQuizIconToFolder(folderLi.querySelector(":scope > .name.is-folder"));
                li = folderLi;
            }
        });
    }

    if (window.__topicsReady) initQuizFolderIcons();
    else document.addEventListener("topics-ready", initQuizFolderIcons, { once: true });

    const topicsListForTooltip = document.getElementById("topics-list");
    if (topicsListForTooltip) {
        topicsListForTooltip.addEventListener("scroll", hideQuizFolderTooltip, { passive: true });
    }
    window.addEventListener("scroll", hideQuizFolderTooltip, { passive: true });

    window.questionsFromQuizCsv = questionsFromCsv;
    window.startInAppQuiz = startInAppQuiz;
    window.initQuizFolderIcons = initQuizFolderIcons;
    window.quizFileLabel = quizFileLabel;
})(window, document);
