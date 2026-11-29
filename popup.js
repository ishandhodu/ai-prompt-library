// The library. The same page runs as the popup (click the icon) and as the side panel.
// Lists saved prompts (favorites first, then newest or most used), with search and filters.
// Each prompt can be used, copied, starred, edited or deleted. You can also edit categories,
// back up the library, and turn the extension on or off for the site in the current tab.
// shared.js loads first, so DEFAULT_CATEGORIES, BUILT_IN_SITES and loadCategories() are available.

const list = document.getElementById("list");
const count = document.getElementById("count");
const search = document.getElementById("search");
const categoryFilter = document.getElementById("category");
const dateFilter = document.getElementById("date");
const sortMenu = document.getElementById("sort");
const empty = document.getElementById("empty");
const nomatch = document.getElementById("nomatch");

let prompts = []; // every saved prompt
let categories = []; // your category list
let editingId = null; // the prompt being edited, if any

// Is this page the popup? If not, it is the side panel.
const isPopup = chrome.extension.getViews({ type: "popup" }).includes(window);
document.body.classList.toggle("panel", !isPopup);

// Save the prompt list. The other open library (popup or panel) hears the change.
async function savePrompts() {
  try {
    await chrome.storage.local.set({ prompts: prompts });
  } catch (error) {
    console.log("[AI Prompt Library] could not save:", error);
  }
}

// The list can be reloaded while the page is open, so always change the current copy
// of a prompt, found by its id.
function current(p) {
  return prompts.find((x) => x.id === p.id) || p;
}

// ---------- The prompt list ----------

