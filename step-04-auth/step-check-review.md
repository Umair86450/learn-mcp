# Check of step-04-auth before commit

Checked on 2026-12-29 with the work-checker skill. Pass and fail come from the code's report, [`step-check.md`](step-check.md) (no AI in it, saved unedited). The leads in part 2 are Claude's reading: check each quote yourself before you act on it.

**Where it ran:** your project thread, with `--run` and `--live`. The `--live` part was blocked by Cloudflare for the checker's user agent (see below), so I checked the live URL again with `curl`.

## 1. What the code found

6 exceptions. Typecheck passes, 21 tests pass, no `.dev.vars` or other forbidden file is committed. For each exception, in the code's own words, then the likely cause:

- [ ] **"NOTES.md: no `Practice:` line: step 22's scorer reads it (not graded)"**. Likely because you have not answered the 15 practice questions yet. Not graded, but step 22 reads it (`NOTES.md`, last line is `Practice: TODO`).
- [ ] **"NOTES.md: no YouTube, Loom, Google Drive or Vimeo link: this step ends a milestone and needs its defence"**. Likely because the defence video is not recorded yet (`NOTES.md`, "Project defence"). This is a pass or fail gate.
- [ ] **"Secrets: looks like a secret assigned in code or config"** (`step-04-auth/.dev.vars`, line 1). Likely because `.dev.vars` holds your local `BETTER_AUTH_SECRET`. It is meant to hold it. `git check-ignore` confirms it is ignored (`.gitignore` line 12), and the code's git table says it is not committed. No action, unless it was ever committed before (it was not in this step's history).
- [ ] **"a schema has an ID field that may let the caller choose the company or user"** (`src/tenant.ts` lines 11 and 20). Likely a false alarm. Those are the `Identity` and `Claims` schemas that read the verified token, not a tool's input schema. The code says "fine only if it isn't a tool's input", and none of the five tools in `src/server.ts` has `orgId`, `userId` or `org_id` in its `inputSchema` (see the lead below).
- [ ] **"it answered HTTP 403, not 401"** and **"no `resource_metadata=` in the WWW-Authenticate header"** (`--live`). Likely because Cloudflare blocks the checker's default Python user agent before the request reaches your Worker (the reply was a plain-text 403 from `cloudflare`, not your JSON). The same thing happened in step 03. I called the same URL with `curl` and a normal client: **HTTP 401** with `www-authenticate: Bearer resource_metadata="https://learn-mcp-step-04.umair-mcp.workers.dev/.well-known/oauth-protected-resource/mcp"`. With a `Python-urllib` user agent, `curl` also got 403. So this is a limit of the checker, not of your server.

## 2. Claude's review: leads to check yourself

One line per Submission checklist item, in the README's order:

- [ ] **Fork synced with the bootcamp repo.** Can't tell from the files. Check in GitHub Desktop that the upstream merge is done.
- [ ] **All code in `step-04-auth/` and pushed.** Not yet: the code report says 24 changed or new files are not committed.
- [ ] **No secrets committed.** Evidence found: `.dev.vars` is git-ignored and `.dev.vars.example` has placeholders (the code's git table). Check: open `claude.png` and `chatgpt.png` once more for tokens or keys.
- [ ] **Deployed and `/mcp` URL works.** Evidence found: "Live server: https://learn-mcp-step-04.umair-mcp.workers.dev/mcp" (`NOTES.md`, line 3), and my `curl` call got 401 with the resource metadata.
- [ ] **Works in Claude.** Evidence found: `claude.png`, and the client table in `NOTES.md` ("Claude.ai | Yes, CIMD client accepted, consent page shown | Yes").
- [ ] **Works in ChatGPT.** Evidence found: `chatgpt.png`, and "ChatGPT | Yes, after the `/continue` page | Yes" (`NOTES.md`).
- [ ] **Project defence recorded and linked.** Evidence missing: no link yet. It needs your own voice, up to 5 minutes (SUBMITTING.md section 10).
- [ ] **Screenshots show signing in and using your own notes.** Evidence found: the files exist. Can't tell from the files that each shows the sign-in step, so look at them. Emails are visible in them (`2001muhammadumair@gmail.com`, `m24456418@gmail.com`). The checklist says "crop out anything private": decide whether to blur them.
- [ ] **NOTES.md starts with the live `/mcp` URL.** Evidence found: line 3 (see above).
- [ ] **Reflection, three lines in your own words.** Evidence found: "What I learned: Authentication asks who you are, and the token answers it." (`NOTES.md`, "Reflection"). Check: I drafted these three lines from our session, so read each one and change it until it is how you would say it.
- [ ] **Tagged `step-04-done` and pushed.** Not yet, as expected: tag after the commit.
- [ ] **Submitted through the form.** Can't tell from the files.

Then other leads:

- [ ] **The company comes only from the verified token.** Quote: `const identity = await resolveIdentity(claims);` (`src/index.ts`, line 16), with "The token names the user and company. The role comes from the database." above it. `mcp-handler.ts` line 15 then re-checks with `Identity.parse(context.authInfo?.extra)`. None of the tools' `inputSchema` has a company or user field (`src/server.ts`).
- [ ] **Membership and role are re-checked on every request.** Quote: `"SELECT role FROM member WHERE userId = ?1 AND organizationId = ?2"` (`src/tenant.ts`, line 32). It runs inside `resolveIdentity` on each `/mcp` call, and a missing row returns 403 (`src/index.ts`, line 18).
- [ ] **Keys start with the company and are built by one helper.** Quote: `` `org:${owner.orgId}:user:${owner.userId}:note:` `` (`src/notes.ts`, line 38). Every read, write, list and delete goes through `prefixOf`. I found no key built by hand.
- [ ] **The tenant tests do more than the happy path.** Quote: `expect(await resolveIdentity({ sub: "user-ana:x", org_id: "org-brightline" })).toBeNull();` (`test/tenancy.test.ts`, line 72), and `/mcp` without a token must give 401 (line 75). Check: that the tests where another company reads or deletes your notes assert "nothing back", as `NOTES.md` says.
- [ ] **Known gaps are written down.** `NOTES.md` "Security review" lists: no rate limit on `/mcp`, scopes not checked, exact `admin` role. These are step 16 work. Check: that you can explain each one in the defence.
- [ ] **A test was flaky once.** One run in five timed out on the first Worker call (`test/tenancy.test.ts`, line 75). `testTimeout: 20_000` was added in `vitest.config.ts`, and 5 runs after that all passed. If it comes back before you commit, tell me.

## 3. Not checked

- The defence video (not recorded yet).
- That the screenshots show what the checklist asks (I did not open the images here).
- Tools behind sign-in: the checker never signs in. Your two-account test in Claude and ChatGPT is the evidence.
- The deployed secrets (they are set in Cloudflare, not visible to the checker).
- The fork's sync with upstream, and the form submission.

## 4. Your decisions

- [ ] Blur or crop the emails in `claude.png` and `chatgpt.png`, or keep them (your fork may be public). Record the choice in `NOTES.md`.
- [ ] Rewrite the Reflection lines in your own words (`NOTES.md`).
- [ ] Record the defence video in your own voice, then replace `Link: TODO` in `NOTES.md`. If you want to speak Urdu, ask in an issue at https://github.com/panaversity/learn-mcp/issues first (no secrets in it).
- [ ] Answer the 15 practice questions on your own, then fill the `Practice:` line.
