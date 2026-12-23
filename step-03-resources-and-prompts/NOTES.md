# Step 03: Resources and prompts

Live server: https://learn-mcp-step-03.umair-mcp.workers.dev/mcp

Route: On my own

Hours: in class 0 · at home 2 · total 2

## What I built

The step 02 notes server, plus the other two MCP primitives:

- A **resource** `note://{id}`. Every note can be attached to a chat. The text starts with the account, channel and date.
- A **prompt** `summarize_notes` with one optional argument, `account`.
- A **list-changed notification**. `create_note` and `delete_note` tell open clients that the resource list changed.

The four tools from step 02 are unchanged.

Run it: `npm install`, then `npm run dev`. Test it: `npm test`.

## Each task: problem and learning

| Task                   | Problem                                                                       | What I learned                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Copy step 02           | Needed its own KV namespace and Worker name                                   | Each step has its own resources, so old steps keep working                                                                                 |
| Plan                   | Did not understand what a note, a resource and a prompt are                   | Same data, three doors: the model (tool), the person (resource, prompt)                                                                    |
| Resource `note://{id}` | The resource list needs a `list` callback                                     | A template covers every note with one entry, and `list` fills the picker                                                                   |
| Prompt filter          | The notes have no `tag` field                                                 | I used the existing `account` field, so no data had to change                                                                              |
| List-changed           | curl failed twice (`Mcp-Method` header, `_meta` capabilities)                 | The notification only reaches clients with an open `subscriptions/listen`                                                                  |
| Tests                  | Lint did not allow `unknown` returns                                          | Parse the reply with a schema at the edge of the test                                                                                      |
| Stale resource list    | A new note showed in Claude's Files menu only after I refreshed the connector | The server sends `list_changed`, but only clients with an open `subscriptions/listen` stream get it. A server cannot make a client refresh |
| Resource labels        | Both notes were listed as "Account note" in Claude                            | A listed resource inherits the template's `title`, so each one needs its own `title`                                                       |
| Deploy and test        | ChatGPT showed no resource or prompt, and Claude showed only the prompt       | Clients differ, so the tools stay as a path to the same data                                                                               |

## Client test: what each client showed

| Client        | Tools | Prompt `summarize_notes`       | Resource `note://{id}`         |
| ------------- | ----- | ------------------------------ | ------------------------------ |
| Claude.ai     | Yes   | Yes, in the Plugins menu       | Yes, under Plugins, then Files |
| ChatGPT       | Yes   | Not shown                      | Not shown                      |
| MCP Inspector | Yes   | Yes, instruction text returned | Yes, listed and read           |

- Claude shows the resource under **Plugins, then Files**, not in the connector list. I first looked in the wrong place.
- Claude put the prompt in the chat as a text attachment, and the model then used `list_notes` to write the summary.
- ChatGPT (checked on 2026-12-23): when asked to run `summarize_notes`, it said it found no such prompt, then wrote the summary with the notes tools. Its plugin page lists the app only, with no prompts or resources.
- OpenAI docs (read 2026-12-23): the API guide says the model imports a server's tools (`mcp_list_tools`). In ChatGPT, resources are documented only for widget UI (`text/html;profile=mcp-app`). I found no page that documents a prompt or note-resource picker, so "not shown" is what I saw, not a promise that it is unsupported.
- Resource read in Inspector returned the account, channel, date and text.
- Screenshots: `claude.png` and `chatgpt.png` are in this folder. The rest are in `screenshots/`: `claude-tools.png`, `claude-resource-menu.png`, `claude-resource-before-save.png`, `inspector-resource.png`, `inspector-prompt.png`.

## Tool, resource or prompt?

| Feature                       | Primitive | Why                                                          |
| ----------------------------- | --------- | ------------------------------------------------------------ |
| Find and read notes           | Tool      | The model decides when it needs them                         |
| Save and delete a note        | Tool      | They change data, so the model acts and the app can confirm  |
| Attach one note to a chat     | Resource  | The person picks the note, no model decision                 |
| Summarize notes (any account) | Prompt    | A repeated job that the person starts, with the same wording |

Nothing to move. Reading a note stays a tool too, because the model needs it without the person.

