// Used only by `npx auth generate`, which cannot load the Worker's auth.ts
// (it imports "cloudflare:workers"). It has the same plugins and placeholder
// values, because the plugins alone decide the tables. Never deployed.
import { DatabaseSync } from "node:sqlite";
import { betterAuth } from "better-auth";
import { authPlugins, sharedAuthOptions } from "./src/auth-plugins.ts";

export const auth = betterAuth({
	// An empty in-memory SQLite only tells the CLI which SQL dialect to write (D1 is SQLite).
	database: new DatabaseSync(":memory:"),
	baseURL: "http://localhost:5173",
	secret: "only-for-schema-generation",
	...sharedAuthOptions,
	plugins: authPlugins("http://localhost:5173/mcp", () => Promise.resolve(undefined)),
});
