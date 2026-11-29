# PROPOSAL: ai-prompt-library

## What I am building

I wish my browser would offer to save my long prompts into a library I can search and sort by category when I am on ChatGPT, Claude, Perplexity, Gemini, ElevenLabs, or any other AI tool I turn it on for.

## Who it is for

People like me who run businesses where we use AI to build, create or optimize things. A good prompt can make a big difference, and it gets lost in old chats.

In my startup, Ivy Devs, we build websites and automations. When a prompt produces an amazing website or build, I want to keep it so I can reuse it, instead of digging through chat history or rewriting it from memory.

## Where it runs

It runs on these five sites from the moment it is installed:

| Site | Matches | Why |
|---|---|---|
| ChatGPT | `https://chatgpt.com/*` | Where I write most build prompts |
| Claude | `https://claude.ai/*` | Coding and writing prompts |
| Perplexity | `https://www.perplexity.ai/*` | Research prompts |
| Gemini | `https://gemini.google.com/*` | Image prompts (Nano Banana) |
| ElevenLabs | `https://elevenlabs.io/*` | Voice and audio prompts |

I use more AI tools than these five (website builders, video tools), and new ones come out all the time. So on any other site, I can click **Turn on for this site** in the popup. Chrome asks me to allow it for that one site, and only after I say yes does the extension run there. I can turn it off again from the popup.

It never runs on a site I have not chosen. The extension reads what I type in the prompt box, so it should not run anywhere I did not ask for.

## What the user does

1. Writes a prompt on one of the sites it runs on.
2. Once the prompt is longer than 50 words, a small "Save this prompt?" box appears in the bottom-right corner of the page, with category buttons and a **Save** button.
3. Picks a category and clicks **Save**, or ignores the box and keeps going. Short prompts, like a quick question, never trigger it.
4. Clicks the extension icon to open the popup: a drop-down list of saved prompts, newest first.
5. In the popup, searches by keyword, filters by category or date, and clicks a prompt to copy it.
6. In the popup, adds a new category by typing its name, or removes one, without changing any code.
7. On a site that is not on the list, clicks **Turn on for this site** in the popup and accepts Chrome's permission prompt.

## What it does with that

- Counts the words in the prompt box as I type and shows the save box only above 50 words.
- Saves the prompt text, the site it came from, the category and the date with `chrome.storage.local`.
- Checks that the prompt is not empty and not already saved.
- Sorts the list newest first and filters it by keyword, category and date.
- Keeps my categories in `chrome.storage.local`, so the save box and the popup both show the list I made.
- For a site I turn on, asks Chrome for permission for that one site, then starts the extension there.
- No model. Everything happens in the extension.

## Features

1. **Save prompt box** that appears on the page only for prompts over 50 words.
2. **Categories I can edit:** starts with Work, School, Creative, Ivy Devs builds, Class assignments, Job applications and Other. I can add or remove categories in the popup.
3. **Prompt library popup** listing saved prompts newest first, with the site and date on each.
4. **Search and filter** by keyword, category and date.
5. **Copy with one click** to reuse a prompt.
6. **Turn on for any site:** add a site from the popup, with Chrome asking my permission first.

## States and their tests

### Empty

The popup on a matching site before anything is saved shows "No prompts saved yet. Write a prompt over 50 words on ChatGPT, Claude, Perplexity, Gemini or ElevenLabs to save it."

**Test:** Install fresh, go to chatgpt.com, click the icon. I should see the empty message and no list.

### In use

The popup lists saved prompts newest first. Each shows the first lines of the prompt, its category, the site and the date. Search and the filters narrow the list as I type or pick.

**Test:** Save two prompts on claude.ai, one as Work and one as Creative. Open the popup: the newer one is on top. Type a word from only one of them: only that one shows. Pick Creative: only the Creative one shows. Click a prompt: "Copied" appears, and pasting gives the full prompt.

**Test (categories):** In the popup, add a category called "Prompts for clients". Write a long prompt on chatgpt.com: the new category is one of the buttons in the save box. Save a prompt in it, then filter by it in the popup: the prompt shows.

**Test (turn on a site):** Go to lovable.dev, open the popup, and click **Turn on for this site**. Chrome asks for permission; click Allow. Write a prompt over 50 words: the save box appears. Open the popup and click **Turn off for this site**, then refresh: the save box no longer appears.

