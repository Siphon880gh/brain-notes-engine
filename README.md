# Notes Brain Engine

By Weng Fei Fung.

## Quick Summary

• **DevBrain** is a knowledge management engine that transforms Markdown notes into an interactive, searchable web application with full-text search, hierarchical organization, AI-assisted content generation, click-to-expand image modals, and robust AGE encryption support with Node.js fallback for seamless password-protected note handling
• Built with PHP backend (1900+ lines total including 1411-line AGE encryption handler with Node.js fallback), JavaScript frontend (6000+ lines across 12 files including 1681-line mindmap system and 399-line encryption client with console logging), and Node.js build pipeline optimized for handling thousands of notes efficiently
• Features enhanced Markdown support (Obsidian-style links, collapsible sections, math equations), automatic mindmap generation from lists using Mermaid.js with interactive controls, link popover previews with custom text support, fullscreen image viewing, and robust encryption/decryption capabilities with Node.js ES module support
• Powers multiple knowledge collections (developer, 3D modeling, business, health) with template-based multi-brain architecture and automated publishing pipeline for transforming Obsidian vaults into public-facing knowledge bases
• Includes automatic image hosting, path rewriting, deployment scripts, comprehensive modal system, and encryption support for seamless content management and enhanced user experience

*For comprehensive technical documentation optimized for AI code generation, see [context.md](./context.md) and specialized context files below*

## AI Context Documentation

This project includes comprehensive context documentation designed specifically for AI code generation and assistance:

- **[context.md](./context.md)** (278 lines) - **START HERE**: Complete high-level overview with tech stack, architecture, and code flow including enhanced encryption system
- **[context-architecture.md](./context-architecture.md)** (126 lines) - System architecture, caching pipeline, multi-brain template system
- **[context-encryption.md](./context-encryption.md)** (181 lines) - Enhanced AGE encryption system with Node.js fallback, ES module support, TTY resolution, console logging, and security features
- **[context-features.md](./context-features.md)** (157 lines) - Enhanced markdown, search, publishing pipeline, UI features, AI integration
- **[context-tech-stack.md](./context-tech-stack.md)** (161 lines) - Backend/frontend technologies, build system, external integrations
- **[context-mindmap.md](./context-mindmap.md)** (253 lines) - Interactive mindmap system with Mermaid.js implementation
- **[context-link-preview.md](./context-link-preview.md)** (234 lines) - Link popover preview system with CORS handling

**Total: ~1180 lines across 6 focused files, optimized for AI context windows with file size guidance for efficient code generation**

---

A powerful engine for working with thousands of notes across various topics. It reads your folder of Markdown documents, displays them as an organized collection, and enables full-text search across your notes. It also includes a publishing pipeline that transforms your authored notes in Obsidian into a public-facing collection.

Write effortlessly using Obsidian or your preferred Markdown editor—no coding required. With the image-handling pipeline enabled, new local images are automatically uploaded to your image hosting server, eliminating manual steps. The engine also rewrites image paths with a custom URL prefix, making your notes' images ready for web publishing.

![](README-assets/app-devbrain.png)

