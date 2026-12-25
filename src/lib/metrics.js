// Only the four fixed paths are counted. Never send a destination or form data.
const site = "https://robo-house.com";

/** @param {HTMLAnchorElement} link */
function metric(link) {
  if (link.protocol === "mailto:") return "email-click";
  if (link.origin === site || !["https:", "http:"].includes(link.protocol)) return;
  if (link.hostname === "badcatch.com") return "badcatch-click";
  if (link.hostname === "thebackbar.app") return "backbar-click";
  return "project-click";
}

export function trackHomeClicks() {
  if (location.origin !== site) return;
  /** @type {NodeListOf<HTMLAnchorElement>} */
  const links = document.querySelectorAll("#projects a.site-link, a[href^='mailto:']");
  for (const link of links) {
    const name = metric(link);
    if (!name) continue;

    /** @param {MouseEvent} event */
    function record(event) {
      if (!event.isTrusted || event.defaultPrevented) return;
      if (event.type === "auxclick" && event.button !== 1) return;
      // CORS mode keeps the Origin header with no-referrer. Never wait on navigation.
      void fetch(site + "/api/metrics/" + name, {
        method: "POST", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
        keepalive: true, redirect: "error",
      }).catch(() => {});
    }

    link.addEventListener("click", record);
    link.addEventListener("auxclick", record);
  }
}
