import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server.ts";

// Created once, when the Worker starts. It holds no request data.
// For every request, the handler calls createServer to build a fresh
// McpServer, so nothing about one request can leak into another.
const handler = createMcpHandler(createServer);

export default {
	fetch(request, env, ctx) {
		// The handler answers /mcp and returns 404 for other paths.
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler;
