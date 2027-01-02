#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const M = require("./core.js");

const help = [
  "Markdown Move Preview · dry run, no files changed",
  "  node cli.cjs --demo",
  '  node cli.cjs --root notes --from Drafts/Ideas.md --to "Public/New Ideas.md"',
  "  node cli.cjs --root examples/atlas --from Field --to Library/Field --format json",
  "",
  "  --root DIR        folder containing UTF-8 .md files, default .",
  "  --from PATH       current note or directory relative to root",
  "  --to PATH         proposed full relative path, including the new note name",
  "  --alternative PATH  compare another destination (repeat up to 7 times)",
  "  --format TYPE     summary (default), json, csv, markdown or mermaid",
  "  --format patch     Git diff of all verified link edits at the ORIGINAL paths",
  "                     includes nearby text. Check and apply in a copy before moving",
  "  --rewrite NOTE    print a revised Markdown copy, selecting one ORIGINAL relative path",
  "  --mask            replace paths with IDs and remove destinations and fixes",
  "  --strict          exit 1 for newly broken, ambiguous or retargeted links",
  "                    in comparisons, exit 1 for any risky or invalid option",
  "  --demo            use the built-in field atlas instead of reading files",
  "  -h, --help        show usage",
  "",
  "Use forward slashes in --from and --to. Reports go to stdout. Errors exit 2."
].join("\n") + "\n";

const errors = {
  "patch-flags": "Use --format patch with just one move, without --mask or --strict.",
  "patch-limit": "Patch exceeds 32 MiB.",
  "patch-path": "Unsafe or case-colliding patch paths. Export individual notes.",
  "patch-lines": "Patch export needs LF or CRLF, no NUL. Try an individual copy.",
  "rewrite-source": "Choose the exact original source path of an indexed note.",
  "rewrite-flags": "Use --rewrite for one destination, without format, mask or strict flags.",
  "stale-note": "Source links have changed. Reload the folder.",
  "rewrite-unsafe": "Some links could not be verified. No copy generated.",
  "rewrite-none": "The selected note has no new link risks.",
  "option-count": "Compare 2 to 8 destinations, including --to.",
  "option-duplicate": "Use distinct destinations.",
  "option-format": "Compare with summary, json, markdown or csv. Use mermaid with one destination.",
  "no-notes": "No Markdown notes found.",
  "invalid-path": "Use relative paths with forward slashes, without dot segments or control characters.",
  "unknown-source": "No note or folder matches --from exactly.",
  "need-extension": "The new note path must end in .md.",
  "no-change": "Choose a different destination.",
  "descendant": "A directory cannot move inside itself.",
  "collision": "A note or directory conflicts with the destination.",
  "bad-encoding": "A note is not plain UTF-8 text.",
  "too-many-notes": "The library exceeds 5,000 notes.",
  "too-many-links": "The library exceeds 50,000 links.",
  "long-link": "A destination exceeds 2,048 characters.",
  "note-too-large": "One note exceeds 1 MiB.",
  "too-large": "The library exceeds 32 MiB.",
  "graph-limit": "The diagram exceeds 120 distinct edges. Use JSON or CSV.",
  "root": "Choose a readable directory. Symbolic link roots are unsupported.",
  "read": "Could not read a directory or note. Check permissions.",
  "limit": "More than 100,000 directory entries. Choose a smaller folder.",
  "args": "Invalid or repeated argument. See --help."
};

function options(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return { help: true };
  const opts = { format: "summary", alternatives: [] }, seen = new Set();
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (seen.has(k) && k !== "--alternative") throw Error("args");
    seen.add(k);
    if (["--mask", "--strict", "--demo"].includes(k)) { opts[k.slice(2)] = true; continue; }
    if (!["--root", "--from", "--to", "--format", "--alternative", "--rewrite"].includes(k)) throw Error("args");
    const v = argv[++i];
    if (!v || v.startsWith("--")) throw Error("args");
    if (k === "--alternative") opts.alternatives.push(v);
    else opts[k.slice(2)] = v;
  }
  if (!["summary", "json", "csv", "markdown", "mermaid", "patch"].includes(opts.format)) throw Error("args");
  if (opts.demo ? (opts.root || opts.from || opts.to) : (!opts.from || !opts.to)) throw Error("args");
  if (opts.format==="patch" && (opts.mask || opts.strict || opts.alternatives.length)) throw Error("patch-flags");
  if (opts.rewrite && (seen.has("--format") || opts.alternatives.length || opts.strict || opts.mask))
    throw Error("rewrite-flags");
  if (opts.alternatives.length >= M.MAX_OPTIONS) throw Error("option-count");
  if (opts.alternatives.length && opts.format === "mermaid") throw Error("option-format");
  return opts;
}

