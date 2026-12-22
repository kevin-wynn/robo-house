// @ts-check
const inbox = "kevin@robo-house.com";
const address = /^[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

/** @param {Request} request */
async function readCard(request) {
  if (!request.body) return null;
  // Bound the input even if the request arrived without Content-Length.
  const decoder = new TextDecoder();
  let bytes = 0, body = "";
  for await (const chunk of request.body) {
    bytes += chunk.byteLength;
    if (bytes > 16384) return null;
    body += decoder.decode(chunk, { stream: true });
  }
  const { name, email, message, website } = JSON.parse(body + decoder.decode());
  if (website || typeof name !== "string" || typeof email !== "string" || typeof message !== "string") return null;
  if (!name.trim() || name.length > 80 || /[\r\n]/.test(name)) return null;
  if (email.length > 254 || !address.test(email)) return null;
  if (!message.trim() || message.length > 2000) return null;
  return { name: name.trim(), email, message: message.trim() };
}

/** @param {number} status */
const reject = (status) => Response.json({ sent: false }, { status });

export default {
  /** @param {Request} request @param {PostcardEnv} env */
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/postcard") return reject(404);
    if (request.method !== "POST") return reject(405);
    if (request.headers.get("Origin") !== url.origin) return reject(403);
    if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") return reject(415);

    try {
      const key = request.headers.get("CF-Connecting-IP") || "unknown";
      if (!(await env.LIMIT.limit({ key })).success) return reject(429);
      const card = await readCard(request).catch(() => null);
      if (!card) return reject(400);

      const result = await env.MAIL.send({
        from: "postcard@post.robo-house.com",
        to: inbox,
        replyTo: card.email,
        subject: "A postcard from Robo House",
        text: card.name + " <" + card.email + ">\n\n" + card.message,
      });
      if (!result.messageId) return reject(502);
      return Response.json({ sent: true });
    } catch {
      // Never echo a provider error or log the contents of a postcard.
      return reject(503);
    }
  },
};
