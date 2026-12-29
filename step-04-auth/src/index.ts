import { requireMcpAuth } from "@better-auth/mcp";
import { auth, mcpResource } from "./auth.ts";
import { consentPage, continuePage, signInPage } from "./pages.ts";
import { handler } from "./mcp-handler.ts";
import { resolveIdentity } from "./tenant.ts";

const unauthorized = (status: number, message: string) =>
	Response.json({ error: message }, { status });

// requireMcpAuth checks the token itself: signature, issuer, audience and expiry.
// A request without a valid token gets a 401 that tells the app where to sign in.
const protectedMcp = requireMcpAuth(
	auth,
	async (request, claims) => {
		// The token names the user and company. The role comes from the database.
		const identity = await resolveIdentity(claims);
		if (!identity) {
			return unauthorized(403, "This account is not a member of the company in the token.");
		}
		const token = request.headers.get("authorization")?.replace(/^Bearer /i, "") ?? "";
		return handler.fetch(request, {
			authInfo: {
				token,
				clientId: typeof claims.azp === "string" ? claims.azp : "",
				scopes: typeof claims.scope === "string" ? claims.scope.split(" ") : [],
				extra: identity,
			},
		});
	},
	{ resource: mcpResource },
);

export default {
	async fetch(request) {
		const { pathname } = new URL(request.url);
		if (pathname === "/mcp") {
			// The 2026-07-28 protocol uses POST only.
			if (request.method !== "POST") {
				return unauthorized(405, "Use POST.");
			}
			return protectedMcp(request);
		}
		if (pathname === "/sign-in") {
			return signInPage();
		}
		if (pathname === "/continue") {
			return continuePage();
		}
		if (pathname === "/consent") {
			return consentPage();
		}
		// Sign-in, sessions, tokens and the discovery documents clients look for
		// (/.well-known/...) all belong to Better Auth.
		if (pathname.startsWith("/api/auth/") || pathname.startsWith("/.well-known/")) {
			return auth.handler(request);
		}
		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler;
