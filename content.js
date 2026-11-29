// Runs on the five AI sites in manifest.json, and on any site you turn on from the popup.
// shared.js loads first, so DEFAULT_CATEGORIES and loadCategories() are available here.
// Watches the box you type in. Once a prompt is over 50 words (or when you press the
// shortcut), it shows a "Save this prompt?" card. Saving stores the prompt in
// chrome.storage.local. It also puts a saved prompt into the prompt box when you click
// Use in the library.

const MIN_WORDS = 50; // the card appears when a prompt has MORE than this many words

// Count words: split the text on runs of spaces or line breaks, ignore empty pieces.
function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Get the text out of a typing box.
// Some sites use a <textarea> (text is in .value), others use an editable <div> (text is in .innerText).
function getText(box) {
  if (box.tagName === "TEXTAREA" || box.tagName === "INPUT") {
    return box.value;
  }
  return box.innerText;
}

// Is this element a box you can type in?
function isTypingBox(el) {
  return el && (el.tagName === "TEXTAREA" || el.isContentEditable);
}

// ---------- The "Save this prompt?" card ----------

// The card lives inside a "shadow root": a walled-off part of the page.
// The site's CSS cannot change how our card looks, and our CSS cannot break the site.
const host = document.createElement("div");
const shadow = host.attachShadow({ mode: "open" });

const style = document.createElement("style");
style.textContent = `
  :host { all: initial; }
  .card {
    --bg: #ffffff; --text: #000; --secondary: #8e8e93; --line: #e5e5ea;
    --fill: rgba(120,120,128,.12); --fill-hover: rgba(120,120,128,.2);
    --strong: #000; --on-strong: #fff; --accent: #007aff; --ok: #34c759; --danger: #ff3b30;
    position: fixed; right: 20px; bottom: 110px; z-index: 2147483647;
    width: 290px; box-sizing: border-box; padding: 14px;
    background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: 16px;
    box-shadow: 0 12px 32px rgba(0,0,0,.14), 0 2px 6px rgba(0,0,0,.06);
    font: 14px/1.4 -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    animation: pop .18s ease-out;
  }
  @keyframes pop { from { opacity: 0; transform: translateY(8px) scale(.98); } }
  .head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
  .head img { width: 34px; height: 34px; border-radius: 9px; background: #fff; padding: 3px; box-sizing: border-box; box-shadow: 0 0 0 1px var(--line); }
  .head .text { flex: 1; min-width: 0; }
  .title { font-weight: 700; font-size: 14px; }
  .meta { font-size: 12px; color: var(--secondary); }
  .x { border: 0; background: var(--fill); color: var(--secondary); width: 24px; height: 24px; border-radius: 50%; font-size: 15px; line-height: 1; cursor: pointer; padding: 0; }
  .x:hover { background: var(--fill-hover); color: var(--text); }
  .label { font-size: 12px; color: var(--secondary); margin-bottom: 6px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .chip {
    border: 0; background: var(--fill); color: var(--text); border-radius: 999px;
    padding: 5px 11px; font: inherit; font-size: 12px; font-weight: 500; cursor: pointer;
  }
  .chip:hover { background: var(--fill-hover); }
  .chip.on { background: var(--tint-bg); color: var(--tint); box-shadow: inset 0 0 0 1.5px var(--tint); font-weight: 600; }
  .note {
    width: 100%; box-sizing: border-box; margin: 0 0 12px; padding: 8px 10px;
    border: 1px solid transparent; border-radius: 10px; background: var(--fill); color: var(--text);
    font: inherit; font-size: 13px;
  }
  .note::placeholder { color: var(--secondary); }
  .note:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px rgba(0,122,255,.18); }
  .row { display: flex; gap: 8px; }
  .save {
    flex: 1; border: 0; border-radius: 10px; padding: 9px 12px; cursor: pointer;
    background: var(--strong); color: var(--on-strong); font: inherit; font-weight: 600;
  }
  .save:hover { opacity: .85; }
  .save.done { background: var(--ok); color: #fff; }
  .later { border: 0; background: none; color: var(--accent); font: inherit; cursor: pointer; padding: 9px 10px; border-radius: 10px; }
  .later:hover { opacity: .7; }
  .msg { font-size: 12px; margin-top: 8px; min-height: 16px; color: var(--danger); }
  .msg.ok { color: var(--ok); }

  @media (prefers-color-scheme: dark) {
    .card {
      --bg: #1c1c1e; --text: #fff; --line: #38383a;
      --fill: rgba(120,120,128,.24); --fill-hover: rgba(120,120,128,.36);
      --strong: #fff; --on-strong: #000; --accent: #0a84ff; --ok: #30d158; --danger: #ff453a;
      box-shadow: 0 12px 32px rgba(0,0,0,.6);
    }
    .chip.on { color: var(--tint-dark); box-shadow: inset 0 0 0 1.5px var(--tint-dark); }
    .note:focus { box-shadow: 0 0 0 3px rgba(10,132,255,.3); }
  }
`;