// Turn an ISO date into something short like "Nov 29".
function shortDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// Does this prompt pass the search box and both filters?
function matches(p) {
  const words = search.value.trim().toLowerCase();
  const haystack = (p.text + " " + (p.note || "")).toLowerCase();
  if (words && !haystack.includes(words)) return false;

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

// Favorites first. Then newest first, or most used first.
function compare(a, b) {
  if (!!b.favorite !== !!a.favorite) return b.favorite ? 1 : -1;
  if (sortMenu.value === "used" && (b.uses || 0) !== (a.uses || 0)) return (b.uses || 0) - (a.uses || 0);
  return new Date(b.date) - new Date(a.date);
}

// Small helper: make an element with a class and some text (always as plain text).
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// Draw the list. Uses textContent everywhere, so a prompt containing HTML shows as plain text.
function render() {
  list.textContent = "";
  count.textContent = prompts.length + (prompts.length === 1 ? " prompt" : " prompts");

  const shown = prompts.filter(matches).sort(compare);
  empty.hidden = prompts.length > 0;
  nomatch.hidden = prompts.length === 0 || shown.length > 0;

  for (const p of shown) {
    list.appendChild(p.id === editingId ? drawEditor(p) : drawPrompt(p));
  }
}

// One prompt in the list.
function drawPrompt(p) {
  const item = make("li");

  const top = make("div", "top");
  const text = make("p", "text", p.text);
  text.title = "Click to show all";
  text.addEventListener("click", () => text.classList.toggle("open"));
  const star = make("button", "star" + (p.favorite ? " on" : ""), p.favorite ? "★" : "☆");
  star.title = p.favorite ? "Remove from favorites" : "Add to favorites";
  star.addEventListener("click", () => {
    p = current(p);
    p.favorite = !p.favorite;
    savePrompts();
    render();
  });
  top.append(text, star);
  item.appendChild(top);

  if (p.note) item.appendChild(make("p", "noteText", p.note));

  const meta = make("div", "meta");
  const tag = make("span", "tag", p.category);
  paintCategory(tag, p.category);
  meta.append(tag);
  const uses = p.uses ? " · used " + p.uses + "×" : "";
  meta.append(make("span", "", p.site + " · " + shortDate(p.date) + uses));
  item.appendChild(meta);

  const actions = make("div", "actions");
  const status = make("span", "status");

  const useButton = make("button", "primary", "Use");
  useButton.title = "Put this prompt into the prompt box on this page";
  useButton.addEventListener("click", () => usePrompt(p, status));

  const copyButton = make("button", "", "Copy");
  copyButton.addEventListener("click", () => copyPrompt(p, status));

  actions.append(useButton, copyButton);

  // Only links to web pages, so a bad link in an imported file cannot run code.
  if (p.url && /^https?:\/\//.test(p.url)) {
    const open = make("a", "", "Open chat ↗");
    open.href = p.url;
    open.target = "_blank";
    open.rel = "noopener";
    actions.append(open);
  }

  const editButton = make("button", "", "Edit");
  editButton.addEventListener("click", () => {
    editingId = p.id;
    render();
  });

  // Delete asks once more: the first click changes the button, the second deletes.
  const deleteButton = make("button", "danger", "Delete");
  deleteButton.addEventListener("click", () => {
    if (deleteButton.textContent === "Delete") {
      deleteButton.textContent = "Delete?";
      setTimeout(() => (deleteButton.textContent = "Delete"), 3000);
      return;
    }
    prompts = prompts.filter((x) => x.id !== p.id);
    savePrompts();
    render();
  });

  actions.append(editButton, deleteButton, status);
  item.appendChild(actions);
  return item;
}

// The same prompt in edit mode: text, category and note, with Save and Cancel.
function drawEditor(p) {
  const item = make("li", "editing");

  const textBox = make("textarea");
  textBox.value = p.text;
  textBox.rows = 6;

  const categoryMenu = make("select");
  const names = categories.includes(p.category) ? categories : [p.category, ...categories];
  for (const name of names) {
    const option = make("option", "", name);
    option.value = name;
    categoryMenu.appendChild(option);
  }
  categoryMenu.value = p.category;

  const noteBox = make("input");
  noteBox.placeholder = "What did it make? (optional)";
  noteBox.maxLength = 200;
  noteBox.value = p.note || "";

  const msg = make("p", "msg");
  const actions = make("div", "actions");
  const saveButton = make("button", "primary", "Save");
  const cancelButton = make("button", "", "Cancel");

  saveButton.addEventListener("click", () => {
    const text = textBox.value.trim();
    // Same rules as saving from the page: not empty, and not a copy of another prompt.
    if (!text) {
      msg.textContent = "Nothing to save.";
      return;
    }
    if (prompts.some((x) => x.id !== p.id && x.text === text)) {
      msg.textContent = "Already saved.";
      return;
    }
    p = current(p);
    p.text = text;
    p.category = categoryMenu.value;
    p.note = noteBox.value.trim();
    editingId = null;
    savePrompts();
    render();
  });
  cancelButton.addEventListener("click", () => {
    editingId = null;
    render();
  });

  actions.append(saveButton, cancelButton);
  item.append(textBox, categoryMenu, noteBox, actions, msg);
  return item;
}

// Count one use of a prompt (Copy or Use).
function countUse(p) {
  p = current(p);
  p.uses = (p.uses || 0) + 1;
  savePrompts();
}

async function copyPrompt(p, status) {
  try {
    await navigator.clipboard.writeText(p.text);
    status.textContent = "Copied";
    countUse(p);
  } catch (error) {
    status.textContent = "Could not copy";
  }
}

// Ask the page in the current tab to put the prompt into its prompt box.
// If the extension is not running on that page, copy the prompt instead.
async function usePrompt(p, status) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const result = await chrome.tabs.sendMessage(tab.id, { type: "insert", text: p.text });
    if (!result || !result.ok) throw new Error("no prompt box");
    countUse(p);
    if (isPopup) {
      window.close(); // close the popup so you are back on the page, ready to send
    } else {
      status.textContent = "Added to the prompt box";
    }
  } catch (error) {
    try {
      await navigator.clipboard.writeText(p.text);
      countUse(p);
      status.textContent = "Copied. Use works on the AI sites.";
    } catch (copyError) {
      status.textContent = "Use works on the AI sites.";
    }
  }
}

// ---------- Categories ----------

const categoryList = document.getElementById("categoryList");
const addForm = document.getElementById("addForm");
const newCategory = document.getElementById("newCategory");
const categoryMsg = document.getElementById("categoryMsg");

