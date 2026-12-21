import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live.
		name: "learn-mcp-step-02",
		// Today's date in UTC. A date ahead of UTC is rejected on deploy.
		compatibilityDate: "2026-12-21",
		entrypoint,
		env: {
			// Where the notes live. Every copy of the Worker reads the same store.
			// The id only names the namespace, so it is not a secret.
			NOTES: bindings.kv({ id: "4f056c7a99e94323bc397a60967a4bae" }),
		},
	},
});
