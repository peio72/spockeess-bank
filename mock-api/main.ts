import { createServer, type IncomingMessage } from "node:http";
import { type ApiResponse, createBankApi } from "./api";

// Not PORT: `npm run dev` starts the app beside the API, and Next reads PORT for itself.
const PORT = Number(process.env.MOCK_API_PORT ?? 4000);
// Only this machine can reach the bank: it has no authentication.
const HOST = "127.0.0.1";
// Far above any request of the app: a larger body is refused before it is read in full.
const MAX_BODY_BYTES = 64 * 1024;
/** Optional delay before each answer, to see the app's loading states as on a real network. */
const DELAY_MS = Number(process.env.MOCK_API_DELAY_MS ?? 0);

const handle = createBankApi(() => ({ now: new Date().toISOString(), newId: () => crypto.randomUUID() }), {
  allowReset: process.env.MOCK_API_ALLOW_RESET === "1",
});

class TooLarge extends Error {}

/** The JSON body of a request: undefined when there is none, an error when it is not JSON or too large. */
async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new TooLarge();
    chunks.push(Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString("utf8");
  return text === "" ? undefined : JSON.parse(text);
}

const server = createServer(async (request, response) => {
  let answer: ApiResponse;
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    answer = handle({
      method: request.method ?? "GET",
      path: url.pathname,
      body: await readBody(request),
      origin: request.headers.origin,
    });
  } catch (error) {
    answer =
      error instanceof TooLarge
        ? { status: 413, body: { error: "too-large" } }
        : { status: 400, body: { error: "bad-request" } };
  }
  if (DELAY_MS > 0) await new Promise((resolve) => setTimeout(resolve, DELAY_MS));

  if (answer.body === undefined) {
    response.writeHead(answer.status).end();
  } else {
    response.writeHead(answer.status, { "Content-Type": "application/json" }).end(JSON.stringify(answer.body));
  }
  console.log(`${request.method} ${request.url} ${answer.status}`);
});

server.listen(PORT, HOST, () => console.log(`Mock bank API on http://${HOST}:${PORT}`));
