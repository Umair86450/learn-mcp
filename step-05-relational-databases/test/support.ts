// Helpers for the tests. They call the same handler that the Worker uses, as a
// chosen person, without going through sign-in (that is tested on its own).
import { env } from "cloudflare:workers";
import { z } from "zod";
import migration from "../migrations/0001_better_auth.sql?raw";
import { handler } from "../src/mcp-handler.ts";
import type { Identity } from "../src/tenant.ts";

// Two companies. Ana is an admin and Ben a member of Brightline. Carla is an
// admin of Cedar Ridge. Ids are fixed so tests can name them.
export const ana: Identity = { userId: "user-ana", orgId: "org-brightline", role: "admin" };
export const ben: Identity = { userId: "user-ben", orgId: "org-brightline", role: "member" };
export const carla: Identity = { userId: "user-carla", orgId: "org-cedar", role: "admin" };

// What a 2026-07-28 request must carry: the protocol version in a header, the
// method and (for calls that name something) its name in headers, and the
// client's details inside params._meta. There is no handshake before it.
type Params = { name?: string; uri?: string; arguments?: Record<string, string> };

const META = {
	"io.modelcontextprotocol/protocolVersion": "2026-07-28",
	"io.modelcontextprotocol/clientCapabilities": {},
	"io.modelcontextprotocol/clientInfo": { name: "test", version: "1" },
};

// Returns the reply as JSON text, so each test parses it with its own schema.
export async function rpcAs(who: Identity, method: string, params: Params): Promise<string> {
	const headers: Record<string, string> = {
		// Real clients always send Host. The handler checks it (it protects a
		// local server from DNS rebinding), and a test request has none.
		host: "localhost",
		"content-type": "application/json",
		accept: "application/json, text/event-stream",
		"mcp-protocol-version": "2026-07-28",
		"mcp-method": method,
	};
	const named = params.name ?? params.uri;
	if (named !== undefined) {
		headers["mcp-name"] = named;
	}
	const response = await handler.fetch(
		new Request("http://localhost/mcp", {
			method: "POST",
			headers,
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: 1,
				method,
				params: { ...params, _meta: META },
			}),
		}),
		{ authInfo: { token: "test", clientId: "test", scopes: [], extra: who } },
	);
	// The reply is either plain JSON or one server-sent event ("data: {...}").
	const text = await response.text();
	return text.startsWith("{") ? text : (/^data: (.*)$/m.exec(text)?.[1] ?? "");
}

const ToolReply = z.object({
	result: z.object({
		isError: z.boolean().optional(),
		content: z.tuple([z.object({ text: z.string() })]),
		structuredContent: z.unknown().optional(),
	}),
});
export type ToolResult = z.infer<typeof ToolReply>["result"];

export async function callToolAs(
	who: Identity,
	name: string,
	args: Record<string, string>,
): Promise<ToolResult> {
	const text = await rpcAs(who, "tools/call", { name, arguments: args });
	return ToolReply.parse(JSON.parse(text)).result;
}

// Creates the sign-in tables in the test database, then adds the two companies
// and three people above, the way Better Auth would have.
export async function seedCompanies(): Promise<void> {
	for (const statement of migration.split(/;\s*\n/).filter((s) => s.trim() !== "")) {
		await env.DB.prepare(statement).run();
	}
	const now = new Date().toISOString();
	const people = [
		["user-ana", "Ana"],
		["user-ben", "Ben"],
		["user-carla", "Carla"],
	];
	await env.DB.batch([
		...people.map(([id, name]) =>
			env.DB.prepare(
				'INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt) VALUES (?1, ?2, ?3, 0, ?4, ?4)',
			).bind(id, name, `${name?.toLowerCase()}@example.com`, now),
		),
		env.DB.prepare(
			'INSERT INTO "organization" (id, name, slug, createdAt) VALUES (?1, ?2, ?3, ?4), (?5, ?6, ?7, ?4)',
		).bind("org-brightline", "Brightline", "brightline", now, "org-cedar", "Cedar Ridge", "cedar"),
		env.DB.prepare(
			'INSERT INTO "member" (id, organizationId, userId, role, createdAt) VALUES (?1, ?2, ?3, ?4, ?5), (?6, ?2, ?7, ?8, ?5), (?9, ?10, ?11, ?4, ?5)',
		).bind(
			"m-ana",
			"org-brightline",
			"user-ana",
			"admin",
			now,
			"m-ben",
			"user-ben",
			"member",
			"m-carla",
			"org-cedar",
			"user-carla",
		),
	]);
}
