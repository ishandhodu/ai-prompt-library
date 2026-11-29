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

<!-- TODO: run every test in PROPOSAL.md on a copy installed from the ZIP, and write what happened. -->

## User test

<!-- TODO: who tried it, what they tried, where they got stuck, what changed, and a link to that commit. -->

## The required question

<!-- TODO: one piece of AI output you did not accept as-is: what it gave you, what you changed, how you knew, and the commit. -->
