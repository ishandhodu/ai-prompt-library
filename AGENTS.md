# AGENTS.md

Rules for any AI agent working in this repo.

## The project

A Chrome extension that offers to save prompts over 50 words on ChatGPT, Claude, Perplexity, Gemini and ElevenLabs, and lists them in a popup I can search and filter. PROPOSAL.md is the plan. Build what it says, and check each state against its test there.

## Rules

1. Use the simplest code that works, and add nothing I did not ask for.
2. Build one piece at a time, and stop after each piece so I can load it and test it.
3. Manifest V3 only. manifest.json stays in the root folder and says `"manifest_version": 3`.
4. Keep `matches` to the five sites in PROPOSAL.md. Do not add sites or use `<all_urls>`.
5. Ask only for permissions the code uses. Right now that is `storage`. Tell me before adding any other.
6. Plain HTML, CSS and JavaScript. No React, Tailwind, build step or other framework. No libraries unless I ask, and never from a CDN: every script lives in this repo.
7. No API keys or secrets in any file. This extension does not call a model.
8. Put text on the page with `textContent`, never `innerHTML`, because saved prompts are text I typed and may contain HTML.
9. Wrap every `fetch` in try/catch and check `response.ok`.
10. Do not change PROPOSAL.md. If the plan needs to change, tell me and I will change it.
11. Explain what each new block of code does in plain words when you hand it over. I have to be able to explain it myself at the showcase.
12. Small commits, one change each, with a message that says what changed.
