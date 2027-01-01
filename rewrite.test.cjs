"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const M = require("./core.js");
const sample = require("./sample.js");
const cli = (...args) => spawnSync(process.execPath, ["cli.cjs", ...args], { cwd: __dirname, encoding: "utf8" });
const note = (path, text = "") => ({ path, text });
const { from, to } = sample;

test("all four affected notes produce seven edits, preserving original files and the existing risk", () => {
  const vault = M.library(sample.files), report = M.preview(vault, from, to);
  const before = JSON.stringify(report);
  const affected = new Set(report.rows.filter(M.isHazard).map(r => r.source));
  let count = 0;
  const moved = sample.files.map(f => {
    if (!affected.has(f.path)) return f;
    const copy = M.rewrite(vault, from, to, f.path, f.text);
    count += copy.edits.length;
    assert.equal(copy.after, f.path === from ? to : f.path);
    return note(copy.after, copy.text);
  });
  assert.equal(count, 7);
  assert.equal(affected.size, 4);
  assert.equal(JSON.stringify(report), before);
  const after = M.library(moved);
  assert.deepEqual(after.references.filter(r => !r.initial.path).map(r => r.token.destination), ["Equipment"]);
  assert.match(moved.find(f => f.path === to).text, /\.\.\/Field\/Weather\.md#wind/);
  assert.match(moved.find(f => f.path === "Index.md").text, /\[\[Drafts\/Survey\]\]/);
});

test("same-line destinations use original UTF-16 columns, keeping BOM, aliases, titles and mixed newlines", () => {
  const input = "\uFEFF🐿 [a](<T.md#part> \"label\") ![[ T |name]] [c](T.md?q=2#spot)\r\n" +
    "<!-- [a](T.md) -->\r`[[T]]`\n[again](T.md)";
  const v = M.library([note("Index.md", input), note("T.md")]);
  const result = M.rewrite(v, "T.md", "Folder/Long Name.md", "Index.md", input);
  assert.equal(result.edits.length, 4);
  assert.equal(result.text, "\uFEFF🐿 [a](<Folder/Long%20Name.md#part> \"label\") ![[ Folder/Long Name |name]] [c](Folder/Long%20Name.md?q=2#spot)\r\n" +
    "<!-- [a](T.md) -->\r`[[T]]`\n[again](Folder/Long%20Name.md)");
});

test("folder moves fix inbound and outbound links independently and preserve literal files", () => {
  const text = "[x](../Home.md) [literal](LABEL)\n[[./Next]]";
  const inbound = "[x](A/X.md)";
  const v = M.library([note("A/X.md", text), note("Home.md", inbound), note("A/Next.md")], ["A/LABEL"]);
  assert.equal(M.rewrite(v, "A", "B/A", "A/X.md", text).text, text.replace("../Home", "../../Home"));
  assert.equal(M.rewrite(v, "A", "B/A", "Home.md", inbound).text, "[x](B/A/X.md)");
});

test("never export stale positions, unknown sources, unchanged notes or incomplete repairs", () => {
  const v = M.library(sample.files), f = sample.files[0];
  for (const text of ["", " " + f.text.replace("Walk", "Walk later"), f.text + "\n[[new]]"]) {
    assert.throws(() => M.rewrite(v, from, to, f.path, text), /stale-note/);
  }
  assert.throws(() => M.rewrite(v, from, to, to, f.text), /rewrite-source/);
  const unchanged = sample.files.find(n => n.path === "Archive/Weather.md");
  assert.throws(() => M.rewrite(v, from, to, unchanged.path, unchanged.text), /rewrite-none/);
  const long = "[a](X.md) [b](X.md#" + "r".repeat(2020) + ")";
  const tricky = M.library([note("X.md"), note("I.md", long)]);
  assert.throws(() => M.rewrite(tricky, "X.md", "N".repeat(50) + ".md", "I.md", long), /rewrite-unsafe/);
});

test("output size limit is measured in bytes as well as code units", () => {
  const input = "[x](T.md)\n" + "a".repeat(M.MAX_NOTE - 10);
  assert.equal(Buffer.byteLength(input), M.MAX_NOTE);
  const v = M.library([note("I.md", input), note("T.md")]);
  assert.throws(() => M.rewrite(v, "T.md", "文档.md", "I.md", input), /note-too-large/);
});

test("CLI emits exactly one fresh copy from an enumerated source, and rejects ambiguous flags", () => {
  const source = "Index.md";
  const full = path.join(__dirname, "examples/atlas", source), before = fs.readFileSync(full);
  const args = ["--root", "examples/atlas", "--from", from, "--to", to, "--rewrite"];
  const out = cli(...args, source);
  assert.equal(out.status, 0);
  assert.equal(out.stdout, cli("--demo", "--rewrite", source).stdout);
  assert.deepEqual(fs.readFileSync(full), before);
  assert.equal(out.stdout, M.rewrite(M.library(sample.files), from, to, source, before.toString()).text);
  for (const extra of [["../README.md"], [to], [source, "--mask"], [source, "--strict"],
    [source, "--format", "json"], [source, "--alternative", "Other.md"]]) {
    const bad = cli(...args, ...extra);
    assert.equal(bad.status, 2);
    assert.equal(bad.stdout, "");
    assert.doesNotMatch(bad.stderr, /Field atlas|README\.md|[A-Za-z]:\\/);
  }
});
