import { createReadStream } from "node:fs";
import { access, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

const host = "127.0.0.1";
const port = Number(process.env.TEST_PORT ?? 4321);
const publicBase = "/prosto-answers";
const outputDirectory = resolve("dist");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://${host}:${port}`);
  if (url.pathname === "/") {
    response.writeHead(308, { location: `${publicBase}/` });
    response.end();
    return;
  }
  if (!url.pathname.startsWith(`${publicBase}/`)) {
    response.writeHead(404).end("Not found");
    return;
  }

  const relative = normalize(
    decodeURIComponent(url.pathname.slice(publicBase.length)),
  ).replace(/^[/\\]+/, "");
  let filePath = resolve(outputDirectory, relative);
  if (
    filePath !== outputDirectory &&
    !filePath.startsWith(`${outputDirectory}${sep}`)
  ) {
    response.writeHead(400).end("Bad request");
    return;
  }

  try {
    if ((await stat(filePath)).isDirectory())
      filePath = join(filePath, "index.html");
    await access(filePath);
    response.writeHead(200, {
      "content-type":
        contentTypes[extname(filePath)] ?? "application/octet-stream",
    });
    createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

server.listen(port, host, () =>
  console.log(`Preview: http://${host}:${port}${publicBase}/`),
);
