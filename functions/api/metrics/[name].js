// Cloudflare counts accepted POSTs by path and status. No event store or logging.
const site = "https://robo-house.com";
const paths = new Set([
  "/api/metrics/badcatch-click",
  "/api/metrics/backbar-click",
  "/api/metrics/project-click",
  "/api/metrics/email-click",
]);

/** @param {{ request: Request }} context */
export async function onRequest({ request }) {
  const url = new URL(request.url);
  if (url.origin !== site || !paths.has(url.pathname) || url.search) {
    return new Response(null, { status: 404 });
  }
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }
  if (request.headers.get("Origin") !== site) return new Response(null, { status: 403 });
  // A zero-length POST can still have a stream. Reject the first chunk if present.
  const length = request.headers.get("Content-Length");
  if ((length !== null && length !== "0") || (request.body && !(await request.body.getReader().read()).done)) {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 204 });
}
