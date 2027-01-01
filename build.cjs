"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const read = file => fs.readFileSync(path.join(__dirname, file), "utf8").replace(/\r\n?/g, "\n");
const hash = (data, format) => crypto.createHash("sha256").update(data).digest(format);

function build() {
  let page = read("index.html");
  const scripts = ["scan", "core", "sample", "app"];
  const pins = [];
  for (const module of scripts) {
    const entry = '<script src="' + module + '.js"></script>';
    if (!page.includes(entry)) throw Error("Missing module " + module);
    const source = "\n" + read(module + ".js").replace(/<\/script/gi, "<\\/script");
    pins.push("'sha256-" + hash(source, "base64") + "'");
    page = page.replace(entry, () => "<script>" + source + "</script>");
  }
  page = page.replace('<link rel="stylesheet" href="style.css">', () => "<style>\n" + read("style.css") + "</style>");
  if (!page.includes("connect-src 'none'") || !page.includes("script-src 'self'") ||
      /<script\s+src|<link\s/i.test(page)) throw Error("Unexpected HTML dependencies");
  return page.replace("script-src 'self'", "script-src " + pins.join(" "));
}
if (require.main === module) {
  const to = path.resolve(process.argv[2] || path.join(__dirname, "dist", "MarkdownMove.html"));
  const data = build();
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, data);
  console.log(hash(data, "hex") + "  " + path.basename(to));
}
module.exports = build;
