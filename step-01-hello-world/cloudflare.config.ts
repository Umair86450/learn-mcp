import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live.
		name: "learn-mcp-step-01",
		// Today's date in UTC. A date ahead of UTC is rejected on deploy.
		compatibilityDate: "2026-12-21",
		entrypoint,
	},
});