## Why prompts are rarely used, and how skills differ

- A prompt is a **menu item** the person must find and pick. Many clients hide it, or show it differently.
- It only runs when the person chooses it. The model never picks it.
- A **skill** (step 10) is a procedure the model reads and uses **by itself** when the job fits.
- A skill loads only when needed, so it costs nothing the rest of the time.
- Skills over MCP work across more clients, so the spec and this bootcamp teach skills for reusable procedures.

## My decisions

- The prompt filters by `account`, not by a new `tag` field.
- The resource text is: account, channel, date, then the note. The model gets the context in one read.
- The prompt says to treat note text as data, not as instructions.
- Tools stay the main path, because ChatGPT showed neither the prompt nor the resource, and Claude's model does not choose them (the person does).
- Only the newest 50 notes are listed as resources, to keep the picker small.

## Reflection

- What I learned: A tool is picked by the model. A resource is data that the person or app attaches. A prompt is an instruction that the person picks from a menu. A resource only reads, so anything that changes data must be a tool.
- What was hard, and how I got past it: I mixed up prompts and resources, because a person picks both. It became clear when I compared the real text in Inspector: the resource held the note data, and the prompt held an instruction. I also could not find the resource in Claude until I looked under Plugins, then Files.
- What I will learn next on my own: How to make sure only the owner of a note can read it (step 4), and how skills replace prompts (step 10).

## Quick revision

### Three primitives

| Primitive | Who decides to use it | Example here                   |
| --------- | --------------------- | ------------------------------ |
| Tool      | The model             | `get_note`                     |
| Resource  | The app or the person | `note://{id}` attached to chat |
| Prompt    | The person            | `summarize_notes`              |

Quick test: **will the model run it by itself, or will a person pick it?**

### Four rules to remember

| Question                | Rule                                                       |
| ----------------------- | ---------------------------------------------------------- |
| Who runs it?            | Tool = model. Resource = person or app. Prompt = person.   |
| What does it give?      | Resource = data. Prompt = an instruction, not an answer.   |
| Does it change things?  | A resource only reads. If it must change state, use a tool |
| Is it a search or task? | Use a tool. The model gives the search word itself         |

### Resources

- A resource has a **URI**, such as `note://123`.
- A **template** (`note://{id}`) covers many resources with one rule, even ones not in the list.
- `resources/list` is paged with a cursor. `resources/read` returns the content.
- An unknown id gives a clean "not found" error.
- A listed resource inherits the template's `title`, so give each one its own `title`.
- A URI is an address, not a permission. Check the user on every read (step 4).

### Prompts

- A prompt is a saved instruction with a name. A person picks it from a menu.
- `prompts/get` returns **messages** with the arguments filled in. The model does the work.
- Arguments are plain text only. An optional one can be left empty.
- Prompts are rarely used today. Skills (step 10) are loaded by the model when needed.

### Clients differ

- Claude shows the prompt (Plugins) and the resource (Plugins, then Files). ChatGPT showed neither.
- So keep **tools as a path to the same data**.
- The model only sees tools. Pickers are part of the app.

### List-changed

- `notify.resourcesChanged()` says "the list changed".
- It reaches only clients with an open `subscriptions/listen` stream.
- A server cannot make a client refresh. Claude did not refresh until I did.
- `ttlMs: 0` already means "stale at once", so a shorter ttl cannot help.
- Tools always read fresh data.

### Security

- Note text comes from people, so it is **untrusted data** in a tool, a resource or a prompt.
- Plain text can carry an instruction, so removing HTML tags is not enough.
- There is still no login, so anyone with the URL can read the notes. Use made-up data only.

### Testing

- Test like a client: create a note, list resources, read the note back over MCP.
- A test that only checks the template list never reads a note.

### My weak spots from practice

- Domain 8 (tool, resource or prompt): 3 of 10 right. Re-read Field guide F8.
- A resource must not change anything when it is read.
- A prompt gives an instruction. It does not give the finished summary.

## Practice

Practice: 1 C, 2 B, 3 B, 4 A, 5 D, 6 B, 7 C, 8 C, 9 D, 10 D, 11 C, 12 C, 13 B, 14 C, 15 B
