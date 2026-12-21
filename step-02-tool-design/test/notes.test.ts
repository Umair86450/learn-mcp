import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";
import { z } from "zod";
import { Note, NoteList } from "../src/notes.ts";

// Checks the reply's shape at run time, instead of just assuming it.
const ToolReply = z.object({
	result: z.object({
		isError: z.boolean().optional(),
		content: z.tuple([z.object({ text: z.string() })]),
		structuredContent: z.unknown().optional(),
	}),
});
type ToolResult = z.infer<typeof ToolReply>["result"];

async function callTool(name: string, args: Record<string, string>): Promise<ToolResult> {
	const response = await exports.default.fetch("http://localhost/mcp", {
		method: "POST",
		headers: {
			// Real clients always send Host. The handler checks it (it protects a
			// local server from DNS rebinding), and a test request has none.
			host: "localhost",
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method: "tools/call",
			params: { name, arguments: args },
		}),
	});
	expect(response.status).toBe(200);

	// The reply is either plain JSON or one server-sent event ("data: {...}").
	const text = await response.text();
	const json = text.startsWith("{") ? text : (/^data: (.*)$/m.exec(text)?.[1] ?? "");
	return ToolReply.parse(JSON.parse(json)).result;
}

async function createNote(account: string): Promise<Note> {
	const result = await callTool("create_note", { account, text: `Note for ${account}` });
	return Note.parse(result.structuredContent);
}

it("saves, lists, reads and deletes a note", async () => {
	const note = await createNote("Karachi Foods");
	const args = { id: note.id };

	const listed = await callTool("list_notes", {});
	expect(NoteList.parse(listed.structuredContent).notes[0]?.id).toBe(note.id);
	// The text alone must be enough for a client that hides structuredContent.
	expect(listed.content[0].text).toContain(note.id);

	const read = await callTool("get_note", args);
	expect(read.structuredContent).toEqual(note);
	expect(read.content[0].text).toContain(note.text);

	expect((await callTool("delete_note", args)).structuredContent).toEqual(note);
	expect((await callTool("get_note", args)).isError).toBe(true);
});

it("tells the model how to recover from a bad id", async () => {
	const missing = await callTool("get_note", { id: "0000000000000-00000000" });
	const malformed = await callTool("delete_note", { id: "abc" });

	for (const result of [missing, malformed]) {
		expect(result.isError).toBe(true);
		expect(result.content[0].text).toContain("list_notes");
	}
});

// Many requests run at once in one Worker. If any request data were shared
// between them, some caller would get another caller's note.
it("gives each of 20 concurrent callers their own note", async () => {
	const accounts = Array.from({ length: 20 }, (_, i) => `Account-${i}`);

	const notes = await Promise.all(accounts.map(createNote));

	notes.forEach((note, i) => expect(note.account).toBe(accounts[i]));
});
