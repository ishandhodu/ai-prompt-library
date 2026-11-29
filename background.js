// Runs in the background. Its only job: when you turn the extension on for a new
// site (and Chrome's permission prompt says yes), start the save card on that site.
// When you turn a site off, stop it there.

const FILES = ["shared.js", "content.js"];

// Chrome calls this after you click Allow in the permission prompt.
chrome.permissions.onAdded.addListener(async (permissions) => {
  for (const origin of permissions.origins || []) {
    try {
      // Run the save card on every future visit to this site.
      await chrome.scripting.registerContentScripts([
        { id: "site:" + origin, matches: [origin], js: FILES, runAt: "document_start" },
      ]);
    } catch (error) {
      console.log("[AI Prompt Library] already registered:", origin);
    }

    try {
      // Start it right now in tabs already open on that site, so you do not have to refresh.
      const tabs = await chrome.tabs.query({ url: origin });
      for (const tab of tabs) {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: FILES });
      }
    } catch (error) {
      console.log("[AI Prompt Library] could not start on open tabs:", error);
    }
  }
});

// Chrome calls this after you turn a site off.
chrome.permissions.onRemoved.addListener(async (permissions) => {
  const ids = (permissions.origins || []).map((origin) => "site:" + origin);
  try {
    await chrome.scripting.unregisterContentScripts({ ids: ids });
  } catch (error) {
    console.log("[AI Prompt Library] nothing to unregister:", ids);
  }
});
