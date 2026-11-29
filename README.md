# AI Prompt Library

> I wish my browser would offer to save my long prompts into a library I can search and sort by category when I am on ChatGPT, Claude, Perplexity, Gemini, ElevenLabs, or any other AI tool I turn it on for.

A Chrome extension for people who use AI to build things, like me at my startup, Ivy Devs. When a prompt you are writing passes 50 words, a small card offers to save it with a category. The popup holds your library: newest first, searchable, filterable by category and date, and one click copies a prompt back out.

**Live page:** https://ishandhodu.github.io/ai-prompt-library/

**Built for:** Ishan Dhodapkar (me), for saving the prompts that produced our best website and automation builds at Ivy Devs.

## What it does

- **Save card:** on a supported site, once your prompt is over 50 words, a "Save this prompt?" card appears in the bottom-right corner. Pick a category and click Save prompt. Short prompts never trigger it.
- **Library popup:** click the robot icon to see every saved prompt, newest first, with its category, site and date. Search by keyword, filter by category and date, and click a prompt to copy it.
- **Your own categories:** starts with Work, School, Creative, Ivy Devs builds, Class assignments, Job applications and Other. Add or remove categories in the popup under Edit categories.
- **Any AI site you choose:** on a site that is not built in, click **Turn on for this site** in the popup. Chrome asks your permission for that one site first.
- It refuses an empty prompt, a prompt already saved, an empty category name and a category that already exists.
- No model, no server, no account. Prompts stay in your browser (`chrome.storage.local`).

## Where it runs, and why

| Pages | Why |
|---|---|
| `https://chatgpt.com/*` | Where I write most build prompts |
| `https://claude.ai/*` | Coding and writing prompts |
| `https://www.perplexity.ai/*` | Research prompts |
| `https://gemini.google.com/*` | Image prompts (Nano Banana) |
| `https://elevenlabs.io/*` | Voice and audio prompts |
| Any other `https://` site, **only after you turn it on** | New AI tools (website builders, video tools) come out all the time |

The extension reads what you type in the prompt box, so it runs only on these five sites plus any site you turn on yourself. It never runs anywhere else.

## Permissions, and why

| Permission | Why |
|---|---|
| `storage` | Saves your prompts and categories in your browser |
| `activeTab` | Lets the popup see which site the current tab is on when you click the icon, to show Turn on / Turn off |
| `scripting` | Starts the save card on a site after you turn it on |
| `optional_host_permissions: https://*/*` | Grants nothing at install. It only lets the extension **ask** Chrome for one site at a time when you click Turn on for this site |

## Install

1. On this repo's page, click **Code**, then **Download ZIP**.
2. Unzip it.
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and pick the unzipped folder that holds `manifest.json`.
6. Optional: click the puzzle-piece icon in the toolbar and pin **AI Prompt Library**.

## Files

| File | What it does |
|---|---|
| `manifest.json` | Manifest V3: the sites, permissions, icons and popup |
| `content.js` | Runs on the AI sites: counts words in the prompt box, shows the save card, saves prompts |
| `shared.js` | Default categories and built-in sites, used by the card and the popup |
| `popup.html`, `popup.css`, `popup.js` | The library popup: list, search, filters, categories, turn on / off for a site |
| `background.js` | Starts or stops the save card on a site when you turn it on or off |
| `icons/` | The robot icon at 16, 32, 48 and 128 px |
| `index.html` | The live page |
| `PROPOSAL.md` | The plan, written before any code |
| `AGENTS.md` | Rules for the AI agent |

## Tests

Every test from [PROPOSAL.md](PROPOSAL.md), run on a copy installed from the ZIP the way the Install steps say, after removing the copy I built from.

| State | Test | What happened |
|---|---|---|
| Empty | Install fresh, go to chatgpt.com, click the icon. | Passed. The popup showed "No prompts saved yet…" and no list. |
| In use | Save two prompts on claude.ai, one as Work and one as Creative. Open the popup, search a word from only one, filter by Creative, click a prompt. | Passed. Newer prompt on top; search and the Creative filter each left one prompt; clicking showed "Copied" and pasting gave the full prompt. |
| In use (categories) | Add "Prompts for clients" in the popup, write a long prompt on chatgpt.com, save in it, filter by it. | Passed. The new category showed as a button in the save card, and the filter found the prompt. |
| In use (turn on a site) | On lovable.dev, click Turn on for this site and Allow. Write a long prompt. Turn it off and refresh. | Passed. The card appeared after allowing, and was gone after turning off and refreshing. |
| Cannot run | Type in wikipedia.org's search box, then click the icon. Click the icon on `chrome://extensions`. | Passed. No card on Wikipedia; the popup showed the library, the note and Turn on. On `chrome://extensions` it showed "The extension cannot run on this page." |
| Invalid input | On chatgpt.com type 50 words, then one more. Save, then Save again. Delete all the text. | Passed. No card at 50, card at 51; second Save said "Already saved" and the library had one copy; the card disappeared with the text. |
| Invalid input (categories) | Click Add with an empty name, then add "work". | Passed. "Type a name first." then "That category already exists." |
| Invalid input (permission) | On wikipedia.org, click Turn on for this site, then Deny. | Passed. The popup said "Not turned on," and no card appeared. |

## User test

**Who:** Viraj Shah, my teammate at Ivy Devs, on their own laptop, installed from this repo's ZIP while I watched without helping.

**What they tried:** installed the extension, wrote a long build prompt on ChatGPT, saved it, and found it again in the popup.

**Where they got stuck:** after writing a long prompt, the save card took several seconds (up to about 10) to appear, and they were not sure where on the page it would show up.

**What I changed:** the card now shows within a couple of seconds. The script starts as soon as the page opens instead of after it finishes loading, and the card is attached to the page's `<html>` element instead of `<body>`, because ChatGPT redraws `<body>` after loading and was throwing the card out until the next keystroke.

**Commit:** [8636ebb](https://github.com/ishandhodu/ai-prompt-library/commit/8636ebb)

## The required question

> Pick one piece of AI output you did not accept as-is. What did it give you, what did you change, and how did you know it needed changing?

**What it gave me:** the agent's first version of `content.js` found the prompt box by checking only the element that had the cursor (`document.activeElement`). It worked on ChatGPT, so it looked finished.

**How I knew it needed changing:** I didn't stop at ChatGPT. I ran the same test on Claude, writing a prompt over 50 words, and the save card never appeared. The point of the extension is to work on every AI tool I use, so working on one site was not enough.

**What I changed:** I had the agent change how the script finds the prompt box. The new `findTypingBox` in `content.js` still checks the element with the cursor first, then looks inside shadow roots, then falls back to the element the typing came from. After that, the card appeared on Claude, and I checked ChatGPT again to make sure it still worked there.

**Commit:** [c72193d](https://github.com/ishandhodu/ai-prompt-library/commit/c72193d)
