"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const sample = require("./sample.js");
const M = require("./core.js");

function run(args, code = 0, cwd = __dirname) {
  const p = spawnSync(process.execPath, [path.join(__dirname, "cli.cjs"), ...args],
    { cwd, encoding: "utf8", timeout: 15000, windowsHide: true });
  assert.ifError(p.error);
  assert.equal(p.status, code, p.stderr || args.join(" "));
  if (code === 2) {
    assert.equal(p.stdout, "");
    assert.match(p.stderr, /^MarkdownMove: [^\n]+\n$/);
    return p.stderr;
  }
  assert.equal(p.stderr, "");
  return p.stdout;
}
function sandbox(t, files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "markdown-move-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  for (const [name, data] of Object.entries(files)) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
  }
  return dir;
}
const atlas = ["--root", "examples/atlas", "--from", sample.from, "--to", sample.to];
const small = ["--from", "a.md", "--to", "b.md"];

test("help works from an empty working folder and shows all report options", t => {
  const h = run(["--help"], 0, sandbox(t));
  for (const arg of ["--demo", "--mask", "--format", "--strict", "--from", "--to"]) assert.ok(h.includes(arg));
  assert.equal(h, run(["-h"]));
});
test("the real directory and the embedded example yield identical reports in all formats", () => {
  for (const format of ["summary", "json", "csv", "markdown", "mermaid"]) {
    const args = ["--format", format];
    assert.equal(run([...atlas, ...args]), run(["--demo", ...args]));
  }
});
test("strict mode returns the full report before exiting 1", () => {
  const data = run([...atlas, "--strict", "--format", "json"], 1);
  assert.equal(data, run([...atlas, "--format", "json"]));
  assert.equal(JSON.parse(data).suggestions, 7);
});
test("a broken link that already existed does not fail a strict run", t => {
  const dir = sandbox(t, { "a.md": "[[unknown]]" });
  assert.match(run([...small, "--strict"], 0, dir), /1 already unresolved/);
});
test("masking removes names and fragments in every format without relaxing strict mode", () => {
  for (const fmt of ["summary", "json", "csv", "markdown", "mermaid"]) {
    const text = run(["--demo", "--mask", "--strict", "--format", fmt], 1);
    assert.match(text, /Note 00\d/);
    assert.doesNotMatch(text, /Route|Field|Survey|Index|Weather|wind|loop|Archive|\.md\b/);
  }
});
test("a UTF-8 folder simulation keeps originals, titles, aliases and directory entries untouched", t => {
  const source = "\uFEFF[路线](%E5%B1%B1/%E5%9B%BE.md#top \"title\")\r\n[[山/图|标签]]\r\n";
  const dir = sandbox(t, { "山/图.md": "map", "出发.md": source });
  const listing = () => fs.readdirSync(dir, { recursive: true }).sort();
  const before = listing();
  const r = JSON.parse(run(["--root",dir,"--from","山","--to","新 山","--format","json"]));
  assert.equal(r.move.type, "folder");
  assert.equal(r.atRisk, 2);
  assert.deepEqual(r.rows.map(x => x.suggestion), ["%E6%96%B0%20%E5%B1%B1/%E5%9B%BE.md#top","新 山/图"]);
  assert.deepEqual(listing(), before);
  assert.equal(fs.readFileSync(path.join(dir,"出发.md"), "utf8"), source);
  assert.equal(fs.readFileSync(path.join(dir,"山/图.md"), "utf8"), "map");
});
test("invalid argument combinations, duplicates and absent values produce no report", () => {
  for (const args of [[],["--demo","--root","."],["--demo","--to","else.md"],["--from","a.md","--to"],
    ["--demo","--demo"],["--demo","--format","xml"],["--demo","--write"],["--format","--demo"]]) {
    assert.match(run(args,2),/argument/);
  }
});
test("input failures never echo private paths or note content", t => {
  const dir = sandbox(t, { "private-name.md":"private-body" });
  for (const root of ["private-name.md", "private-missing"]) {
    const message = run(["--root", root, ...small], 2, dir);
    assert.match(message, /directory/);
    assert.ok(!message.includes(dir));
    assert.doesNotMatch(message, /private-/);
  }
  assert.match(run(small, 2, dir), /matches --from/);
  assert.match(run(["--from","private-name.md","--to","../x.md"], 2, dir), /relative paths/);
});
test("a folder without supported notes is rejected; hidden and dependency folders are ignored", t => {
  const dir = sandbox(t, {".config/a.md":"x","node_modules/pkg/test.md":"y","draft.txt":"z",".hidden.md":"w"});
  assert.match(run(small, 2, dir), /No Markdown/);
  fs.writeFileSync(path.join(dir,"a.md"),"[[draft]]");
  assert.match(run(small, 0, dir),/^1 note \/ 1 link/);
});
test("a file named LICENSE is recognized without parsing non-note bytes", t => {
  const dir = sandbox(t,{"a.md":"[terms](LICENSE) [build](nested/Makefile) [go](Guide)",
    "LICENSE":Buffer.from([0,255]),"nested/Makefile":Buffer.alloc(M.MAX_NOTE+1,255),"Guide.md":"index"});
  const data = JSON.parse(run([...small,"--format","json","--strict"],0,dir));
  assert.equal(data.notes,2);
  assert.equal(data.links,1);
  assert.equal(data.rows[0].before,"Guide.md");
  assert.equal(data.counts.existing,0);
  assert.doesNotMatch(JSON.stringify(data),/LICENSE|Makefile/);
});
test("NUL bytes, invalid UTF-8 and oversized notes fail before printing a partial report", t => {
  const dir = sandbox(t, {"a.md":"[[z]]"});
  for (const bad of [Buffer.from([255,254]),"x\0y",Buffer.alloc(M.MAX_NOTE+1,65)]) {
    fs.writeFileSync(path.join(dir,"z.md"), bad);
    assert.match(run(small, 2, dir), /UTF-8|1 MiB/);
  }
});
test("directory symlinks and Windows junctions are skipped and cannot be used as roots", t => {
  const dir = sandbox(t, {"a.md":"[[outside]]"});
  const other = sandbox(t, {"outside.md":"unrelated"});
  const link = path.join(dir, "linked");
  fs.symlinkSync(other, link, process.platform === "win32" ? "junction" : "dir");
  assert.match(run(small, 0, dir),/^1 note \/ 1 link/);
  assert.match(run(["--root",link,"--from","outside.md","--to","x.md"],2),/Symbolic link/);
  assert.match(run(["--root",link+path.sep,"--from","outside.md","--to","x.md"],2),/Symbolic link/);
});
test("a graph exceeding the edge limit still has a complete JSON report", t => {
  const files = { "a.md":"map" };
  for (let i=0; i<=M.MAX_EDGES; i++) files["ref"+i+".md"]="[[a]]";
  const dir = sandbox(t,files);
  assert.match(run([...small,"--format","mermaid"],2,dir),/120 distinct/);
  assert.equal(JSON.parse(run([...small,"--format","json"],0,dir)).atRisk,M.MAX_EDGES+1);
});
