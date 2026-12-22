import worker from "./index.mjs";

// astro dev only. Exercise the real validation with no outbox or persistence.
export default {
  name: "postcard-preview",
  hooks: {
    "astro:server:setup"({ server }) {
      server.middlewares.use("/api/postcard", async (req, res) => {
        const request = new Request("http://" + req.headers.host + "/api/postcard", {
          method: req.method,
          headers: req.headers,
          body: req.method === "POST" ? req : undefined,
          duplex: "half",
        });
        const result = await worker.fetch(request, {
          LIMIT: { async limit() { return { success: true }; } },
          MAIL: { async send() { return { messageId: "local-preview" }; } },
        });
        res.writeHead(result.status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ preview: result.ok, sent: false }));
      });
    },
  },
};
