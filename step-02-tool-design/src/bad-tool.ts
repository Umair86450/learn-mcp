// A deliberately badly designed version of create_note, kept for comparison
// only. It is never registered, so no client can call it.
// See TOOL-COMPARISON.md.
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function registerBadTool(server: McpServer): void {
	server.registerTool(
		// Vague name: "data" says nothing about notes or saving.
		"data",
		// No description, so the model can only guess when to call it.
		// Loose schema: any string, no limits, no allowed values, no field help.
		{ inputSchema: z.object({ input: z.string(), type: z.string().optional() }) },
		// A reply with no id: the model cannot refer to what it just did.
		() => ({ content: [{ type: "text", text: "ok" }] }),
	);
}
