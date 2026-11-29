// Runs on the five AI sites in manifest.json.
// Watches the box you type in. Once a prompt is over 50 words, it shows a
// "Save this prompt?" box. Saving stores the prompt in chrome.storage.local.

const MIN_WORDS = 50; // the box appears when a prompt has MORE than this many words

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

// ---------- The "Save this prompt?" box ----------

// Build the box once and keep it hidden until it is needed.
const saveBox = document.createElement("div");
saveBox.style.cssText =
  "position:fixed;right:20px;bottom:100px;z-index:2147483647;display:none;" +
  "background:#fff;color:#111;border:1px solid #ccc;border-radius:10px;padding:12px;" +
  "box-shadow:0 4px 16px rgba(0,0,0,.2);font:14px/1.4 system-ui,sans-serif;width:230px;";

const title = document.createElement("div");
title.textContent = "Save this prompt?";
title.style.cssText = "font-weight:600;margin-bottom:8px;";

const categoryMenu = document.createElement("select");
categoryMenu.style.cssText = "width:100%;margin-bottom:8px;padding:4px;color:#111;background:#fff;";
for (const name of ["Work", "School", "Creative", "Other"]) {
  const option = document.createElement("option");
  option.value = name;
  option.textContent = name;
  categoryMenu.appendChild(option);
}

const saveButton = document.createElement("button");
saveButton.textContent = "Save";
saveButton.style.cssText =
  "padding:6px 14px;border:0;border-radius:6px;background:#111;color:#fff;cursor:pointer;";

const closeButton = document.createElement("button");
closeButton.textContent = "Not now";
closeButton.style.cssText =
  "padding:6px 10px;margin-left:6px;border:0;background:none;color:#555;cursor:pointer;";

const message = document.createElement("div");
message.style.cssText = "margin-top:8px;font-size:13px;";

saveBox.append(title, categoryMenu, saveButton, closeButton, message);

// Show the box. Some sites redraw the whole page and throw out anything we added,
// so we put the box back on the page every time we show it.
function showSaveBox() {
  if (!document.body.contains(saveBox)) {
    document.body.appendChild(saveBox);
  }
  if (saveBox.style.display === "none") {
    message.textContent = "";
    saveBox.style.display = "block";
    console.log("[AI Prompt Library] showing save box");
  }
}

// ---------- Watching the prompt box ----------

let lastBox = null; // the typing box we last counted, so Save knows which text to save
let dismissed = false; // true after "Not now", until the prompt drops back to 50 words or fewer

// Runs after each keystroke: count the words in the box that has the cursor,
// then show or hide the save box.
function checkBox() {
  const box = document.activeElement; // the element that has the cursor
  if (!isTypingBox(box) || saveBox.contains(box)) return;
  lastBox = box;

  const words = countWords(getText(box));
  console.log("[AI Prompt Library] words:", words);
  if (words > MIN_WORDS && !dismissed) {
    try {
      showSaveBox();
    } catch (error) {
      console.log("[AI Prompt Library] could not show save box:", error);
    }
  } else {
    saveBox.style.display = "none";
    if (words <= MIN_WORDS) dismissed = false;
  }
}

// Listen for typing anywhere on the page. "true" means we hear it before the site's own code does.
// Some sites' boxes send "input" events, others only "keyup", so we listen for both.
// This way we do not need to know how each site builds its prompt box.
document.addEventListener("input", checkBox, true);
document.addEventListener("keyup", checkBox, true);

// ---------- Saving ----------

async function savePrompt() {
  const text = lastBox ? getText(lastBox).trim() : "";

  // Refuse an empty prompt.
  if (!text) {
    message.textContent = "Nothing to save.";
    return;
  }

  try {
    // Read the saved list (an empty list the first time).
    const stored = await chrome.storage.local.get({ prompts: [] });
    const prompts = stored.prompts;

    // Refuse a prompt that is already saved, word for word.
    if (prompts.some((p) => p.text === text)) {
      message.textContent = "Already saved.";
      return;
    }

    prompts.push({
      id: Date.now(),
      text: text,
      category: categoryMenu.value,
      site: location.hostname,
      date: new Date().toISOString(),
    });
    await chrome.storage.local.set({ prompts: prompts });
    message.textContent = "Saved to " + categoryMenu.value + ".";
  } catch (error) {
    // Happens when the extension was reloaded but this page was not refreshed.
    message.textContent = "Could not save. Refresh the page and try again.";
    console.error("[AI Prompt Library]", error);
  }
}

saveButton.addEventListener("click", savePrompt);

closeButton.addEventListener("click", () => {
  dismissed = true;
  saveBox.style.display = "none";
});

console.log("[AI Prompt Library] version", chrome.runtime.getManifest().version, "loaded on", location.hostname);
