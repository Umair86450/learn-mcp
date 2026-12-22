import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live.
		name: "learn-mcp-step-03",
		// Today's date in UTC. A date ahead of UTC is rejected on deploy.
		compatibilityDate: "2026-12-22",
		entrypoint,
		env: {
			// Where the notes live. Every copy of the Worker reads the same store.
			// The id only names the namespace, so it is not a secret.
			NOTES: bindings.kv({ id: "8d85e43b0afd4b27acf76140e8a14262" }),
		},
	},
});
