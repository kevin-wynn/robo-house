import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/metrics/[name].js";
import { trackHomeClicks } from "../src/lib/metrics.js";

const site = "https://robo-house.com";
const paths = ["badcatch-click", "backbar-click", "project-click", "email-click"]
  .map(name => "/api/metrics/" + name);

function submit(path, options = {}, origin = site) {
  const request = new Request(origin + path, { method: "POST", headers: { Origin: site }, ...options });
  return onRequest({ request });
}

test("only empty same-origin production POSTs count", async () => {
  for (const path of paths) {
    const response = await submit(path);
    assert.equal(response.status, 204);
    assert.equal(response.body, null);
  }
  const post = paths[0];
  assert.equal((await submit(post, { headers: { Origin: site, "Content-Length": "0" } })).status, 204);
  assert.equal((await submit(post, { method: "GET" })).status, 405);
  assert.equal((await submit(post, { body: "data" })).status, 400);
  assert.equal((await submit(post, { headers: { Origin: site, "Content-Length": "1" } })).status, 400);
  for (const headers of [{}, { Origin: "null" }, { Origin: site + ".example" }]) {
    assert.equal((await submit(post, { headers })).status, 403);
  }
  for (const host of ["https://robo-house.pages.dev", "http://robo-house.com", "http://localhost"]) {
    assert.equal((await submit(post, {}, host)).status, 404);
  }
  for (const path of [post + "/", post + "?extra=1", "/api/metrics/unknown", "/api/postcard"]) {
    assert.equal((await submit(path)).status, 404);
  }
});

test("homepage clicks use fixed paths, omit credentials, and leave navigation alone", async t => {
  const links = [
    "https://badcatch.com/", "https://thebackbar.app/", "https://example.com/?private",
    "mailto:example@example.com", site + "/blog/", "javascript:void(0)",
  ].map(href => {
    const events = {};
    return Object.assign(new URL(href), {
      events,
      addEventListener(type, handler) { events[type] = handler; },
    });
  });
  const calls = [];
  globalThis.document = { querySelectorAll(selector) {
    assert.equal(selector, "#projects a.site-link, a[href^='mailto:']");
    return links;
  } };
  globalThis.location = { origin: "https://robo-house.pages.dev" };
  t.after(() => { delete globalThis.document; delete globalThis.location; });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push([url, options]);
    throw new Error("offline");
  });
  trackHomeClicks();
  assert.ok(links.every(link => !link.events.click));
  location.origin = site;
  trackHomeClicks();
  const click = { isTrusted: true, type: "click" };
  for (const { events } of links) events.click?.(click);
  links[0].events.click({ ...click, defaultPrevented: true });
  links[0].events.click({ ...click, isTrusted: false });
  links[0].events.auxclick({ ...click, type: "auxclick", button: 2 });
  links[0].events.auxclick({ ...click, type: "auxclick", button: 1 });
  assert.deepEqual(calls.map(([url]) => url), [...paths, paths[0]].map(path => site + path));
  for (const [, options] of calls) assert.deepEqual(options, {
    method: "POST", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
    keepalive: true, redirect: "error",
  });
});
