# Step 02: Designing good tools

Live server: https://learn-mcp-step-02.umair-mcp.workers.dev/mcp

Route: On my own

Hours: in class 0 · at home 0.5 · total 0.5

## What I built

Four tools for sales notes: `list_notes`, `get_note`, `create_note` and `delete_note`. The notes are stored in Workers KV.

Run it: `npm install`, then `npm run dev`. Test it: `npm test`.

## Each task: problem and learning

| Task                | Problem                             | What I learned                                                         |
| ------------------- | ----------------------------------- | ---------------------------------------------------------------------- |
| Copy step 01        | None                                | Each step has its own Worker, so old steps stay live                   |
| Notes tools with KV | State in KV was new to me           | A copy of the Worker forgets, so data goes in KV                       |
| Structured output   | None                                | Return a short text and structured data, with the note id              |
| Annotations         | None                                | `readOnlyHint` and `destructiveHint` tell the app which tools are safe |
| Errors              | "Note not found." gave no next step | A good error says what went wrong and what to do now                   |
| Bad and good tool   | None                                | With a vague name and no description, the model gets confused          |
| Test in Inspector   | A yellow warning on `list_notes`    | A schema with two types may not work in every client                   |
| Deploy and test     | Two Karachi Foods notes appeared    | Claude and ChatGPT share one server and one KV. There is no login yet  |

## Tool selection test

Five prompts in Claude and ChatGPT. The notes were saved, listed and deleted correctly. Before the delete, I was asked to confirm.

## My decisions

- Notes have a `channel` field with a fixed list: call, visit, email, other.
- The newest note is listed first.

## Reflection

- What I learned: How to give a tool a good name and description, and how to return clear errors and output.
- What was hard, and how I got past it: Managing state in KV was new to me. I asked questions and tested the tools myself until I understood it.
- What I will learn next on my own: How to write Zod schemas myself.

## Quick revision

### How the model picks a tool

The model never reads the code. It reads the name, the description and the input schema.

| Part        | Good                                 | Bad      |
| ----------- | ------------------------------------ | -------- |
| Name        | `create_note`                        | `data`   |
| Description | What it does and when to use it      | None     |
| Input       | Required fields, limits, fixed lists | Any text |
| Reply       | The note with its id                 | `ok`     |

### Structured output

- Return a short text for reading and `structuredContent` for programs.
- Put ids and important data in the text too.
- `outputSchema` describes the structured data.

### Annotations

| Hint              | Meaning                                        |
| ----------------- | ---------------------------------------------- |
| `readOnlyHint`    | Changes nothing                                |
| `destructiveHint` | Removes or overwrites data                     |
| `idempotentHint`  | Running it again changes nothing more          |
| `openWorldHint`   | Reaches the public internet or outside parties |

They are advice to the app, not a lock. The server must protect itself.

### Errors

- A good error says what went wrong and what to do next.
- Return `isError: true` so the model can fix its call.
- Keep internal details in the logs, not in the chat.

### State and Workers KV

- Cloudflare runs many copies of a Worker. A copy can stop at any time.
- Data in memory can be lost, so the notes are stored in KV.
- The server stays stateless. The data lives outside it.
- KV can take up to a minute to show a change in other regions.

### Schema portability

A schema that works in one client can fail in another. Avoid fields with two types, such as string or null.

### Security

There is no login yet, so anyone with the URL can read and delete notes. Use only made-up data.

## Practice

Practice: 1 B, 2 C, 3 C, 4 D, 5 A, 6 C, 7 B, 8 A, 9 C, 10 A, 11 D, 12 D, 13 D, 14 B, 15 B
