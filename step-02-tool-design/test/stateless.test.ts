import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";
import { z } from "zod";

// Checks the reply's shape at run time, instead of just assuming it.
const ToolReply = z.object({
	id: z.number(),
	result: z.object({ structuredContent: z.object({ greeting: z.string() }) }),
});
type ToolReply = z.infer<typeof ToolReply>;

async function greet(id: number, name: string): Promise<ToolReply> {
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
			id,
			method: "tools/call",
			params: { name: "greet", arguments: { name } },
		}),
	});
	expect(response.status).toBe(200);

	// The reply is either plain JSON or one server-sent event ("data: {...}").
	const text = await response.text();
	const json = text.startsWith("{") ? text : (/^data: (.*)$/m.exec(text)?.[1] ?? "");
	return ToolReply.parse(JSON.parse(json));
}

// Many requests run at once in one Worker. If any request data were shared
// between them, some caller would get another caller's name.
it("gives each of 20 concurrent callers their own greeting", async () => {
	const names = Array.from({ length: 20 }, (_, i) => `Learner-${i}`);

	const replies = await Promise.all(names.map((name, i) => greet(i + 1, name)));

	replies.forEach((reply, i) => {
		expect(reply.id).toBe(i + 1);
		expect(reply.result.structuredContent.greeting).toBe(
			`Hello, Learner-${i}! Welcome to Stockroom.`,
		);
	});
});
