// Shared by the save card (content.js) and the popup (popup.js).

// The categories you start with. You can add and remove them in the popup;
// your own list is saved in chrome.storage.local under "categories".
const DEFAULT_CATEGORIES = [
  "Work",
  "School",
  "Creative",
  "Ivy Devs builds",
  "Class assignments",
  "Job applications",
  "Other",
];

// The sites in manifest.json, where the extension runs without being turned on.
const BUILT_IN_SITES = ["chatgpt.com", "claude.ai", "www.perplexity.ai", "gemini.google.com", "elevenlabs.io"];

// Read your category list, or the defaults if you have never changed it.
async function loadCategories() {
  try {
    const stored = await chrome.storage.local.get({ categories: DEFAULT_CATEGORIES });
    return stored.categories;
  } catch (error) {
    return DEFAULT_CATEGORIES;
  }
}
