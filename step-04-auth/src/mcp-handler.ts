import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server.ts";
import { Identity } from "./tenant.ts";

// Created once, when the Worker starts. It holds no request data.
// For every request, the handler calls the factory below to build a fresh
// McpServer for the signed-in person, so nothing about one request can leak
// into another. The factory gets the identity that index.ts passes in with each
// request (as authInfo.extra); tools never get it from their own input.
//
// legacy: "reject" accepts only the 2026-07-28 protocol, which has no protocol
// sessions. handler.notify reaches only clients that hold a subscriptions/listen
// stream open on this same Worker copy, so it is a nicety, never a promise.
export const handler: ReturnType<typeof createMcpHandler> = createMcpHandler(
	(context) => createServer(handler.notify, Identity.parse(context.authInfo?.extra)),
	{ legacy: "reject" },
);