// Small helper: make an element with a class and some text.
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

const card = make("div", "card");

const head = make("div", "head");
const icon = document.createElement("img");
icon.src = chrome.runtime.getURL("icons/icon-48.png");
icon.alt = "";
const headText = make("div", "text");
const title = make("div", "title", "Save this prompt?");
const meta = make("div", "meta");
headText.append(title, meta);
const closeButton = make("button", "x", "×");
closeButton.title = "Not now";
head.append(icon, headText, closeButton);

const label = make("div", "label", "Category");
const chips = make("div", "chips");
let category = DEFAULT_CATEGORIES[0]; // the category picked right now

// Draw one button per category. Called at the start and whenever you edit categories in the popup.
function drawChips(names) {
  if (!names.includes(category)) category = names[0];
  chips.textContent = "";
  for (const name of names) {
    const chip = make("button", "chip", name);
    paintCategory(chip, name);
    if (name === category) chip.classList.add("on");
    chip.addEventListener("click", () => {
      category = name;
      for (const c of chips.children) c.classList.toggle("on", c === chip);
    });
    chips.appendChild(chip);
  }
}
drawChips(DEFAULT_CATEGORIES);
loadCategories().then(drawChips);

// When you add or remove a category in the popup, update the buttons right away.
chrome.storage.onChanged.addListener((changes) => {
  if (changes.categories) drawChips(changes.categories.newValue || DEFAULT_CATEGORIES);
});

// Optional note about what the prompt made, saved with it.
const noteInput = document.createElement("input");
noteInput.className = "note";
noteInput.placeholder = "What did it make? (optional)";
noteInput.maxLength = 200;

const row = make("div", "row");
const saveButton = make("button", "save", "Save prompt");
const laterButton = make("button", "later", "Not now");
row.append(saveButton, laterButton);

const message = make("div", "msg");

card.append(head, label, chips, noteInput, row, message);
shadow.append(style, card);

// Keep keystrokes in the note box to ourselves, so the site does not grab them
// and move the cursor back to its own prompt box.
for (const type of ["keydown", "keyup", "keypress", "input"]) {
  card.addEventListener(type, (event) => event.stopPropagation());
}

// Show the card. It goes on the <html> element, not <body>: sites like ChatGPT redraw
// <body> after loading and throw out anything we added there, which made the card
// vanish until the next keystroke. Nothing redraws <html>, so the card stays put.
function showCard(words) {
  meta.textContent = words + " words · " + location.hostname;
  if (!host.isConnected) {
    message.textContent = "";
    noteInput.value = "";
    saveButton.textContent = "Save prompt";
    saveButton.classList.remove("done");
    document.documentElement.appendChild(host);
  }
}

function hideCard() {
  host.remove();
  forced = false;
}

// ---------- Watching the prompt box ----------

let lastBox = null; // the typing box we last counted, so Save knows which text to save
let dismissed = false; // true after "Not now", until the prompt drops back to 50 words or fewer
let forced = false; // true when the shortcut opened the card, so it stays open under 50 words

// Find the box being typed in.
// First try the element that has the cursor. Some sites hide their box inside a
// shadow root, so we look inside those too. If that fails, use the element the
// typing event came from, or the typing box it sits inside.
function findTypingBox(event) {
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) {
    el = el.shadowRoot.activeElement;
  }
  if (isTypingBox(el)) return el;

  const target = event.composedPath ? event.composedPath()[0] : event.target;
  if (target && target.closest) {
    return target.closest("textarea, [contenteditable]:not([contenteditable='false'])");
  }
  return null;
}

// Runs after each keystroke: count the words in the box that has the cursor,
// then show or hide the card.
function checkBox(event) {
  const box = findTypingBox(event);
  if (!box || host.contains(box) || shadow.contains(box)) return; // ignore clicks inside our card
  lastBox = box;

  const words = countWords(getText(box));
  if (forced && words > 0) {
    showCard(words); // opened by the shortcut: stay open while there is text
  } else if (words > MIN_WORDS && !dismissed) {
    showCard(words);
  } else {
    hideCard();
    if (words <= MIN_WORDS) dismissed = false;
  }
}

