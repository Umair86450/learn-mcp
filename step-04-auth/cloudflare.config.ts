import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live.
		name: "learn-mcp-step-04",
		// Today's date in UTC. A date ahead of UTC is rejected on deploy.
		compatibilityDate: "2026-12-23",
		entrypoint,
		env: {
			// Where the notes live. Every copy of the Worker reads the same store.
			// The id only names the namespace, so it is not a secret.
			NOTES: bindings.kv({ id: "2cfa99636d874ee58976fe6b129f8917" }),
			// Better Auth keeps users, sessions and companies here. Notes stay in KV.
			// The id only names the database, so it is not a secret.
			// Secrets: set with `cf workers secrets update`, or in .dev.vars locally.
			BETTER_AUTH_SECRET: bindings.secret(),
			// The public address of this Worker, with no trailing slash.
			BETTER_AUTH_URL: bindings.secret(),
			DB: bindings.d1({
				id: "7eb42652-f507-42d3-8afc-04abf8c12f5c",
				name: "learn-mcp-step-04-auth",
			}),
		},
	},
});
