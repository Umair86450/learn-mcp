// Who is calling, and for which company. This is the only place that turns a
// verified token into an identity. Tools never take a company or user from their
// input; they read the identity built here.
import { env } from "cloudflare:workers";
import { z } from "zod";

// Ids end up inside KV keys joined by ":", so they may hold no ":" and no
// other odd character. One that did could point at another person's keys.
const safeId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

export const Identity = z.object({
	userId: safeId,
	orgId: safeId,
	role: z.string(),
});
export type Identity = z.infer<typeof Identity>;

// The two claims we rely on: sub is the user, org_id is the company that the
// user chose when they connected (put there by auth-plugins.ts).
const Claims = z.object({ sub: safeId, org_id: safeId });

// The token only says who and which company. The role is looked up in the
// database on every request, so removing or demoting someone works at once.
// Returns null when the token has no company or the user is no longer a member.
export async function resolveIdentity(claims: unknown): Promise<Identity | null> {
	const parsed = Claims.safeParse(claims);
	if (!parsed.success) {
		return null;
	}
	const { sub: userId, org_id: orgId } = parsed.data;
	const row = await env.DB.prepare(
		"SELECT role FROM member WHERE userId = ?1 AND organizationId = ?2",
	)
		.bind(userId, orgId)
		.first<{ role: string }>();
	return row ? { userId, orgId, role: row.role } : null;
}
