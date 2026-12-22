// Local dev server: serves public/ and routes /api/* to the same handlers Vercel runs.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
const PORT = process.env.PORT || 3000;

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname.startsWith("/api/")) {
      const name = url.pathname.slice(5).replace(/[^a-z]/g, "");
      const file = path.resolve("api", `${name}.js`);
      if (!fs.existsSync(file)) return res.writeHead(404).end();
      let raw = "";
      for await (const chunk of req) raw += chunk;
      req.body = raw ? JSON.parse(raw) : {};
      res.status = (c) => ((res.statusCode = c), res);
      res.json = (o) => (res.setHeader("content-type", "application/json"), res.end(JSON.stringify(o)));
      const { default: handler } = await import(file);
      return handler(req, res);
    }
    let p = path.join("public", path.normalize(url.pathname).replace(/^(\.\.[/\\])+/, ""));
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
    if (!fs.existsSync(p)) return res.writeHead(404).end("not found");
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}`));
