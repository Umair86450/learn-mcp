import { env, exports } from "cloudflare:workers";
import { beforeAll, expect, it } from "vite-plus/test";
import { z } from "zod";
import { Note, NoteList } from "../src/notes.ts";
import { resolveIdentity } from "../src/tenant.ts";
import { ana, ben, callToolAs, carla, rpcAs, seedCompanies } from "./support.ts";

beforeAll(seedCompanies);

async function saveNote(who: typeof ana, account: string): Promise<Note> {
	const result = await callToolAs(who, "create_note", { account, text: `Secret of ${account}` });
	return Note.parse(result.structuredContent);
}

// The proof of the whole step: nobody can reach another person's notes, by any
// of the three doors (tools, resources) or any kind of call (list, read, delete).
it("keeps one person's notes from another, in the same company and across companies", async () => {
	const note = await saveNote(ana, "Karachi Foods");

	for (const other of [ben, carla]) {
		const listed = await callToolAs(other, "list_notes", {});
		expect(NoteList.parse(listed.structuredContent).notes).toEqual([]);

		const read = await callToolAs(other, "get_note", { id: note.id });
		expect(read.isError).toBe(true);
		expect(read.content[0].text).not.toContain("Secret of Karachi Foods");

		const resource = await rpcAs(other, "resources/read", { uri: `note://${note.id}` });
		expect(resource).not.toContain("Secret of Karachi Foods");
		expect(resource).toContain("Resource not found");

		// A delete by someone else finds nothing and must not remove Ana's note.
		expect((await callToolAs(other, "delete_note", { id: note.id })).isError).toBe(true);
	}
	expect((await callToolAs(ana, "get_note", { id: note.id })).isError).toBeUndefined();
});

it("lets an admin list the company's members and keeps members out", async () => {
	const admin = await callToolAs(ana, "list_company_members", {});
	const members = z
		.object({ members: z.array(z.object({ email: z.string(), role: z.string() })) })
		.parse(admin.structuredContent).members;
	// Only Brightline's people: Carla is in another company.
	expect(members.map((m) => m.email)).toEqual(["ana@example.com", "ben@example.com"]);
	// The text alone must be enough for a client that hides structuredContent.
	expect(admin.content[0].text).toContain("Ana | ana@example.com | admin");
	expect(admin.content[0].text).toContain("Ben | ben@example.com | member");

	const member = await callToolAs(ben, "list_company_members", {});
	expect(member.isError).toBe(true);
	expect(member.content[0].text).toContain("403");
	expect(member.content[0].text).not.toContain("ana@example.com");
});

// The token only names the user and the company. The role is read from the
// database each time, so a removal or demotion works on the very next call.
it("reads the role from the database on every call", async () => {
	const claims = { sub: "user-ben", org_id: "org-brightline" };
	expect(await resolveIdentity(claims)).toEqual(ben);

	await env.DB.prepare('UPDATE "member" SET role = ?1 WHERE id = ?2').bind("admin", "m-ben").run();
	expect((await resolveIdentity(claims))?.role).toBe("admin");

	await env.DB.prepare('DELETE FROM "member" WHERE id = ?1').bind("m-ben").run();
	expect(await resolveIdentity(claims)).toBeNull();
});

it("refuses a token that names no company, or a company the user is not in", async () => {
	expect(await resolveIdentity({ sub: "user-ana" })).toBeNull();
	expect(await resolveIdentity({ sub: "user-ana", org_id: "org-cedar" })).toBeNull();
	// An id with a colon could point into another person's keys.
	expect(await resolveIdentity({ sub: "user-ana:x", org_id: "org-brightline" })).toBeNull();
});

it("answers /mcp without a token with 401 and where to sign in", async () => {
	const response = await exports.default.fetch("http://localhost/mcp", {
		method: "POST",
		headers: { "content-type": "application/json", accept: "application/json" },
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
	});
	expect(response.status).toBe(401);
	expect(response.headers.get("www-authenticate")).toContain("resource_metadata=");
});

it("refuses a made-up token", async () => {
	const response = await exports.default.fetch("http://localhost/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json",
			authorization: "Bearer not-a-real-token",
		},
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
	});
	expect(response.status).toBe(401);
});
