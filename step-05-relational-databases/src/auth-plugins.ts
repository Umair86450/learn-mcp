// The Better Auth plugins, kept apart from auth.ts so that two places can share
// one list: the Worker (auth.ts) and the schema command (auth.cli.ts). The
// plugins decide which tables D1 needs, so the list must never differ.
// This file must not import "cloudflare:workers", because the CLI cannot load it,
// and it must not import @better-auth/cimd/node, which cannot run on Workers.
import { cimd } from "@better-auth/cimd";
import { mcp } from "@better-auth/mcp";
import type { BetterAuthOptions } from "better-auth";
import { jwt, organization } from "better-auth/plugins";
import { fetchClientMetadataResource } from "./metadata-fetch.ts";

// firstCompanyOf finds a user's first company. It is passed in, because this file
// cannot reach the database itself (see the note at the top).
export function authPlugins(
	mcpResource: string,
	firstCompanyOf: (userId: string) => Promise<string | undefined>,
) {
	return [
		jwt({ disableSettingJwtHeader: true }),
		// Whoever creates a company is its admin. Everyone added later is a member.
		organization({ creatorRole: "admin" }),
		mcp({
			loginPage: "/sign-in",
			consentPage: "/consent",
			resource: mcpResource,
			// The company is chosen once, when the user connects, and then lives in
			// the token. No tool ever takes a company as input.
			postLogin: {
				// Every connect stops on a page that says who is signed in and lets the
				// person continue or switch account. Without it, a browser that is
				// already signed in (and has already allowed this app) would connect
				// silently as the old account. Coming back from that page, go on.
				page: "/continue",
				shouldRedirect: ({ isContinuation }) => !isContinuation,
				// The company goes into the token. A brand-new user's first session can
				// start before their company exists, so fall back to their first company.
				consentReferenceId: async ({ user, session }) =>
					typeof session.activeOrganizationId === "string"
						? session.activeOrganizationId
						: await firstCompanyOf(user.id),
			},
			customAccessTokenClaims: ({ referenceId }) => ({ org_id: referenceId }),
		}),
		// Claude and ChatGPT identify themselves with a Client ID Metadata Document.
		cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
	];
}

// Settings that both the Worker and the schema command share, for the same
// reason as the plugins: they decide the tables (the rate-limit table) and the
// sign-in rules, so they must never differ.
export const sharedAuthOptions: Pick<
	BetterAuthOptions,
	"emailAndPassword" | "disabledPaths" | "session" | "rateLimit"
> = {
	emailAndPassword: { enabled: true, minPasswordLength: 10 },
	// The jwt plugin's /token route would hand out session JWTs, which must never
	// be accepted as access tokens. mcp() issues the access tokens instead.
	disabledPaths: ["/token"],
	// A person stays signed in for one day, and the clock restarts each hour of
	// use. A stolen cookie therefore stops working soon.
	session: { expiresIn: 60 * 60 * 24, updateAge: 60 * 60 },
	// Many Worker copies run at once, so the counters live in D1, where every copy
	// sees the same numbers. Memory would give each copy its own, weaker count.
	rateLimit: {
		enabled: true,
		storage: "database",
		window: 60,
		max: 60,
		// Guessing passwords is the attack that matters, so these are much tighter.
		customRules: {
			"/sign-in/email": { window: 60, max: 5 },
			"/sign-up/email": { window: 60, max: 5 },
		},
	},
};