// Only paths returned by the directory iterator are opened. The proposed
// destination and every scanned link are strings in a hypothetical index.
function readFolder(root, selected, patch) {
  const texts = patch ? new Map() : null;
  let info, text;
  root = path.resolve(root);
  try { info = fs.lstatSync(root); } catch { throw Error("root"); }
  if (!info.isDirectory() || info.isSymbolicLink()) throw Error("root");
  const library = M.collection(), todo = [""];
  let entries = 0;
  while (todo.length) {
    const dir = todo.pop();
    const folder = path.join(root, dir);
    // On Windows a junction can look like an ordinary directory in a Dirent.
    // Recheck with lstat before descending, including in older Node versions.
    const entry = fs.lstatSync(folder);
    if (entry.isSymbolicLink() || !entry.isDirectory()) continue;
    const handle = fs.opendirSync(folder);
    try {
      let item;
      while ((item = handle.readSync())) {
        if (++entries > 100000) throw Error("limit");
        if (item.isSymbolicLink() || M.ignored(item.name)) continue;
        const rel = dir ? dir + "/" + item.name : item.name;
        if (item.isDirectory()) { todo.push(rel); continue; }
        if (!item.isFile() || (!M.isNote(rel) && !M.isExtensionless(rel))) continue;
        const source = path.join(root, rel), stat = fs.lstatSync(source);
        if (!stat.isFile() || stat.isSymbolicLink()) continue;
        if (!M.isNote(rel)) { library.addFileName(rel); continue; }
        if (stat.size > M.MAX_NOTE) throw Error("note-too-large");
        const content = M.decode(fs.readFileSync(source));
        library.add(rel, content);
        texts?.set(rel,content);
        if (rel === selected) text = content;
      }
    } finally { handle.closeSync(); }
  }
  return { vault: library.finish(), text, texts };
}

function main(argv) {
  const opts = options(argv);
  if (opts.help) return process.stdout.write(help);
  const demo = opts.demo ? require("./sample.js") : null;
  const { vault, text, texts } = demo ? {
    texts: new Map(demo.files.map(f=>[f.path,f.text])),
    vault: M.library(demo.files), text: demo.files.find(f => f.path === opts.rewrite)?.text
  } : readFolder(opts.root || ".", opts.rewrite, opts.format==="patch");
  const from = demo?.from ?? opts.from, to = demo?.to ?? opts.to;
  if (opts.format==="patch") {
    process.stdout.write(M.linkPatch(vault,from,to,texts).text);
    return;
  }
  if (opts.rewrite) {
    const copy = M.rewrite(vault, from, to, opts.rewrite, text);
    process.stdout.write(copy.text);
    return;
  }
  if (opts.alternatives.length) {
    const comparison = M.compareMoves(vault, from, [to, ...opts.alternatives], opts.mask);
    process.stdout.write(M.comparisonText(comparison, opts.format));
    if (opts.strict && comparison.options.some(row => row.issue || row.atRisk)) process.exitCode = 1;
    return;
  }
  const result = M.preview(vault, from, to);
  const publish = opts.mask ? M.mask(result) : result;
  const content = opts.format === "json" ? JSON.stringify(publish, null, 2) + "\n" : M[opts.format](publish);
  process.stdout.write(content);
  if (opts.strict && result.atRisk) process.exitCode = 1;
}
try { main(process.argv.slice(2)); }
catch (error) {
  const key = Object.hasOwn(errors, error.message) ? error.message : "read";
  console.error("MarkdownMove: " + errors[key]);
  process.exitCode = 2;
}