// Fill the category filter and the "Edit categories" list from your categories.
function drawCategories() {
  const picked = categoryFilter.value;
  categoryFilter.textContent = "";
  const all = make("option", "", "All categories");
  all.value = "";
  categoryFilter.appendChild(all);
  for (const name of categories) {
    const option = make("option", "", name);
    option.value = name;
    categoryFilter.appendChild(option);
  }
  categoryFilter.value = categories.includes(picked) ? picked : "";

  categoryList.textContent = "";
  for (const name of categories) {
    const chip = make("span", "cat", name);
    paintCategory(chip, name);
    const remove = make("button", "", "×");
    remove.title = "Remove " + name;
    remove.addEventListener("click", () => removeCategory(name));
    chip.appendChild(remove);
    categoryList.appendChild(chip);
  }
}

// Save the list. The save card on open pages hears the change and updates its buttons.
async function saveCategories() {
  try {
    await chrome.storage.local.set({ categories: categories });
  } catch (error) {
    categoryMsg.textContent = "Could not save categories.";
  }
  drawCategories();
  render();
}

addForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the form from reloading the page
  const name = newCategory.value.trim();

  // Refuse an empty name or one that already exists (ignoring capital letters).
  if (!name) {
    categoryMsg.textContent = "Type a name first.";
    return;
  }
  if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
    categoryMsg.textContent = "That category already exists.";
    return;
  }

  categories.push(name);
  newCategory.value = "";
  categoryMsg.textContent = "Added " + name + ".";
  saveCategories();
});

function removeCategory(name) {
  if (categories.length === 1) {
    categoryMsg.textContent = "Keep at least one category.";
    return;
  }
  // Saved prompts keep this category name; they still show under All categories.
  categories = categories.filter((c) => c !== name);
  categoryMsg.textContent = "Removed " + name + ".";
  saveCategories();
}

// ---------- Backup: export and import ----------

const exportButton = document.getElementById("exportButton");
const importButton = document.getElementById("importButton");
const importFile = document.getElementById("importFile");
const backupMsg = document.getElementById("backupMsg");

