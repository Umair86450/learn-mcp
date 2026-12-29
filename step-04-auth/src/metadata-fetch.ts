// Fetches a client's metadata document (Client ID Metadata Document, "CIMD").
// The client_id is a URL chosen by the other side, so this is the one place
// where our server makes a request to an address that a stranger picked. The
// rules here keep that request safe. The packaged fetcher from
// @better-auth/cimd/node cannot run on Workers (it needs node:dns and node:https).
//
// Why this is safe enough on Workers: a Worker's fetch() reaches only the public
// internet, never a private network, so the DNS-rebinding risk that the packaged
// fetcher guards against (an address that turns private after the check) has no
// private address to land on. We still refuse private-looking hosts and redirects.
import { isPublicRoutableHost } from "@better-auth/core/utils/host";
import type { ClientMetadataResourceFetch } from "@better-auth/oauth-provider";

const MAX_BYTES = 64 * 1024;
const TIMEOUT_MS = 5000;
// A redirect could point at a host we never checked, so every one is refused.
// 304 Not Modified is not a redirect: it is the answer to a cache check
// (If-None-Match) and has no body, so it is let through.
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

function toUrl(input: RequestInfo | URL): URL {
	if (typeof input === "string") {
		return new URL(input);
	}
	// A URL has href, a Request has url.
	return "href" in input ? input : new URL(input.url);
}

// Reads the body but stops as soon as it is larger than MAX_BYTES, so a huge
// answer cannot fill the Worker's memory.
async function readCapped(response: Response): Promise<Uint8Array<ArrayBuffer>> {
	const stream: ReadableStream<Uint8Array> | null = response.body;
	if (!stream) {
		return new Uint8Array(0);
	}
	const reader: ReadableStreamDefaultReader<Uint8Array> = stream.getReader();
	const all = new Uint8Array(MAX_BYTES);
	let total = 0;
	for (;;) {
		const result: ReadableStreamReadResult<Uint8Array> = await reader.read();
		if (result.done) {
			return all.slice(0, total);
		}
		if (total + result.value.byteLength > MAX_BYTES) {
			await reader.cancel();
			throw new Error("Client metadata document is too large.");
		}
		all.set(result.value, total);
		total += result.value.byteLength;
	}
}

export const fetchClientMetadataResource: ClientMetadataResourceFetch = async (input, init) => {
	const url = toUrl(input);
	if (url.protocol !== "https:" || url.username || url.password) {
		throw new Error("Client metadata must come from a plain https address.");
	}
	if (!isPublicRoutableHost(url.hostname)) {
		throw new Error("Client metadata must come from a public host.");
	}
	const response = await fetch(url, {
		...init,
		method: "GET",
		// Never follow a redirect by ourselves: we look at the status below.
		redirect: "manual",
		signal: AbortSignal.timeout(TIMEOUT_MS),
	});
	if (REDIRECTS.has(response.status)) {
		throw new Error("Client metadata must not redirect.");
	}
	// 304 and other empty answers carry no body to read.
	if (response.status === 304) {
		return response;
	}
	return new Response(await readCapped(response), {
		status: response.status,
		statusText: response.statusText,
		headers: response.headers,
	});
};