The Notes Brain Engine has powered Weng's thousands of notes on coding, 3d animation, business, health, and home economics.
- Developer notes: [http://wengindustry.com/tools/devbrain/](http://wengindustry.com/tools/devbrain/)
- 3d notes: [http://wengindustry.com/tools/3dbrain/](http://wengindustry.com/tools/3dbrain/)
- Business notes (Tech Startups): [http://wengindustry.com/tools/bizbrain/](http://wengindustry.com/tools/bizbrain/)
- Health notes: [http://wengindustry.com/tools/healthbrain/](http://wengindustry.com/tools/healthbrain/)
- Home Economics notes: [https://homenotes.wengindustries.com](https://homenotes.wengindustries.com)

## Contribute to the Brain Notes Negine
- Help make the engine even better. Please make sure to describe your pull requests.

## Contribute knowledge

You can contribute knowledge to Weng's notes at:
- Contribute Developer notes: https://github.com/Siphon880gh/devbrain/
- Contribute 3d notes: https://gitlab.com/Siphon880gl/3dbrain
- Contribute Business notes: https://gitlab.com/Siphon880gl/bizbrain
- Contribute Health notes: https://gitlab.com/Siphon880gl/healthbrain

## Organizing the folders and files

Folders of MD files. For a beefed up version that is more than MD files, you can have `.json` files, plain `.csv` files (rendered as tables in the note panel), quiz CSV files named `*.quiz.csv` (see [README - Quizzing.md](README%20-%20Quizzing.md)), or kanban boards named `kanban.md` or `*.kanban.md`. Take a look at JSON Example section below. Place these in curriculum/.

Note that the curriculum at this repo is empty but the deployed app still renders content at <a target="_blank" href="https://wengindustry.com/tools/devbrain/">the demo (developer notees)</a>. For the curriculum content, visit my [Coding Snipppets and Guides repository](https://github.com/Siphon880gh/devbrain). I chose to separate the content so people can contribute guides and snippets more easily. My deployment server automatically combines this repo with the curriculum repo as a pipeline. This applies to my 3d notes and business notes as well.

### JSON Example

```
{
    "titleOverridden": "I overridden",
    "desc": "HTML or text description here",
    "summary": ["<b>This is <u>text</u>.</b> It is in the json file as an array of strings that will be will separated as <br> lines when rendered. ",
                "And you can jump to a text containing title ",
                "<a href=\"javascript:void(0)\" onclick=\"scrollToRow('I overridden')\">I overridden</a>"
               ],
    "footerFile": "./test.txt",
    "gotos": [
        ".",
        "./readme.md",
        "http://www.google.com"
    ]
}
```

### Quiz CSV files

Add `*.quiz.csv` files (e.g. `seo-basics.quiz.csv`) to quiz readers on folder topics. They show in the topic tree with a Quiz pill. Clicking a quiz starts it in the note panel. Ancestor folders show a quiz icon; hover says **Has quiz**. Click the icon to open folders down to the quiz, and click it again to collapse those folders.

If you want to take the quiz at the dedicated app, that option is on the quiz itself and opens [Weng's Quiz app](https://wengindustries.com/app/quiz-gsheet).

On an open lesson, **Practice → Quiz** builds a prompt for ChatGPT or Claude. After it grades you, the reply includes CSV you can paste into the in-app intake, or into the dedicated quiz app.

Regular `.csv` files (not ending in `.quiz.csv`) also appear in the topic tree and open like notes: the panel shows **This is the data:** followed by the CSV rendered as a table.

Full quiz workflow, filename rules, private-folder behavior, and developer pointers:

[README - Quizzing.md](README%20-%20Quizzing.md)

### Kanban boards

Name a board `kanban.md`, or end the filename with `.kanban.md` (for example `launch.kanban.md`). The reader shows a Trello-like board instead of a Markdown list. Cards start in the column from the file, or in **To Do** if they have no column. Dragging a card saves the new place in this browser.

If a folder contains a kanban board, that folder and every parent folder show a kanban icon. Hover says **Has Kanban board**. Click the icon to open folders down to the board; click it again to collapse those folders.

### Custom sort and categories (`sortspec.md`)

Add a `sortspec.md` file at the root of `curriculum/` to control the order of top-level folders in the topic navigator and to insert section dividers (for example `--- Web Development` for a labeled group, or plain `---` between groups). Folder names in the spec must match your root folder names exactly; omitted folders are appended alphabetically at the end.

Full syntax, examples, and rebuild steps:

[README - Custom Sort and Categories.md](README%20-%20Custom%20Sort%20and%20Categories.md)

The gray uppercase labels in the navigator (Fundamentals, Web Development, and so on) are the `--- Section Title` lines from that file:

[README - Custom Headings.md](README%20-%20Custom%20Headings.md)

## Referring to other notes from a note

You can jump to different concepts from a summary.
```
"<a href=\"javascript:void(0)\" onclick=\"scrollToRow('I overridden')\">I overridden</a>"
```

Or you can actually link like this `[[Other note name]]` - if authoring, you should use like Obsidian which can autocomplete as you're typing into the double brackets.

## Rewrite your MD articles using AI.

You can paste your entire note into ChatGPT and ask it to improve the writing for clarity and readability. If you're using Obsidian, be sure to mention that it should preserve markdown image links, like ![[Pasted image 20250607063721.png]], since ChatGPT will often remove or ignore these unless explicitly told not to.

Prompt:
```
I’m pasting in a note that I need you to change into article form. Please rewrite it to improve clarity and flow, but preserve all markdown images exactly as they are.
```

## Heading Indentations

The Notes Brain Engine supports visual indentation of content based on heading levels. This creates a hierarchical structure where content under deeper headings (H3, H4, etc.) appears indented relative to content under shallower headings (H2).

![](README-assets/app-heading-indentations.png)

Here's a test snippet demonstrating heading indentations:

```
## H2

hi Im at the outermost level
hi Im at the outermost level

### H3
Im inner

<<<

Im back out to outermost because I've used indent reset marker (`<<<`)
And next lines continued to have been reset
And so on and so on

#### H4
Im the most inner because nowhere else is greater than H4

### H3
Back to inner region

## H2
Back out to outermost level
```

To reset all indentations from a line onwards, use the indent reset marker:

```

<<<

```

**Important formatting requirements:**
- Empty line before and after the `<<<` marker must be there
- No trailing spaces on any of those lines


## Searching snippets

Users can search by topic title or contents. The search bars are to the top of the topics explorer. This tool uses pcregrep to search files.

![](README-assets/search.png)

## Latest notes

The homepage can show a **Check out latest notes** link. That list is built at compile time by `cache_latest_notes.js` from recent git commits in your notes repo (the last 5 commit days). Rebuild after changing notes or skip rules: `npm run build-devbrain` (or the matching brain script).

Turn the feature on in `env/templates-WHICH_BRAIN/config.json` (copied to `env/config.json` during build):

```json
{
    "checkoutLatestNotes": true,
    "checkoutLatestGit": true,
    "latestNotesSkip": ["^AGENTS\\.md$", "^SKILL\\.md$"]
}
```

`latestNotesSkip` is an array of JavaScript regular expressions matched against each note's **filename** (not the full path), case-insensitively. Invalid patterns are ignored with a build warning.

The default skips only the exact files `AGENTS.md` and `SKILL.md`. Notes *about* those files, such as `Codex CLI - AGENTS.md vs model_instructions_file.md`, still appear. `sortspec.md` and `README.md` are always omitted.

Examples:

```json
"latestNotesSkip": ["^AGENTS\\.md$", "^SKILL\\.md$"]
```

```json
"latestNotesSkip": ["^AGENTS(-.*)?\\.md$", "^SKILL\\.md$"]
```

```json
"latestNotesSkip": []
```

The first is the default (exact filenames). The second also skips companion files like `AGENTS-auth.md`. An empty array records `AGENTS.md` and `SKILL.md` like any other note.

In JSON, write a literal dot as `\\.`. Anchors `^` and `$` pin the match to the whole filename.

## Private and Superprivate Notes

Use `(PRIVATE)` or `PRIVATE` at the end of a note filename, or at the end of a folder name, when you want the note to stay hidden in the frontend until someone logs in. Those notes and folders do not show in the file tree for unauthenticated visitors, and if someone tries to open one they are prompted to log in from the key button at the top right. The frontend unlock password is stored in `.env-password.php`, which is gitignored.

Use `(SUPERPRIVATE)` for markdown files that should never even make it into git. Matching files are ignored by the repo's `.gitignore` rules, so they are not committed and therefore never appear in the built app or frontend at all.

## Templates

To change the layout of your document, add the following YAML frontmatter at the top.

Brain Collection Notes currently supports only one layout option: center. Will add more if people expressed interest.

```
---
brain_layout: center
---
```

## Future Features (If requested)

### Rating Importance
- Thermometer icon clicking goes from empty, to partially filled, to completely filled, and you can make it to mean whatever you want. It could mean how important the concept is to focus on.

### Rating Mastery
- Rate your mastery (parentheses = maybe will fail, square brackets = definitely failed, checked = recalled well, checked inside parenthesis or square brackets = redemption later but also tracks if you will have the same difficulties months later).
  - To the right is possibly a blank area enclosed by left and right gray vertical bars. There are actually four slots inside these bars. Clicking a slot will cycle through blank, parentheses and square brackets. They could mean unaddressed (blank), will need to review again until commits to memory (parentheses), and will need extra reviewing because it's having problems sticking (square brackets). When you complete a concept knowing that it's committed to memory, you can SHIFT+click, right-click or taphold (if on a phone), to add a checkmark to any of those states. So you can have something like a parentheses with checkmark inside. This will let you know the history of how hard a concept was.

  ## Technical Details on this note sharing technology I developed

### Mac workflow Obsidian to Terminal: 
I am authoring the `curriculum/` separately inside an Obsidian MD vault. I can manage the git repository by right clicking the curriculum folder in Obsidian -> Reveal in Finder -> New Terminal at Folder (on the highlighted folder in Finder). Now I can run git and other terminal commands.

### Enhanced markdown for brain notes app
- Having `[[TOPIC_TITLE]]` will create a link that opens topic of such name
- Having this syntax will add collapsible sections (HTML equivalent of details>summary+\*):
```
> [!note] HEADING
> Content
> Content
```
- Having this KaTeX (subset of LateX) or AsciiMath syntax will format math equations into easy to read format (Like exponentials are rendered as actually superscripts):
```
`$E = mc^2$`
`@(1/2[1-(1/2)^n])/(1-(1/2))=s_n@`
```

## Interactive Mindmap Generation

DevBrain automatically detects and generates interactive mindmaps from markdown lists containing placeholder images. This feature uses Mermaid.js to create beautiful, interactive visualizations.

### Creating Mindmaps

Use the `1x1.png` placeholder image in your markdown lists to trigger mindmap generation. The alt text of the image becomes the node text in the mindmap:

```markdown
# Web Development ![Web Development](img/1x1.png)

- Frontend Development ![Frontend](img/1x1.png)
  - React Components ![React](img/1x1.png)
  - CSS Styling ![CSS](img/1x1.png)
- Backend Development ![Backend](img/1x1.png)
  - API Design ![API](img/1x1.png)
  - Database ![Database](img/1x1.png)
```

### Mindmap Node Hierarchy

The mindmap hierarchy is based on the structure of your markdown:
- **H1, H2, H3... headings** with `1x1.png` images become root nodes
- **Nested list items** (`<li>`) with `1x1.png` images create child nodes
- **Alt text** of the `1x1.png` image becomes the node label in the mindmap

### Mindmap Features

- **Automatic Detection**: Green mindmap button appears when content is detected
- **Multiple Layouts**: Spider/radial (default), spread (organic force-based), tree top-down, tree left-right
- **Interactive Controls**: Zoom in/out, pan/drag (always enabled), reset zoom, fullscreen mode
- **Cycle Type Button**: Dynamic switching between layout types with sync icon
- **Responsive Design**: Works on desktop and mobile devices
- **Configuration**: Edit `config-mindmap.json` to change default layout

### Layout Types

Configure the mindmap layout in `config-mindmap.json`:

```json
{
  "mindmap": {
    "type": "spread"  // "spider", "spread", "tree", "tree-down", "tree-right"
  }
}
```

**Layout Types:**
- **spider**: Radial layout with central root (default)
- **spread**: Organic force-based layout with variable node repulsion based on hierarchy level, creating natural clustering and better space distribution
- **tree/tree-down**: Hierarchical tree flowing top-down
- **tree-right**: Hierarchical tree flowing left-right

## Link Previews

DevBrain supports document previews and inline custom-text previews without marker images or external content fetching.

### Creating Link Previews

#### Document Preview
Use a wiki link to another document. Hovering the rendered link shows the document's first paragraph and a Contents tab:

```markdown
[[DOCUMENT NAME]]
```

#### Custom Preview Text
Put custom preview text between a closing pair of `##` delimiters. Only the text inside `[[...]]` renders in the note:

```markdown
[[API]]##Application Programming Interface - a set of protocols and tools##
[[CSS]]##Cascading Style Sheets - used to style web pages##
[[Machine Learning]]##An AI approach that enables computers to learn from data##
```

Custom text takes precedence over document preview behavior. For example, if `API` is also the name of an existing document, the following renders the custom popover and does not open or preview that document:

```markdown
[[API]]##This custom explanation takes over##
```

The preview payload supports Markdown, HTML formatting, actual newlines, and literal `\n` line breaks:

```markdown
[[Existing Document]]##Test **Preview**
<b>Text</b>##
```

That popover renders “Preview” in bold, starts “Text” on a new line, and applies the `<b>` formatting. Executable and embedded HTML is removed.

### Link Preview Features

- **Automatic Detection**: Enhances rendered wiki links and custom-preview links
- **Document Context**: Shows another note's first paragraph and table of contents
- **Custom Preview Text**: Defines preview text directly using paired `##` delimiters
- **Custom Override**: Custom text takes precedence even when the label matches an existing document
- **Rich Preview Content**: Supports Markdown, formatting HTML, and actual or escaped newlines
- **Performance**: Caches document previews to avoid repeated local requests
- **Responsive Design**: Works on desktop and mobile devices with contextual positioning
- **Error Handling**: Shows a clear error when a referenced local document cannot be loaded

### How It Works

#### Document Preview
1. **Rendering**: Converts `[[DOCUMENT NAME]]` to the existing local-note URL
2. **Loading**: Resolves and fetches that document through the local note endpoint
3. **Display**: Shows the first prose paragraph and table of contents on hover

#### Custom Preview Text
1. **Rendering**: Converts `[[TEXT]]##preview##` to a non-navigating preview link
2. **Hiding**: Omits both `##` delimiters and their content from the rendered note
3. **Precedence**: Uses custom content instead of the local document preview when both could apply
4. **Display**: Renders the custom payload as Markdown/HTML in the popover on hover

### Server pipelines
My remote server has a script I can trigger from my local machine. I created a npm script called `deploy` that I can run locally.

When ran locally on Obsidian terminal or another local terminal, it pushes the curriculum changes to Github or Gitlab repository.

Then it'll open the secret PHP script on the remote server in your web-browser. For security, the remote script is authenticated with a passcode from the `deploy` script. The PHP script shows debug information on the web browser.

At the remote script, running as the user that had created the SSH key pair and shared the public key with Github or Gitlab, it pulls in and merges the changes forcefully to the remote server's curriculum. It's important that the same user that created the SSH key is the same one that pulled and merged (so root or non-root, and if non-root, which user). If you're getting hit with permission denied errors from Github/Gitlab when the remote server is pulling, for debugging purposes, the PHP script outputs the user, and then you can check that user's home directory's .ssh folder's public key's file contents against the Github/Gitlab's shared public key's contents.

In order for the server pipeline to work, I made sure there is good file permissions at SSH that allows the script uploaded by my FTP’s user’s group to have group write permissions to the folder the script write files to. If the script or the folder doesn’t have the same group ownership, I make sure they do by changing the group owners recursively on the folder with ``sudo chgrp -R GROUP FOLDER`.`` Finally, I made sure the owner group has write permission on the folder `sudo chmod -R g+w FOLDER`. In addition, since I occasionally connect remotely into SSH with root access, I add root to that group in case I might edit files on the fly during a SSH session (like vim, nano, emacs): `usermod -a -G GROUP root`

### Server Migrations

When migrated to new remote server, you can see debug information and know where to go from there. To display the debug information, at your curriculum, make a git commit, then push up to the cloud, then run npm run deploy  at your local development to connect to the php file at the remote server. Upon connecting there, the php will report remote server’s user, github/gitlab link it pulls and resets from.

See the user that was reported at the .php file. Make sure it’s not a root user and that the files on the server are owned by that user.

Go SSH into the remote terminal and run su USER  where USER is that non-root user. Check ownership of files and folders are of that non-root user.

Go into the brain’s curriculum/ folder and run to pull and reset:
git fetch origin; git reset --hard refs/remotes/origin/main

It could say dubious owner or directory. If it says that, it also gave you instructions to add as an exception

It could say “This key is not known by any other names.. are you sure you want to continue connecting..” say yes. If it is still denied, then you’ll have to pair SSH on your VPS to the gitlab/github.

If you have the repositories at different git repo services, you’ll have to test this for the different repos services. For example, my 3dbrain/curriculum, healthbrain/curriculum, bizbrain/curriculum, and homebrain/curriculum connects to Gitlab because I didn’t want git activity to show on my Github profile. I want only code related content at Github, so my devbrain/curriculum is on Github. You test for dubious owners/directories and denied / lack of SSH keys for a Github curriculum and for a Gitlab curriculum.

You also want to update the urls.json at the root of env/ and their template subfolders. This is because the url is used for “See what’s changed” and when sharing note link, and opening internal note mentions.

On the new server, set each brain's `.env` `DIR_SNIPPETS` to `curriculum/`. A copied Mac `.env` still has the Google Drive vault path, such as `DIR_SNIPPETS="/Users/wengffung/Library/CloudStorage/GoogleDrive-siphon880g@gmail.com/My Drive/_Obsidian MD/Document Vaults/Content-Published/Home/"`. Remote can just be `DIR_SNIPPETS="curriculum/"`. `npm run deploy` rebuilds the online cache with `node cache_data.js`, which reads `DIR_SNIPPETS` from `.env`.

### Local Development Migrations

If your computer or local development changed, or you downlaoded from my repo, the frontend needs to be adjusted to point to your local copy of curriculum. I've kept the inside curriculum/ and the frontend as two separate repos. You adjust this at env/template-WHICH_BRAIN/dir-snippets.php and where it detects the host is local:

```
if (strpos($host, 'localhost') !== false) {
    // When viewing app in localhots, render MD notes from Obsidian Vault
    $DIR_SNIPPETS = ""; // <-- Adjust here adding the abs path to your local curriculum copy
} elseif // ...
```

### Multiple brain notes on the same server

You can have `brains/brain1`, `brains/brain2`, `brains/brain3` then at the folder containing the brains (`brains/`), you can have a package.json:

```
  "scripts": {
    "pull-brains": "cd 3dbrain && npm run pull && npm run build-3dbrain; cd ../bizbrain && npm run pull && npm run build-bizbrain; cd ../devbrain && npm run pull  && npm run build-devbrain; cd ../healthbrain && npm run pull && npm run build-healthbrain; cd ../homebrain && npm run pull && npm run build-homebrain"
  }
```

Then whenever you need to update the brain code, make sure everything is pushed to your Github/Gitlab, and at your remote server or localhost `brains/`, run `npm run pull-brains`, which will run pull at every brain.

### Create a new brain brand of notes

Example: creating `homebrain` (Home Economics & Prepping), published at `homenotes.wengindustries.com`. For another brain, replace `<newbrain>` (the app folder, e.g. `homebrain`) and `<subdomain>` (the site subdomain, e.g. `homenotes`).

1. Copy `devbrain` as the new brain at `app/`:
   ```
   cd app
   cp -R devbrain homebrain        # cp -R devbrain <newbrain>
   ```
   The copy's `curriculum/` is still the viewer stub (`.gitignore` only). Notes live in a separate repo. Fill `curriculum/` using **Link the Obsidian vault notes and set up npm run deploy** below: init and push the Obsidian folder, clone that repo into the brain's `curriculum/`, then `npm run deploy`.
2. Upload `homebrain` (`<newbrain>`) online to `app/` on the server.
3. Ask Grok Bot, locally, at a codebase containing all the brains (like at `app/`):
   ```
   Look at all the brains like devbrain and the pull brains script. We need env/ setup done for homebrain. it's about home economics and prepping. Needs another theme
   ```
   This sets up `env/` for the new brain (its `env/templates-<newbrain>/` folder, the `build-<newbrain>` script, a fitting theme, and the `pull-brains` / `install-brains` scripts in `app/package.json`).
4. At `eco/` (a sibling of `app/`), create the subdomain vhost from another brain's vhost, like the one for `codernotes`:
   ```
   cd eco
   cp vhost.subdomain-brainnotes-codernotes.wengindustries.com-php.conf vhost.subdomain-brainnotes-homenotes.wengindustries.com-php.conf
   ```
   Then replace the text `codernotes` → `homenotes` and `devbrain` → `homebrain` (in general `<subdomain>` and `<newbrain>`). Afterwards the new file's `server_name` is `homenotes.wengindustries.com` and its `root` is `.../app/homebrain`.
5. At the main vhost (the `wengindustries.com` vhost on the server), make sure it includes/references the new conf file from the previous step, next to the other brain includes such as the one for `codernotes`:
   ```
   include /home/wengindustries/htdocs/wengindustries.com/eco/vhost.subdomain-brainnotes-codernotes.wengindustries.com-php.conf;
   include /home/wengindustries/htdocs/wengindustries.com/eco/vhost.subdomain-brainnotes-homenotes.wengindustries.com-php.conf;
   ```
6. At the main vhost, block direct access to `app/homebrain` (`app/<newbrain>`), where it's easier to scrape. Go to the main vhost and block it like the other brains are blocked:
   ```nginx
       location ^~ /app/homebrain/ {
           return 404;
       }
   ```
7. As root user in an SSH session, reload nginx:
   ```
   systemctl reload nginx
   ```
8. At Cloudflare, under the `wengindustries.com` domain, add a DNS record: CNAME `homenotes` (`<subdomain>`, not `homebrain`) → `wengindustries.com`, and make sure it's **Proxied** (orange cloud).

Now you're blocking direct access to the `app/` URL, getting bot protection, and blocking your IP from being sniffed for more scraping.

> To remember: *Think the brain is protected and the notes are published.*

### Link the Obsidian vault notes and set up npm run deploy

Copying `devbrain` leaves `curriculum/` empty of notes. The brain repo only keeps a stub there (`.gitignore`). Notes are a separate git repo. The viewer `.gitignore` ignores everything under `curriculum/` except that stub, so a notes clone does not show up in the viewer `git status`.

- **Localhost:** `env/dir-snippets.php` (copied from `env/templates-<newbrain>/dir-snippets.php` by `npm run build-<newbrain>`) points `$DIR_SNIPPETS` at the Obsidian vault folder when the host is `localhost`. The vault is `.../_Obsidian MD/Document Vaults/Content-Published/<Name>/`, for example `Content-Published/Home/` for `homebrain`, `Dev/` for `devbrain`, `3d/`, `Biz/`, and `Health/`. The Mac `.env` `DIR_SNIPPETS` is that same vault path, because local `npm run build-<newbrain>` runs `node cache_data.js`, which reads `DIR_SNIPPETS` from `.env`. Never commit `.env`.
- **Server `.env`:** after the copied brain is uploaded, `app/<newbrain>/.env` on the server still contains the Mac Google Drive path from localhost. Set `DIR_SNIPPETS="curriculum/"`. The other brains on the server already use that relative path. `npm run deploy` from the Obsidian folder opens the online `curriculum/server-update.php`, which rebuilds the cache with `npm run build-<newbrain>`. That rebuild runs `node cache_data.js`, which reads `DIR_SNIPPETS` from `.env`. With `curriculum/` in the server `.env`, the rebuild scans the cloned notes. With the Mac path still in the server `.env`, the rebuild scans that local path on the server.

Local `.env` can look like:

```
DIR_SNIPPETS="/Users/wengffung/Library/CloudStorage/GoogleDrive-siphon880g@gmail.com/My Drive/_Obsidian MD/Document Vaults/Content-Published/Home/"
```

Remote `.env` can just be:

```
DIR_SNIPPETS="curriculum/"
```

- **Brain `curriculum/`:** after the notes repo is pushed, clone it into the new brain folder, both locally and on the server. Online, that clone is refreshed by `server-update.php` and by `npm run pull`. Coding notes clone from GitHub; the other subjects clone from GitLab `Siphon880gl`.

Each vault notes folder is its own git repo (`git init -b main` inside the folder itself, because `Document Vaults/` has a parent git repo). Coding notes go on GitHub (`Siphon880gh/<newbrain>`). Other subjects go on GitLab (`Siphon880gl/<newbrain>`).

**Create the notes repo from the Obsidian folder.**

1. Create the notes folder in the vault, e.g. `Content-Published/Home/`.
2. Create a new empty repo on GitHub or GitLab for those notes (GitHub for coding notes, GitLab for the other subjects). Copy the repo's SSH clone URL, e.g. `git@gitlab.com:Siphon880gl/<newbrain>.git` or `git@github.com:Siphon880gh/<newbrain>.git`.
   **Tip:** allow force push on `main`. `npm run deploy` force-pushes, and the Obsidian vault is the authoritative source. GitLab usually protects `main` after the first push, so this setting may only appear then. On GitLab's newer interface: Settings → Repositories → Branch rules → View details on the target branch (e.g. `main`) → Allowed to force push. On older GitLab: Settings → Repository → Protected Branches → Allow force push. On GitHub, `main` can receive force pushes by default.
3. Copy `package.json`, `server-update.php`, and `.gitignore` from a sibling notes folder (e.g. `Content-Published/Health/`) into the new notes folder. Keep `.gitignore` as `**/.DS_Store` and `upload-obs-img.log`, and keep `(SUPERPRIVATE)` notes out of git.
4. In `package.json`, change the `browserMac`, `browserPC`, and `browserLinux` URLs to the new subdomain, e.g. `https://homenotes.wengindustries.com/curriculum/server-update.php?secret=<passcode>`. Keep the same passcode the server script expects, and don't commit or share it anywhere public.
5. In `server-update.php`, set `$npmBuildScript = "build-<newbrain>";` (e.g. `build-homebrain`).
6. Open a terminal in that Obsidian folder (right click the folder → Reveal in Finder → New Terminal at Folder). Init the repo, add the SSH URL as `origin`, then make the first commit and push:
   ```
   git init -b main
   git remote add origin git@gitlab.com:Siphon880gl/<newbrain>.git
   git add -A
   git commit -m "Initial notes"
   git push -u origin main
   ```
   Paste the SSH URL you copied in step 2 after `git remote add origin`. Use the GitHub SSH URL when the notes repo is on GitHub.

**Point localhost at the vault, then clone the notes into the brain codebase.**

7. In `env/templates-<newbrain>/dir-snippets.php`, set the `localhost` branch's `$DIR_SNIPPETS` to that vault folder's absolute path with a trailing slash, then run `npm run build-<newbrain>`.
8. Clone the notes repo into the new brain's `curriculum/`. The copied brain already has a stub `curriculum/` folder, so remove that stub first; `git clone` will not write into an existing folder. From `app/` locally:
   ```
   rm -rf homebrain/curriculum
   cd homebrain && git clone git@gitlab.com:Siphon880gl/homebrain.git curriculum
   ```
   Use the GitHub SSH URL when the notes repo is on GitHub. Do the same clone in `app/<newbrain>/` on the server. Make sure the clone user can SSH to GitHub or GitLab. After cloning as root on the server, `chown -R wengindustries:wengindustries curriculum`.
9. On the server, edit `app/<newbrain>/.env` and set `DIR_SNIPPETS="curriculum/"`. The uploaded `.env` still has the Mac Google Drive path from localhost, such as `DIR_SNIPPETS="/Users/wengffung/Library/CloudStorage/GoogleDrive-siphon880g@gmail.com/My Drive/_Obsidian MD/Document Vaults/Content-Published/Home/"`. Then run `npm run build-<newbrain>` so the site reads the cloned notes. `node cache_data.js` in that build reads `DIR_SNIPPETS` from `.env`.
10. Make sure to `npm run deploy`. Open a terminal in the Obsidian notes folder (right click the folder → Reveal in Finder → New Terminal at Folder) and run:
    ```
    npm run deploy
    ```
    That commits and pushes the notes, opens the online `curriculum/server-update.php`, and rebuilds the brain on the server. The rebuild runs `node cache_data.js`, which reads `DIR_SNIPPETS` from the server `.env`, so that value must be `curriculum/`.

After that first deploy, publish later note changes the same way: `npm run deploy` in the Obsidian folder.

The scripts in the vault `package.json`:
- `commit`: stages everything and commits with a message listing the changed file names
- `push` / `push:force`: pushes to `origin main` (normally / with `--force`)
- `browserMac` (or `browserPC`, `browserLinux`): opens the online `curriculum/server-update.php`, which pulls the notes on the server and rebuilds the brain
- `uploadDiffImages`: uploads changed Obsidian attachment images to the image host
- `deploy:cloud-safe`: `commit`, `push`, open the server update page, upload images
- `deploy:hard`: same, but force-pushes
- `deploy`: runs `deploy:hard`

To publish note changes, open a terminal in the Obsidian notes folder (in Obsidian: right click the folder → Reveal in Finder → New Terminal at Folder) and run:
```
npm run deploy
```

### Icon Attributions
- API icon on DevBrain is designed by:
<a href="https://www.vecteezy.com/vector-art/8328554-api-icon-style" class="text-underline font-size-sm" target="_blank">API Icon Style</a> by <a href="https://www.vecteezy.com/members/circlontech" class="text-underline font-size-sm">Circlon Tech</a> on <a href="https://www.vecteezy.com" class="text-underline font-size-sm">IconScout</a>
- Web Scraper icon on DevBrain is designed by:
<a href="https://iconscout.com/icons/online-scraper" class="text-underline font-size-sm" target="_blank">Online Scraper</a> by <a href="https://iconscout.com/contributors/Hopstarter" class="text-underline font-size-sm">Hopstarter</a> on <a href="https://iconscout.com" class="text-underline font-size-sm">IconScout</a>
