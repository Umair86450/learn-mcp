// Note storage. Notes live in Workers KV, never in the Worker's memory,
// because the next call may be answered by a different copy of the Worker.
import { env } from "cloudflare:workers";
import { z } from "zod";
import type { Identity } from "./tenant.ts";

export const channels = ["call", "visit", "email", "other"] as const;

export const Note = z.object({
	id: z.string(),
	account: z.string(),
	channel: z.enum(channels),
	text: z.string(),
	createdAt: z.string(),
});
export type Note = z.infer<typeof Note>;

// The short form that list_notes returns. It is kept as KV metadata, so one
// list call is enough and no note has to be read in full.
const Summary = Note.pick({ account: true, channel: true, createdAt: true }).extend({
	preview: z.string(),
});

export const NoteList = z.object({
	notes: z.array(Summary.extend({ id: z.string() })),
	// Left out on the last page. A nullable field would become a two-type schema,
	// which some clients cannot read.
	nextCursor: z.string().optional(),
});

// Who owns a note. Both ids come from the verified token (see tenant.ts), never
// from a tool's input.
type Owner = Pick<Identity, "orgId" | "userId">;

// Every key starts with the company and then the user, so one person's keys can
// never be listed or read through another person's prefix.
function prefixOf(owner: Owner): string {
	return `org:${owner.orgId}:user:${owner.userId}:note:`;
}

// KV lists keys in ascending order. Counting down from a large number puts the
// newest note first.
function newId(now: number): string {
	const newestFirst = String(9_999_999_999_999 - now).padStart(13, "0");
	return `${newestFirst}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function createNote(
	owner: Owner,
	input: Pick<Note, "account" | "channel" | "text">,
): Promise<Note> {
	const now = Date.now();
	const note: Note = { id: newId(now), createdAt: new Date(now).toISOString(), ...input };
	const summary: z.infer<typeof Summary> = {
		account: note.account,
		channel: note.channel,
		createdAt: note.createdAt,
		preview: note.text.slice(0, 60),
	};
	await env.NOTES.put(prefixOf(owner) + note.id, JSON.stringify(note), { metadata: summary });
	return note;
}

export async function getNote(owner: Owner, id: string): Promise<Note | null> {
	const stored = await env.NOTES.get(prefixOf(owner) + id, "json");
	return stored === null ? null : Note.parse(stored);
}

export async function listNotes(
	owner: Owner,
	limit: number,
	cursor?: string,
): Promise<z.infer<typeof NoteList>> {
	const page = await env.NOTES.list({ prefix: prefixOf(owner), limit, cursor: cursor ?? null });
	const notes = page.keys.map((key) => ({
		id: key.name.slice(prefixOf(owner).length),
		...Summary.parse(key.metadata),
	}));
	return page.list_complete ? { notes } : { notes, nextCursor: page.cursor };
}

export async function deleteNote(owner: Owner, id: string): Promise<Note | null> {
	const note = await getNote(owner, id);
	if (note !== null) {
		await env.NOTES.delete(prefixOf(owner) + id);
	}
	return note;
}
