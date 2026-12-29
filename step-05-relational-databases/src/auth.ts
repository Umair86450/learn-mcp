// Better Auth: the sign-in server. It lives in the same Worker as /mcp and keeps
// users, sessions and companies in D1. Notes stay in KV.
import { env } from "cloudflare:workers";
import { betterAuth } from "better-auth";
import { authPlugins, sharedAuthOptions } from "./auth-plugins.ts";

// Where this Worker is reached, such as https://learn-mcp-step-05.<you>.workers.dev
export const baseUrl = env.BETTER_AUTH_URL;
// The address of the protected resource. A token is made for this address only,
// so a token meant for another server is refused here (the "audience" check).
export const mcpResource = `${baseUrl}/mcp`;

// Every user gets a personal company on their first sign-in and is its admin.
// Later steps add invitations, so a company can have members as well.
async function createPersonalCompany(user: { id: string; name: string }): Promise<void> {
	await auth.api.createOrganization({
		body: {
			name: `${user.name}'s company`,
			slug: `personal-${user.id.toLowerCase()}`,
			// Only allowed on the server, never from a browser request.
			userId: user.id,
		},
	});
}

// The company a new session starts in: the first one the user belongs to.
async function firstCompanyOf(userId: string): Promise<string | undefined> {
	const row = await env.DB.prepare(
		"SELECT organizationId FROM member WHERE userId = ?1 ORDER BY createdAt LIMIT 1",
	)
		.bind(userId)
		.first<{ organizationId: string }>();
	return row?.organizationId;
}

export const auth = betterAuth({
	baseURL: baseUrl,
	secret: env.BETTER_AUTH_SECRET,
	// D1 is detected from the binding.
	database: env.DB,
	...sharedAuthOptions,
	// Only our own address may make browser requests that change things.
	trustedOrigins: [baseUrl],
	advanced: {
		// The session cookie: https only, hidden from page scripts, and not sent
		// along with requests that another website starts.
		useSecureCookies: baseUrl.startsWith("https://"),
		defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
		// Cloudflare puts the caller's real address in this header, which the
		// rate limit needs to tell callers apart.
		ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
	},
	plugins: authPlugins(mcpResource, firstCompanyOf),
	databaseHooks: {
		user: {
			create: {
				after: async (user) => {
					await createPersonalCompany(user);
				},
			},
		},
		session: {
			create: {
				before: async (session) => {
					const activeOrganizationId = await firstCompanyOf(session.userId);
					return { data: { ...session, activeOrganizationId } };
				},
			},
		},
	},
});
