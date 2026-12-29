import { expect, it } from "vite-plus/test";
import { z } from "zod";
import { Note, NoteList } from "../src/notes.ts";
import { ana, callToolAs, rpcAs } from "./support.ts";
import type { ToolResult } from "./support.ts";

// These tests run as Ana, an admin of Brightline. Tests about other people and
// companies are in tenancy.test.ts.
const callTool = (name: string, args: Record<string, string>): Promise<ToolResult> =>
	callToolAs(ana, name, args);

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

// Resources and prompts use the same endpoint, only the method differs.

const rpc = (method: string, params: Parameters<typeof rpcAs>[2]): Promise<string> =>
	rpcAs(ana, method, params);

const Listed = z.object({
	result: z.object({
		resources: z.array(
			z.object({ uri: z.string(), name: z.string(), title: z.string().optional() }),
		),
	}),
});
const Read = z.object({
	result: z.object({ contents: z.array(z.object({ uri: z.string(), text: z.string() })) }),
});
const ErrorReply = z.object({
	error: z.object({ code: z.number(), message: z.string(), data: z.object({ uri: z.string() }) }),
});
// The SDK's ResourceNotFoundError uses the InvalidParams code and puts the URI in data.
const INVALID_PARAMS = -32_602;
const Prompt = z.object({
	result: z.object({ messages: z.array(z.object({ content: z.object({ text: z.string() }) })) }),
});

it("lists and reads a note as a resource", async () => {
	const note = await createNote("Lahore Mart");
	const uri = `note://${note.id}`;

	const listed = Listed.parse(JSON.parse(await rpc("resources/list", {})));
	const entry = listed.result.resources.find((r) => r.uri === uri);
	expect(entry).toBeDefined();
	// Each note needs its own title, or the picker shows the same label for all.
	expect(entry?.title).toContain("Lahore Mart");

	const read = Read.parse(JSON.parse(await rpc("resources/read", { uri })));
	const text = read.result.contents[0]?.text ?? "";
	expect(text).toContain("Account: Lahore Mart");
	expect(text).toContain(note.text);

	// A well-formed but unknown id must give a clear "Resource not found" error
	// that names the URI, not a crash and not some other failure.
	const gone = "note://0000000000000-deadbeef";
	const missing = ErrorReply.parse(JSON.parse(await rpc("resources/read", { uri: gone })));
	expect(missing.error.code).toBe(INVALID_PARAMS);
	expect(missing.error.message).toContain("Resource not found");
	expect(missing.error.data.uri).toBe(gone);
});

it("builds the summarize_notes prompt with and without an account", async () => {
	const all = Prompt.parse(
		JSON.parse(await rpc("prompts/get", { name: "summarize_notes", arguments: {} })),
	);
	expect(all.result.messages[0]?.content.text).toContain("all saved account notes");

	const one = Prompt.parse(
		JSON.parse(
			await rpc("prompts/get", {
				name: "summarize_notes",
				arguments: { account: "Karachi Foods" },
			}),
		),
	);
	expect(one.result.messages[0]?.content.text).toContain('"Karachi Foods"');
});
