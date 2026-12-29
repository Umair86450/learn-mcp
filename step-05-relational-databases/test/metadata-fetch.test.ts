import { afterEach, expect, it, vi } from "vite-plus/test";
import { fetchClientMetadataResource } from "../src/metadata-fetch.ts";

const CLIENT = "https://app.example.com/client.json";

// Replaces the network, so each test decides what the "client's server" answers.
function serverAnswers(response: Response) {
	const stub = vi.fn(() => Promise.resolve(response));
	vi.stubGlobal("fetch", stub);
	return stub;
}

afterEach(() => vi.unstubAllGlobals());

it("reads a normal metadata document", async () => {
	serverAnswers(new Response('{"client_name":"App"}', { status: 200 }));
	const response = await fetchClientMetadataResource(CLIENT);
	expect(response.status).toBe(200);
	expect(await response.text()).toBe('{"client_name":"App"}');
});

// A redirect could lead to a host nobody checked, so each kind is refused.
for (const status of [301, 302, 303, 307, 308]) {
	it(`refuses a ${status} redirect`, async () => {
		serverAnswers(new Response(null, { status, headers: { location: "https://other.example/" } }));
		await expect(fetchClientMetadataResource(CLIENT)).rejects.toThrow("redirect");
	});
}

// 304 is the answer to a cache check (If-None-Match). It is not a redirect.
it("lets 304 Not Modified through", async () => {
	serverAnswers(new Response(null, { status: 304 }));
	const response = await fetchClientMetadataResource(CLIENT, {
		headers: { "if-none-match": '"v1"' },
	});
	expect(response.status).toBe(304);
});

it("never follows redirects by itself", async () => {
	const stub = serverAnswers(new Response("{}", { status: 200 }));
	await fetchClientMetadataResource(CLIENT);
	expect(stub.mock.calls[0]).toEqual([
		expect.any(URL),
		expect.objectContaining({ redirect: "manual" }),
	]);
});

it("refuses plain http, passwords in the address, and private hosts", async () => {
	const stub = serverAnswers(new Response("{}"));
	for (const bad of [
		"http://app.example.com/client.json",
		"https://user:pass@app.example.com/client.json",
		"https://localhost/client.json",
		"https://127.0.0.1/client.json",
		"https://169.254.169.254/latest/meta-data",
		"https://10.0.0.5/client.json",
	]) {
		await expect(fetchClientMetadataResource(bad)).rejects.toThrow();
	}
	// None of them reached the network.
	expect(stub).not.toHaveBeenCalled();
});

it("refuses a document that is too large", async () => {
	serverAnswers(new Response("x".repeat(70 * 1024)));
	await expect(fetchClientMetadataResource(CLIENT)).rejects.toThrow("too large");
});
