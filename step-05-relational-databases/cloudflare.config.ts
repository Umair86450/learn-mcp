import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live.
		name: "learn-mcp-step-05",
		// Today's date in UTC. A date ahead of UTC is rejected on deploy.
		compatibilityDate: "2026-12-29",
		entrypoint,
		env: {
			// Where the notes live. Every copy of the Worker reads the same store.
			// The id only names the namespace, so it is not a secret.
			NOTES: bindings.kv({ id: "step05-placeholder-remove-with-notes" }),
			// Better Auth keeps users, sessions and companies here. Notes stay in KV.
			// The id only names the database, so it is not a secret.
			// Secrets: set with `cf workers secrets update`, or in .dev.vars locally.
			BETTER_AUTH_SECRET: bindings.secret(),
			// The public address of this Worker, with no trailing slash.
			BETTER_AUTH_URL: bindings.secret(),
			DB: bindings.d1({
				id: "7e806a15-2c9f-4ad0-9a73-3c6aa86e886c",
				name: "learn-mcp-step-05-auth",
			}),
		},
	},
});
