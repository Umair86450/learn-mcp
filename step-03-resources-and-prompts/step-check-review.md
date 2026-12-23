# Check of step-03-resources-and-prompts before commit

Checked on 2026-12-24 (second run) with the work-checker skill. Pass and fail come from the code's report, [`step-check.md`](step-check.md) (no AI in it, saved unedited). The leads in part 2 are Claude's reading: check each quote yourself before you act on it.

**Where it ran:** your project thread, with `--run`. The saved code report leaves out `--live`: a first run with `--live` got HTTP 403 (see below).

## 1. What the code found

0 exceptions in the saved report (typecheck passes, 5 tests pass, no secrets, no rule breaks).

- A first run with `--live` showed "HTTP 403 ... Error 1010: Access denied". Likely because Cloudflare blocks the checker's default Python user agent: `curl` with a normal MCP request got HTTP 200, and the same URL with a `Python-urllib` user agent got 403. So this is a limit of the checker, not of the server.
- `vite.config.ts` now ignores `step-check.md` in the formatter, so the unedited report stays unedited.

## 2. Claude's review: leads to check yourself

One line per Submission checklist item, in the README's order:

- [ ] **Fork synced with the bootcamp repo.** Can't tell from the files. Check in GitHub Desktop that the upstream merge is done.
- [ ] **All code in `step-03-resources-and-prompts/` and pushed.** Not yet: the code report says 11 changed or new files are not committed.
- [ ] **No secrets committed.** Evidence found: the code report says no key, token, password or connection string. The Inspector token appeared only in screenshots you did not copy into the folder (check each `.png` once more).
- [ ] **Deployed and `/mcp` URL works.** Evidence found: NOTES.md line 3 holds the URL, and the screenshots in Claude and Inspector show it answering. The code's `--live` call failed for the user-agent reason above.
- [ ] **Works in Claude.** Evidence found: `claude.png`, `screenshots/claude-tools.png`, `screenshots/claude-resource-menu.png`.
- [ ] **Works in ChatGPT, or NOTES.md records how ChatGPT shows resources and prompts.** Evidence found: "ChatGPT (checked on 2026-12-23): when asked to run `summarize_notes`, it said it found no such prompt" (`NOTES.md`, "Client test" section).
- [ ] **Screenshots show a note attached as a resource and a prompt being run in Claude and ChatGPT (or Inspector).** Partly found. The prompt run is in `claude.png`. The resource appears in `screenshots/inspector-resource.png` (read, with its content) and `screenshots/claude-resource-menu.png` (only the menu with three notes). Evidence missing: a screenshot of a note actually attached in a Claude chat.
- [ ] **NOTES.md starts with the live `/mcp` URL.** Evidence found: "Live server: https://learn-mcp-step-03.umair-mcp.workers.dev/mcp" (`NOTES.md`, line 3).
- [ ] **Reflection, three lines in your own words.** Evidence found: "I mixed up prompts and resources, because a person picks both." (`NOTES.md`, "Reflection"). Check: that each line is how you would say it yourself.
- [ ] **Tagged `step-03-done` and pushed.** Not yet, as expected: tag after the commit.
- [ ] **Submitted through the form.** Can't tell from the files.

Then other leads:

- [ ] **NOTES.md reads partly as written by Claude.** The step asks for your words. Quote: "Same data, three doors: the model (tool), the person (resource, prompt)" (`NOTES.md`, line 26, Plan row). Check: read the table and the Quick revision once, and change any line that you could not explain yourself.
- [ ] **Resource-not-found test.** It now checks the error code (-32602), the message "Resource not found" and `data.uri` (`test/notes.test.ts`). It replaced a test that only looked for the word "error".
- [ ] **Resource reads have no sign-in.** Anyone with a note id can read it through `note://{id}`. This is expected before step 4, and NOTES.md already says so ("There is still no login").
- [ ] **Extra files in the folder.** `step-check.md`, `step-check-review.md` and eight screenshots. Check: that you want all of them committed, and that no screenshot shows the Inspector token or the bookmarks bar.

## 3. Not checked

- The live `/mcp` URL by the code (blocked by Cloudflare for the checker's user agent).
- That the screenshots show what the checklist asks (read by Claude only as leads above).
- That the fork is synced, and that the form is submitted.

## 4. Your decisions

- [ ] Read the Reflection once and change any line that is not in your own words.
- [ ] Decide whether to add a screenshot of a note attached in a Claude chat (`claude-resource-attached.png`).
- [ ] Decide which of the extra files to commit.