// Download every prompt and category as one JSON file.
exportButton.addEventListener("click", () => {
  const data = {
    app: "ai-prompt-library",
    exportedAt: new Date().toISOString(),
    categories: categories,
    prompts: prompts,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "ai-prompt-library-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  URL.revokeObjectURL(link.href);
  backupMsg.textContent = "Exported " + prompts.length + " prompts.";
});

// Picking a file closes the popup in Chrome, so import happens in the side panel.
importButton.addEventListener("click", () => {
  if (isPopup) {
    openSidePanel();
    return;
  }
  importFile.click();
});

importFile.addEventListener("change", async () => {
  const file = importFile.files[0];
  importFile.value = ""; // so picking the same file again still works
  if (!file) return;

  let data;
  try {
    data = JSON.parse(await file.text());
  } catch (error) {
    data = null;
  }
  // Only accept a file this extension exported.
  if (!data || data.app !== "ai-prompt-library" || !Array.isArray(data.prompts)) {
    backupMsg.textContent = "That file is not a prompt library export.";
    return;
  }

  let added = 0;
  let skipped = 0;
  for (const raw of data.prompts) {
    const text = typeof raw.text === "string" ? raw.text.trim() : "";
    if (!text) continue;
    if (prompts.some((p) => p.text === text)) {
      skipped++;
      continue;
    }
    // Rebuild each prompt from known fields only, with safe defaults.
    let id = Number(raw.id) || Date.now();
    while (prompts.some((p) => p.id === id)) id++;
    const date = isNaN(new Date(raw.date)) ? new Date().toISOString() : new Date(raw.date).toISOString();
    prompts.push({
      id: id,
      text: text,
      category: typeof raw.category === "string" && raw.category ? raw.category : "Other",
      site: typeof raw.site === "string" ? raw.site : "",
      date: date,
      note: typeof raw.note === "string" ? raw.note : "",
      url: typeof raw.url === "string" && /^https?:\/\//.test(raw.url) ? raw.url : "",
      favorite: raw.favorite === true,
      uses: Number(raw.uses) > 0 ? Math.floor(Number(raw.uses)) : 0,
    });
    added++;
  }

  // Add any categories from the file that you do not have yet.
  for (const name of Array.isArray(data.categories) ? data.categories : []) {
    if (typeof name === "string" && name.trim() && !categories.some((c) => c.toLowerCase() === name.trim().toLowerCase())) {
      categories.push(name.trim());
    }
  }

  await savePrompts();
  await saveCategories();
  backupMsg.textContent = "Added " + added + " prompts. " + skipped + " were already saved.";
});

// ---------- Side panel ----------

const openPanel = document.getElementById("openPanel");
let windowId = null; // looked up when the popup opens, so the click can open the panel at once

async function openSidePanel() {
  try {
    await chrome.sidePanel.open({ windowId: windowId });
    window.close();
  } catch (error) {
    backupMsg.textContent = "Could not open the side panel.";
  }
}
openPanel.addEventListener("click", openSidePanel);
openPanel.hidden = !isPopup;

// ---------- The site in the current tab (popup only) ----------

const site = document.getElementById("site");
const siteText = document.getElementById("siteText");
const siteButton = document.getElementById("siteButton");

// Show whether the extension runs on this tab's site, with a button to turn it on or off.
// "activeTab" lets the popup read this tab's address when you click the icon.
async function checkTab() {
  siteButton.hidden = true;
  siteButton.onclick = null;
  site.hidden = false;

  let url = null;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    windowId = tab ? tab.windowId : null;
    url = tab && tab.url ? new URL(tab.url) : null;
  } catch (error) {
    url = null;
  }

  // chrome:// pages, the Web Store, new tab pages and plain http: Chrome will not let us run there.
  if (!url || url.protocol !== "https:" || url.hostname === "chromewebstore.google.com") {
    siteText.textContent = "The extension cannot run on this page.";
    return;
  }

  // One of the five built-in sites: nothing to show.
  if (BUILT_IN_SITES.includes(url.hostname)) {
    site.hidden = true;
    return;
  }

  const pattern = "https://" + url.hostname + "/*";
  let on = false;
  try {
    on = await chrome.permissions.contains({ origins: [pattern] });
  } catch (error) {
    on = false;
  }

  if (on) {
    siteText.textContent = "On for " + url.hostname + ".";
    siteButton.textContent = "Turn off for this site";
    siteButton.onclick = async () => {
      try {
        await chrome.permissions.remove({ origins: [pattern] });
        siteText.textContent = "Turned off. Refresh the page to remove the save box.";
        siteButton.hidden = true;
      } catch (error) {
        siteText.textContent = "Could not turn it off.";
      }
    };
  } else {
    siteText.textContent = "Not on for " + url.hostname + ".";
    siteButton.textContent = "Turn on for this site";
    siteButton.onclick = async () => {
      try {
        // Chrome shows its own prompt. background.js starts the save card once you allow it.
        const granted = await chrome.permissions.request({ origins: [pattern] });
        if (granted) {
          checkTab();
        } else {
          siteText.textContent = "Not turned on.";
        }
      } catch (error) {
        siteText.textContent = "Not turned on.";
      }
    };
  }
  siteButton.hidden = false;
}

// ---------- Start ----------

async function loadPrompts() {
  try {
    const stored = await chrome.storage.local.get({ prompts: [] });
    prompts = stored.prompts;
  } catch (error) {
    prompts = [];
  }
}

// When prompts are saved from a page, or changed in the other library, redraw.
// Skip while you are editing, so your typing is not thrown away.
chrome.storage.onChanged.addListener(async (changes) => {
  if (changes.categories) {
    categories = changes.categories.newValue || DEFAULT_CATEGORIES;
    drawCategories();
  }
  if (changes.prompts && editingId === null) {
    const newList = changes.prompts.newValue || [];
    // Our own saves come back here too; skip those, so messages like "Copied" stay on screen.
    if (JSON.stringify(newList) === JSON.stringify(prompts)) return;
    prompts = newList;
    render();
  }
});

async function start() {
  await loadPrompts();
  categories = await loadCategories();
  drawCategories();
  render();
  if (isPopup) checkTab();
}

search.addEventListener("input", render);
categoryFilter.addEventListener("change", render);
dateFilter.addEventListener("change", render);
sortMenu.addEventListener("change", render);

start();
