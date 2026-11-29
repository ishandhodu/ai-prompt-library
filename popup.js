// The popup: lists saved prompts newest first, with search and filters.
// Clicking a prompt copies it. You can also edit categories here, and turn the
// extension on or off for the site in the current tab.
// shared.js loads first, so DEFAULT_CATEGORIES, BUILT_IN_SITES and loadCategories() are available.

const list = document.getElementById("list");
const count = document.getElementById("count");
const search = document.getElementById("search");
const categoryFilter = document.getElementById("category");
const dateFilter = document.getElementById("date");
const empty = document.getElementById("empty");
const nomatch = document.getElementById("nomatch");

let prompts = []; // every saved prompt, loaded once when the popup opens
let categories = []; // your category list

// ---------- The prompt list ----------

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

// ---------- Categories ----------

const categoryList = document.getElementById("categoryList");
const addForm = document.getElementById("addForm");
const newCategory = document.getElementById("newCategory");
const categoryMsg = document.getElementById("categoryMsg");

// Fill the category filter and the "Edit categories" list from your categories.
function drawCategories() {
  const picked = categoryFilter.value;
  categoryFilter.textContent = "";
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "All categories";
  categoryFilter.appendChild(all);
  for (const name of categories) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categoryFilter.appendChild(option);
  }
  categoryFilter.value = categories.includes(picked) ? picked : "";

  categoryList.textContent = "";
  for (const name of categories) {
    const chip = document.createElement("span");
    chip.className = "cat";
    chip.textContent = name;
    const remove = document.createElement("button");
    remove.textContent = "×";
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
  event.preventDefault(); // stop the form from reloading the popup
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

// ---------- The site in the current tab ----------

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

async function start() {
  try {
    const stored = await chrome.storage.local.get({ prompts: [] });
    prompts = stored.prompts;
  } catch (error) {
    prompts = [];
  }
  categories = await loadCategories();
  drawCategories();
  render();
  checkTab();
}

search.addEventListener("input", render);
categoryFilter.addEventListener("change", render);
dateFilter.addEventListener("change", render);

start();
