// The popup: lists saved prompts newest first, with search and filters.
// Clicking a prompt copies it.

const SITES = ["chatgpt.com", "claude.ai", "www.perplexity.ai", "gemini.google.com", "elevenlabs.io"];

const list = document.getElementById("list");
const count = document.getElementById("count");
const search = document.getElementById("search");
const categoryFilter = document.getElementById("category");
const dateFilter = document.getElementById("date");
const empty = document.getElementById("empty");
const nomatch = document.getElementById("nomatch");
const note = document.getElementById("note");

let prompts = []; // every saved prompt, loaded once when the popup opens

// Turn an ISO date into something short like "Nov 29".
function shortDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// Does this prompt pass the search box and both filters?
function matches(p) {
  const words = search.value.trim().toLowerCase();
  if (words && !p.text.toLowerCase().includes(words)) return false;

  if (categoryFilter.value && p.category !== categoryFilter.value) return false;

  if (dateFilter.value) {
    const days = Number(dateFilter.value);
    const start = new Date();
    start.setHours(0, 0, 0, 0); // midnight today
    start.setDate(start.getDate() - (days - 1)); // "Today" = since midnight, "7 days" = since 6 days ago
    if (new Date(p.date) < start) return false;
  }
  return true;
}

// Draw the list. Uses textContent everywhere, so a prompt containing HTML shows as plain text.
function render() {
  list.textContent = ""; // clear the old list
  count.textContent = prompts.length + (prompts.length === 1 ? " prompt" : " prompts");

  const shown = prompts
    .filter(matches)
    .sort((a, b) => new Date(b.date) - new Date(a.date)); // newest first

  empty.hidden = prompts.length > 0;
  nomatch.hidden = prompts.length === 0 || shown.length > 0;

  for (const p of shown) {
    const item = document.createElement("li");
    item.title = "Click to copy";

    const text = document.createElement("p");
    text.className = "text";
    text.textContent = p.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = p.category;
    const where = document.createElement("span");
    where.textContent = p.site + " · " + shortDate(p.date);
    const copied = document.createElement("span");
    copied.className = "copied";
    meta.append(tag, where, copied);

    item.append(text, meta);
    item.addEventListener("click", () => copyPrompt(p.text, copied));
    list.appendChild(item);
  }
}

async function copyPrompt(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = "Copied";
  } catch (error) {
    label.textContent = "Could not copy";
  }
  setTimeout(() => (label.textContent = ""), 1500);
}

// If the current tab is not one of the five sites, show the note.
// Chrome only tells us the tab's address on sites the extension runs on,
// so a missing address also means "not one of the five".
async function checkTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const host = tab && tab.url ? new URL(tab.url).hostname : "";
    note.hidden = SITES.includes(host);
  } catch (error) {
    note.hidden = false;
  }
}

async function start() {
  try {
    const stored = await chrome.storage.local.get({ prompts: [] });
    prompts = stored.prompts;
  } catch (error) {
    prompts = [];
  }
  render();
  checkTab();
}

search.addEventListener("input", render);
categoryFilter.addEventListener("change", render);
dateFilter.addEventListener("change", render);

start();