### A page where it cannot run

On a site I have not turned on, no save box appears. The popup still opens and shows my saved prompts, with a note and a **Turn on for this site** button.

On pages Chrome does not let extensions change, such as `chrome://extensions`, the popup shows my saved prompts and the note "The extension cannot run on this page," with no button.

**Test:** Go to wikipedia.org and type in its search box: no save box. Click the icon: the popup shows the library, the note and the Turn on button. Open `chrome://extensions` and click the icon: the popup shows the library and "The extension cannot run on this page."

### Invalid input

It refuses an empty prompt and a prompt already saved. It also refuses an empty category name and a category that already exists.

**Test:** Type 50 words on chatgpt.com: no save box. Type one more: the box appears in the bottom-right corner. Save it, then click Save again without changing it: it says "Already saved" and the library still has one copy. Delete all the text: the box disappears, so an empty prompt cannot be saved.

**Test (categories):** In the popup, click Add with the name empty: it says "Type a name first." Add "work" when "Work" exists: it says "That category already exists."

**Test (permission):** On wikipedia.org, click Turn on for this site and click Deny in Chrome's prompt: the popup says "Not turned on," and no save box appears.

## What I do not know yet

- Whether the library should be a drop-down popup or its own web page. I'm starting with the drop-down popup because it is what an extension opens by default and it is enough for searching and copying.
- How to find the prompt box on each of the five sites, since each one builds its page differently.
- How to ask for permission on one site at a time, instead of asking for every website at install.
- What happens to saved prompts when I remove their category. My plan: they keep the old category name and still show under All categories.

---

# Version 2 (after the showcase submission)

Built on the `features` branch, so `main` stays as submitted.

## New features

1. **Edit and delete prompts.** Each prompt in the library has Edit (text, category, note) and Delete, which asks once more before deleting.
2. **Export and import.** Export downloads every prompt and category as a JSON file. Import reads one back and skips prompts already saved. This is my backup, since removing the extension erases its storage, and a way to share prompts with my team.
3. **Save any prompt with a shortcut.** Cmd+Shift+S (Ctrl+Shift+S on Windows) opens the save card for the prompt I am writing, even under 50 words.
4. **Use a prompt.** A Use button puts the saved prompt into the prompt box of the AI site in the current tab, replacing what is there.
5. **Save the result with the prompt.** The card has an optional note ("What did it make?"). The extension also keeps the link to the chat, updated once the site gives the new chat its own address.
6. **Favorites and most used.** A star pins a prompt to the top. Copy and Use count as a use, and the library can sort by most used.
7. **Side panel.** The library can open in Chrome's side panel, so it stays open beside the AI site while I work.

## New states and their tests

**In use (edit and delete):** Click Edit on a prompt, change a word and the category, click Save: the prompt shows the change. Click Delete: it asks "Delete?"; click again: the prompt is gone and the count drops by one.

**In use (export and import):** Click Export: a file named `ai-prompt-library-<date>.json` downloads. Delete one prompt, then Import that file: the deleted prompt comes back, and the message says how many were added and how many were already saved.

**Invalid input (import):** Import a file that is not a prompt library export (any other JSON or a text file): it says "That file is not a prompt library export." Nothing changes.

**In use (shortcut):** On chatgpt.com type a 10-word prompt and press Cmd+Shift+S: the save card appears. Save it: it is in the library.

**Invalid input (shortcut):** Press Cmd+Shift+S with an empty prompt box: the card says "Nothing to save."

**In use (Use):** On claude.ai open the library and click Use on a prompt: the prompt box now holds that prompt, and its use count goes up by one.

**Cannot run (Use):** On wikipedia.org click Use: it copies the prompt instead and says "Copied. Use works on the AI sites."

**In use (result):** On chatgpt.com in a new chat, write a long prompt, add the note "test note", save, then send it. In the library the prompt shows the note and an "Open chat" link that opens that chat.

**In use (favorites and most used):** Star a prompt: it moves to the top. Use another prompt twice and pick "Most used": that one is first after the starred ones.

**In use (side panel):** Click "Open side panel" in the popup: the library opens in the side panel and stays open while I click around the page. Saving a new prompt shows up in the panel without reopening it.
