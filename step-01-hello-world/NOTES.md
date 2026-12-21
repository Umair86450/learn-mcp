# Step 01 notes: Hello World, a minimal remote MCP server

Live server: https://learn-mcp-step-01.umair-mcp.workers.dev/mcp
Route: On my own
Hours: in class 0 · at home 1 · total 1

## What I built and how to run it

- A remote MCP server in TypeScript on Cloudflare Workers, with no sign-in.
- Two tools:
  - `greet`: takes a `name` and returns a greeting.
  - `get_time`: takes an optional `timezone` (for example `Asia/Karachi`) and returns the current time.
- It works in Claude and ChatGPT (see `claude.png` and `chatgpt.png`).

Run these inside `step-01-hello-world/`:

| What                         | Command                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------- |
| Install                      | `npm install`                                                                    |
| Run locally                  | `npm run dev` (the URL is `http://localhost:5173/mcp`)                           |
| Inspect                      | `npx @modelcontextprotocol/inspector`, then add the local URL as Streamable HTTP |
| Test                         | `npm test`                                                                       |
| Check types, lint and format | `npm run check`                                                                  |
| Deploy                       | `npx cf auth login` once, then `npm run deploy`                                  |

## Each task, the problem I hit, and what I learned

| Task                          | Problem                                                                                                  | What I learned                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1. Plan                       | None                                                                                                     | Ask for a plan before any code is written                                                           |
| 2. Scaffold                   | The folder already had the bootcamp's `README.md`                                                        | The project was scaffolded in a separate folder and only the needed files were copied               |
| 3. Add tools                  | TypeScript syntax was new to me                                                                          | A tool has a name, a description and a schema. The model reads the description to choose the tool   |
| 4. Test locally               | The Inspector first showed a `stdio` form, and I could not find the Tools tab                            | A remote server needs the Streamable HTTP type and a URL ending in `/mcp`                           |
| 5. Stateless test             | The test first failed with `403` because it had no `Host` header. I guessed wrong about one-by-one calls | 20 calls at the same time catch a shared server. One-by-one calls do not                            |
| 6. Deploy                     | Login failed once (CSRF cookie), and there was no `workers.dev` subdomain                                | Log in to the dashboard first. Opening Workers & Pages creates the subdomain                        |
| 6. Deploy                     | The subdomain showed part of my email, and the new URL needed time for SSL                               | I changed the subdomain to `umair-mcp` and waited for the certificate                               |
| 7. Connect Claude and ChatGPT | Claude did not show the `iso` value, but ChatGPT did                                                     | Not every client shows `structuredContent` to the model, so important data must also be in the text |
| 8. Review                     | Lint error and unpinned versions                                                                         | Check data at run time with Zod, and pin package versions                                           |

## My decisions

- One handler for the whole Worker, and a new `McpServer` for every request, so users never share data.
- Removed the logs and traces settings from the starter because they can cost money. Step 17 adds them.
- Changed the `workers.dev` subdomain to `umair-mcp` to keep my email out of the public URL.
- Added the `iso` time to the text reply of `get_time`.
- Did not give the Cloudflare login the two sensitive API token permissions.

## Reflection

- What I learned: How to build a remote MCP server, test it, deploy it and connect it to Claude and ChatGPT. A server must not keep request data between calls.
- What was hard, and how I got past it: TypeScript, the Cloudflare login and the subdomain setup were new. I shared screenshots, followed the steps one at a time and tested after each change.
- What I will learn next on my own: TypeScript basics (functions, types and `await`), and how Zod schemas check input.

## Practice

Practice: 1 D, 2 C, 3 A, 4 C, 5 A, 6 C, 7 B, 8 D, 9 B, 10 C, 11 A, 12 C, 13 B, 14 C, 15 C

## Quick revision

### MCP roles

| Role   | Who             | Job                               |
| ------ | --------------- | --------------------------------- |
| Host   | Claude, ChatGPT | The AI app the user runs          |
| Client | Inside the host | Talks to the server               |
| Server | My Worker       | Offers tools and answers requests |

The model decides which tool to call.

### Remote and local servers

- Remote (Streamable HTTP, `/mcp`): on the internet, one server for all users.
- Local (stdio or MCPB): for files and apps on a laptop.

### Stateless

- The server keeps nothing between calls.
- `createMcpHandler` is created once. Each request gets a new `McpServer`.
- The 2026-07-28 spec removed `initialize` and sessions. It uses `server/discover` and `_meta`.

### Parts of a tool

- Name and description: the model reads them to pick a tool.
- Input schema (Zod): bad input is rejected.
- `structuredContent`: clean data next to the text.
- `readOnlyHint`: the tool changes nothing.
- `isError`: a clear error message, so the model can fix its call.

### Testing

- Before deploy: MCP Inspector on the local URL.
- Proof that data does not mix: 20 calls at the same time.

### Deploy and connect

- Cloudflare Workers scale by themselves and cost almost nothing when idle.
- `compatibilityDate` uses the UTC date.
- Add a custom connector once in Claude. It also works on the phone.

### Claude Code

- To work on files on my machine, choose the Local environment.
- For a big task: ask for a plan first, then approve the edits.
