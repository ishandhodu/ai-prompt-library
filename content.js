// Runs on the five AI sites in manifest.json.
// For now it only logs how many words are in the box you are typing in.

// Count words: split the text on runs of spaces or line breaks, ignore empty pieces.
function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Get the text out of whatever box is being typed in.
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

// Remember the last count so we only log when it changes.
let lastCount = -1;

// Runs after each keystroke: find the box you are typing in and count its words.
function checkBox() {
  const box = document.activeElement; // the element that has the cursor
  if (!isTypingBox(box)) return;
  const words = countWords(getText(box));
  if (words !== lastCount) {
    lastCount = words;
    console.log("[AI Prompt Library] words:", words);
  }
}

// Listen for typing anywhere on the page. "true" means we hear it before the site's own code does.
// Some sites' boxes send "input" events, others only "keyup", so we listen for both.
// This way we do not need to know how each site builds its prompt box.
document.addEventListener("input", checkBox, true);
document.addEventListener("keyup", checkBox, true);

console.log("[AI Prompt Library] loaded on", location.hostname);