// Listen for typing anywhere on the page. "true" means we hear it before the site's own code does.
// Some sites' boxes send "input" events, others only "keyup", so we listen for both.
// This way we do not need to know how each site builds its prompt box.
document.addEventListener("input", checkBox, true);
document.addEventListener("keyup", checkBox, true);

// ---------- Saving ----------

function showMessage(text, ok) {
  message.textContent = text;
  message.classList.toggle("ok", ok);
}

async function savePrompt() {
  const text = lastBox ? getText(lastBox).trim() : "";

  // Refuse an empty prompt.
  if (!text) {
    showMessage("Nothing to save.", false);
    return;
  }

  try {
    // Read the saved list (an empty list the first time).
    const stored = await chrome.storage.local.get({ prompts: [] });
    const prompts = stored.prompts;

    // Refuse a prompt that is already saved, word for word.
    if (prompts.some((p) => p.text === text)) {
      showMessage("Already saved.", false);
      return;
    }

    const id = Date.now();
    prompts.push({
      id: id,
      text: text,
      category: category,
      site: location.hostname,
      date: new Date().toISOString(),
      note: noteInput.value.trim(),
      url: location.href, // the chat this prompt came from
      favorite: false,
      uses: 0,
    });
    await chrome.storage.local.set({ prompts: prompts });
    watchForChatLink(id);
    saveButton.textContent = "Saved ✓";
    saveButton.classList.add("done");
    showMessage("Saved to " + category + ".", true);
  } catch (error) {
    // Happens when the extension was reloaded but this page was not refreshed.
    showMessage("Could not save. Refresh the page and try again.", false);
    console.error("[AI Prompt Library]", error);
  }
}

saveButton.addEventListener("click", savePrompt);

// In a new chat, the address is just the site's home page until you send the prompt;
// then the site gives the chat its own address. For two minutes after saving, watch
// for that change and update the saved link, so "Open chat" goes to the right chat.
function watchForChatLink(id) {
  const savedAt = location.href;
  let checks = 0;
  const timer = setInterval(async () => {
    checks++;
    if (checks > 120) return clearInterval(timer);
    if (location.href === savedAt) return;
    clearInterval(timer);
    try {
      const stored = await chrome.storage.local.get({ prompts: [] });
      const prompt = stored.prompts.find((p) => p.id === id);
      if (prompt) {
        prompt.url = location.href;
        await chrome.storage.local.set({ prompts: stored.prompts });
      }
    } catch (error) {
      console.log("[AI Prompt Library] could not update chat link:", error);
    }
  }, 1000);
}

function notNow() {
  dismissed = true;
  hideCard();
}
closeButton.addEventListener("click", notNow);
laterButton.addEventListener("click", notNow);

// ---------- Messages from the shortcut and the library ----------

// Find the site's prompt box when we have not typed in it yet: the box with the
// cursor, or else the first big typing box on the page.
function findPromptBox() {
  if (lastBox && lastBox.isConnected) return lastBox;
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
  if (isTypingBox(el) && !host.contains(el)) return el;
  return document.querySelector("textarea, [contenteditable='true'], [contenteditable='']");
}

// Put text into the prompt box, replacing what is there.
// execCommand("insertText") types it the way a person would, so sites built with
// React or ProseMirror notice the change. If that fails, set the text directly.
function insertIntoBox(box, text) {
  box.focus();
  if (box.tagName === "TEXTAREA" || box.tagName === "INPUT") {
    box.select();
  } else {
    const range = document.createRange();
    range.selectNodeContents(box);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  const worked = document.execCommand("insertText", false, text);
  if (!worked) {
    if (box.tagName === "TEXTAREA" || box.tagName === "INPUT") box.value = text;
    else box.textContent = text;
    box.dispatchEvent(new Event("input", { bubbles: true }));
  }
  lastBox = box;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  // The Cmd+Shift+S shortcut (sent by background.js): show the card at any length.
  if (msg.type === "show-save-card") {
    const box = findPromptBox();
    if (box) lastBox = box;
    const words = box ? countWords(getText(box)) : 0;
    forced = true;
    dismissed = false;
    showCard(words);
    if (words === 0) showMessage("Nothing to save.", false);
    reply({ ok: true });
  }

  // The Use button in the library: put the prompt into the prompt box.
  if (msg.type === "insert") {
    const box = findPromptBox();
    if (!box) {
      reply({ ok: false });
    } else {
      insertIntoBox(box, msg.text);
      // It is already saved, so do not offer to save it again.
      dismissed = true;
      hideCard();
      reply({ ok: true });
    }
  }
});

console.log("[AI Prompt Library] version", chrome.runtime.getManifest().version, "loaded on", location.hostname);
