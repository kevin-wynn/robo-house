import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { experimental_readRawConfig } from "wrangler";
import worker from "./index.mjs";

const site = "https://robo-house.com";
const note = { name: "Sam Lee", email: "sam+work@example.com", message: "Hey Kevin!\nLet’s talk.", website: "" };

async function submit({
  fields, body = JSON.stringify({ ...note, ...fields }), origin = site,
  path = "/api/postcard", method = "POST", allowed = true, fail = false,
} = {}) {
  const mail = [];
  const request = new Request(site + path, {
    method,
    headers: {
      Origin: origin,
      "CF-Connecting-IP": "192.0.2.1",
      "Content-Type": "application/json",
      "Content-Length": String(method === "GET" ? 0 : Buffer.byteLength(body)),
    },
    body: method === "GET" ? undefined : body,
  });
  const response = await worker.fetch(request, {
    LIMIT: { async limit() { return { success: allowed }; } },
    MAIL: {
      async send(message) {
        mail.push(message);
        if (fail) throw new Error("private provider detail");
        return { messageId: "id" };
      },
    },
  });
  return { response, mail };
}

test("Cloudflare restricts the mail binding to Kevin’s Bad Catch inbox", () => {
  const config = fileURLToPath(new URL("./wrangler.toml", import.meta.url));
  const { rawConfig } = experimental_readRawConfig({ config });
  assert.deepEqual(rawConfig.send_email, [{ name: "MAIL", destination_address: "kevin@badcatch.com" }]);
});

test("sends one postcard to Kevin with the visitor as Reply-To", async () => {
  const { response, mail } = await submit();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { sent: true });
  assert.equal(mail.length, 1);
  assert.equal(mail[0].to, "kevin@badcatch.com");
  assert.equal(mail[0].from, "postcard@post.robo-house.com");
  assert.equal(mail[0].replyTo, note.email);
  assert.ok(mail[0].text.includes(note.name));
  assert.ok(mail[0].text.includes(note.message));
});

for (const [reason, options] of Object.entries({
  "wrong route": { path: "/api/unrelated" },
  "wrong method": { method: "GET" },
  "foreign origin": { origin: site + ".example.org" },
  "invalid JSON": { body: "{" },
  "filled honeypot": { fields: { website: "https://example.com" } },
  "header injection": { fields: { email: "a@example.org\r\nBcc: b@example.org" } },
  "invalid email": { fields: { email: "no-at-sign" } },
  "blank name": { fields: { name: "   " } },
  "blank message": { fields: { message: "\n\t " } },
  "non-text message": { fields: { message: ["unexpected"] } },
  "long message": { fields: { message: "a".repeat(2001) } },
})) {
  test(`rejects ${reason} without sending`, async () => {
    const { response, mail } = await submit(options);
    assert.equal(mail.length, 0);
    assert.ok(response.status >= 400 && response.status < 500);
  });
}

test("rate limiting stops delivery", async () => {
  const { response, mail } = await submit({ allowed: false });
  assert.equal(response.status, 429);
  assert.equal(mail.length, 0);
});

test("failed delivery never reports success or exposes the provider error", async () => {
  const { response, mail } = await submit({ fail: true });
  assert.equal(mail.length, 1);
  assert.ok(response.status >= 500);
  assert.doesNotMatch(await response.text(), /private provider detail|"sent"\s*:\s*true/);
});
