import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// Builds a new server for every request (see src/index.ts).
// Never create the McpServer at module level: one Worker copy serves many
// requests at once, so anything shared there is shared between callers.
export function createServer(): McpServer {
	const server = new McpServer({
		name: "learn-mcp-step-01",
		version: "1.0.0",
	});

	// Tool names, descriptions and schemas are prompts: the model reads them
	// to decide which tool to call, so each one says what it is for and when
	// NOT to use it.
	server.registerTool(
		"greet",
		{
			title: "Greet someone",
			description:
				"Return a friendly greeting for a person. Use this only when the user asks to greet or welcome someone by name. Do not use it to tell the time.",
			inputSchema: z.object({
				name: z
					.string()
					.trim()
					.min(1)
					.max(100)
					.describe("The name of the person to greet, for example 'Ayesha'."),
			}),
			outputSchema: z.object({ greeting: z.string() }),
			// Reads nothing and changes nothing.
			annotations: { readOnlyHint: true },
		},
		async ({ name }) => {
			const output = { greeting: `Hello, ${name}! Welcome to Stockroom.` };
			return {
				content: [{ type: "text", text: output.greeting }],
				structuredContent: output,
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Return the current date and time in one time zone. Use this when the user asks what time or date it is, for example in Lahore. Do not use it to greet anyone.",
			inputSchema: z.object({
				timezone: z
					.string()
					.max(64)
					.optional()
					.describe(
						"An IANA time zone name such as 'Asia/Karachi' or 'Europe/London'. Defaults to UTC.",
					),
			}),
			outputSchema: z.object({
				timezone: z.string(),
				iso: z.string(),
				formatted: z.string(),
			}),
			annotations: { readOnlyHint: true },
		},
		async ({ timezone }) => {
			const zone = timezone ?? "UTC";
			const now = new Date();
			let formatted: string;
			try {
				// Intl throws a RangeError for a name it does not know.
				formatted = new Intl.DateTimeFormat("en-GB", {
					timeZone: zone,
					dateStyle: "full",
					timeStyle: "long",
				}).format(now);
			} catch {
				// A recoverable error: say what was wrong and how to fix it, so the
				// model can retry with a valid name instead of giving up.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `Unknown time zone "${zone}". Use an IANA name such as "Asia/Karachi" or "UTC".`,
						},
					],
				};
			}
			const output = { timezone: zone, iso: now.toISOString(), formatted };
			return {
				// Not every client shows the model structuredContent, so anything the
				// model may need is in the text too.
				content: [{ type: "text", text: `${formatted} (${zone}), ISO: ${output.iso}` }],
				structuredContent: output,
			};
		},
	);

	return server;
}
