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

// ---------- Category colors ----------
// Each category gets one soft accent color, like Apple's tinted labels.
// Each color is [base, text in light mode, text in dark mode].
const COLORS = {
  blue: ["#0A84FF", "#0064D2", "#64AAFF"],
  green: ["#30D158", "#1E8C3C", "#5AD27D"],
  orange: ["#FF9F0A", "#C45500", "#FFB347"],
  pink: ["#FF375F", "#C8285A", "#FF7896"],
  purple: ["#BF5AF2", "#8236C8", "#D29BFF"],
  teal: ["#40C8E0", "#00788C", "#6AD4E6"],
  indigo: ["#5E5CE6", "#4B46C8", "#9C9AFF"],
  gray: ["#8E8E93", "#636366", "#AEAEB2"],
};
const CATEGORY_COLOR = {
  Work: "blue",
  School: "indigo",
  Creative: "pink",
  "Ivy Devs builds": "green",
  "Class assignments": "purple",
  "Job applications": "orange",
  Other: "gray",
};
const COLOR_ORDER = ["blue", "green", "orange", "pink", "purple", "teal", "indigo"];

// A category you added gets a color from its name, so it is always the same one.
function categoryColor(name) {
  if (CATEGORY_COLOR[name]) return COLORS[CATEGORY_COLOR[name]];
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return COLORS[COLOR_ORDER[sum % COLOR_ORDER.length]];
}

// Give an element its category's colors as CSS variables; the CSS decides where to use them.
function paintCategory(el, name) {
  const [base, light, dark] = categoryColor(name);
  const r = parseInt(base.slice(1, 3), 16);
  const g = parseInt(base.slice(3, 5), 16);
  const b = parseInt(base.slice(5, 7), 16);
  el.style.setProperty("--tint-bg", `rgba(${r}, ${g}, ${b}, 0.16)`);
  el.style.setProperty("--tint", light);
  el.style.setProperty("--tint-dark", dark);
}
