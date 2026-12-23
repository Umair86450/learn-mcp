import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server.ts";

// Created once, when the Worker starts. It holds no request data.
// For every request, the handler calls createServer to build a fresh
// McpServer, so nothing about one request can leak into another.
//
// handler.notify lets a tool say "the list of resources changed". It reaches
// only clients that hold a subscriptions/listen stream open on this same Worker
// copy, so it is a nicety, never something a client may rely on.
const handler: ReturnType<typeof createMcpHandler> = createMcpHandler(() =>
	createServer(handler.notify),
);

export default {
	fetch(request, env, ctx) {
		// The handler answers /mcp and returns 404 for other paths.
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler;
