import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

export default defineConfig({
	test: {
		// The first call to the Worker loads Better Auth. On a cold start that can
		// pass the default 5 seconds, so the first test sometimes timed out.
		testTimeout: 20_000,
	},
	plugins: [
		cloudflareTest({
			config: true,
			// Placeholders for the two secrets, so the tests need no .dev.vars file.
			// They are not real secrets and protect nothing.
			miniflare: {
				bindings: {
					BETTER_AUTH_SECRET: "test-only-secret-test-only-secret-1234",
					BETTER_AUTH_URL: "http://localhost",
				},
			},
		}),
	],
});
