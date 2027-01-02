(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./scan.js"));
  else root.MarkdownMove = make(root.MoveScan);
})(this, function (S) {
  "use strict";
  const VERSION = "0.4.0";
  const MAX_NOTES = 5000, MAX_BYTES = 32 * 1024 * 1024, MAX_PATH = 512;
  const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const folded = s => s.normalize("NFC").toLowerCase();
  const parent = p => p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
  const parts = p => p ? p.split("/") : [];
  const ignored = part => part.startsWith(".") || part === "node_modules";
  const isNote = path => /\.md$/i.test(path) && !path.split("/").some(ignored);
  const isExtensionless = path => path.length <= MAX_PATH &&
    !path.slice(path.lastIndexOf("/") + 1).includes(".") && !path.split("/").some(ignored);
  const encoder = new TextEncoder();

  function valid(path) {
    if (typeof path !== "string" || !path || path.length > MAX_PATH || /[\ud800-\udfff]/u.test(path) ||
        /[\\\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(path) ||
        path.split("/").some(part => !part || ignored(part) || /^[a-z]:/i.test(part))) throw Error("invalid-path");
    return path;
  }
  function decode(bytes) {
    if (bytes.byteLength > S.MAX_NOTE) throw Error("note-too-large");
    try { return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
    catch { throw Error("bad-encoding"); }
  }

  // Indexing is separate from simulation. Original note bodies can be released
  // immediately after scanning, even if the user tries many destinations.
  const indexed = new WeakMap();
  function collection() {
    const entries = new Map(), literalFiles = new Set();
    let size = 0, links = 0;
    // Read names only. A Markdown link to an existing Makefile or LICENSE
    // should never be inferred to mean Makefile.md or LICENSE.md.
    function addFileName(path) {
      if (!isExtensionless(path)) return;
      try { valid(path); } catch { return; }
      if (literalFiles.size >= 100000) throw Error("limit");
      literalFiles.add(path);
    }
    function add(path, text) {
      valid(path);
      if (!isNote(path)) throw Error("not-markdown");
      if (entries.has(path)) throw Error("duplicate");
      if (entries.size >= MAX_NOTES) throw Error("too-many-notes");
      if (typeof text !== "string" || text.length > S.MAX_NOTE) throw Error("note-too-large");
      const bytes = encoder.encode(text).length;
      if (size + bytes > MAX_BYTES) throw Error("too-large");
      const tokens = S.scan(text, S.MAX_LINKS - links);
      entries.set(path, tokens);
      links += tokens.length;
      size += bytes;
    }
    function finish() {
      if (!entries.size) throw Error("no-notes");
      const paths = [...entries.keys()].sort(compare), dirs = new Set();
      for (const path of paths) {
        for (let dir = parent(path); dir; dir = parent(dir)) {
          if (dirs.has(dir)) break;
          if (entries.has(dir) || literalFiles.has(dir)) throw Error("collision");
          dirs.add(dir);
        }
      }
      const index = lookup(paths, literalFiles);
      const references = [];
      for (const path of paths) {
        for (const token of entries.get(path)) {
          const initial = resolve(index, path, token);
          if (initial.state !== "file") references.push({ path, token, initial });
        }
      }
      const vault = { paths, directories: [...dirs].sort(compare), references, bytes: size, literalFiles };
      indexed.set(vault, new Map(entries));
      return vault;
    }
    return { add, addFileName, finish };
  }
  function library(files, otherNames = []) {
    const set = collection();
    for (const name of otherNames) set.addFileName(name);
    for (const file of files) set.add(file.path, file.text);
    return set.finish();
  }

  function lookup(paths, literalFiles) {
    const exact = new Set(paths), wiki = new Map(), endings = [];
    for (const path of paths) {
      const key = folded(path);
      wiki.set(key, wiki.has(key) ? null : path);
      // Reverse components once. A suffix lookup is a binary search even if many
      // files share a name. A trailing slash keeps "a" distinct from "ab".
      endings.push({ key: key.split("/").reverse().join("/") + "/", path });
    }
    endings.sort((a, b) => compare(a.key, b.key));
    return { exact, wiki, endings, literalFiles };
  }
  const found = path => ({ state: "ok", path });
  const unresolved = state => ({ state, path: null });
  function uniqueSuffix(endings, target) {
    const key = target.split("/").reverse().join("/") + "/";
    let lo = 0, hi = endings.length;
    while (lo < hi) {
      const i = (lo + hi) >>> 1;
      if (endings[i].key < key) lo = i + 1;
      else hi = i;
    }
    if (!endings[lo]?.key.startsWith(key)) return unresolved("missing");
    if (endings[lo + 1]?.key.startsWith(key)) return unresolved("ambiguous");
    return found(endings[lo].path);
  }

  function resolve(index, source, token) {
    if (!token || token.invalid) return unresolved("invalid");
    const wiki = token.kind === "wiki", rooted = token.path.startsWith("/");
    const explicit = /^\.\.?\//.test(token.path);
    const base = rooted || (wiki && !explicit) ? [] : parts(parent(source));
    for (const part of token.path.split("/")) {
      if (part === "..") {
        if (!base.length) return unresolved("outside");
        base.pop();
      } else if (part && part !== ".") base.push(part);
    }
    if (!base.length) return unresolved("missing");
    let target = base.join("/");
    if (!wiki && index.literalFiles.has(target)) return { state: "file", path: target };
    if (!/\.md$/i.test(target)) target += ".md";
    if (!wiki) return index.exact.has(target) ? found(target) : unresolved("missing");
    const key = folded(target);
    if (index.wiki.has(key)) return index.wiki.get(key) ? found(index.wiki.get(key)) : unresolved("ambiguous");
    if (rooted || explicit || token.path.includes("../")) return unresolved("missing");
    return uniqueSuffix(index.endings, key);
  }

  function simulate(vault, from, to) {
    valid(from); valid(to);
    if (from === to) throw Error("no-change");
    const file = vault.paths.includes(from);
    if (!file && !vault.directories.includes(from)) throw Error("unknown-source");
    if (file && !isNote(to)) throw Error("need-extension");
    if (!file && folded(to).startsWith(folded(from) + "/")) throw Error("descendant");
    const dest = folded(to);
    if ([...vault.paths, ...vault.directories].some(p => p !== from && folded(p) === dest)) throw Error("collision");
    const mapping = new Map(), held = new Set(), targets = new Set();
    const literalFiles = new Set();
    for (const path of vault.literalFiles) {
      const selected = !file && path.startsWith(from + "/");
      const mapped = selected ? to + path.slice(from.length) : path;
      const key = folded(mapped);
      if (!selected && (key === dest || key.startsWith(dest + "/"))) throw Error("collision");
      literalFiles.add(mapped);
      held.add(key);
    }
    let moved = 0;
    for (const p of vault.paths) {
      const selected = file ? p === from : p.startsWith(from + "/");
      const q = selected ? valid(to + p.slice(from.length)) : p;
      if (selected) {
        moved++;
        if (targets.has(folded(q))) throw Error("collision");
        targets.add(folded(q));
      } else held.add(folded(p));
      mapping.set(p, q);
    }
    for (const q of targets) {
      if (held.has(q)) throw Error("collision");
      for (let dir = parent(q); dir; dir = parent(dir)) {
        if (targets.has(dir) || held.has(dir)) throw Error("collision");
      }
    }
    return { mapping, moved, file, literalFiles };
  }

  function relative(source, target) {
    const base = parts(parent(source)), route = parts(target);
    let common = 0;
    while (common < base.length && common < route.length - 1 && base[common] === route[common]) common++;
    return [...Array(base.length - common).fill(".."), ...route.slice(common)].join("/");
  }
  function encodePath(path) {
    return path.split("/").map(s => encodeURIComponent(s).replace(/[!'()*]/g,
      c => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
  }
  function replacement(token, source, expected, index) {
    const wiki = token.kind === "wiki";
    const rooted = token.path.startsWith("/");
    const explicit = /^\.\.?\//.test(token.path);
    let name = rooted ? "/" + expected : wiki && !explicit ? expected : relative(source, expected);
    if (explicit && !name.startsWith("../")) name = "./" + name;
    if (wiki) {
      if (!/\.md$/i.test(token.path) && !name.slice(name.lastIndexOf("/") + 1, -3).includes(".")) name = name.slice(0, -3);
      // Preserve readable Unicode while protecting wiki separators.
      name = name !== name.trim() ? encodePath(name) :
        name.replace(/[%#?|[\]<>:]/g, c => encodeURIComponent(c));
    } else name = encodePath(name);
    const value = name + token.suffix;
    if (value.length > S.MAX_DEST || /[\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(value)) return null;
    const check = S.target(value, token.kind);
    if (!check || resolve(index, source, { ...check, kind: token.kind }).path !== expected) return null;
    return value;
  }

  const hazards = new Set(["broken", "retargeted", "ambiguous"]);
  const isHazard = row => hazards.has(row.status);
  function evaluate(vault, from, to, detailed) {
    const { mapping, moved, file, literalFiles } = simulate(vault, from, to);
    const index = lookup([...mapping.values()], literalFiles);
    const counts = { broken: 0, retargeted: 0, ambiguous: 0, existing: 0, resolved: 0, stable: 0 };
    const affected = new Set();
    let suggestions = 0;
    const rows = [];
    for (const { path, token, initial } of vault.references) {
      const sourceAfter = mapping.get(path);
      const final = resolve(index, sourceAfter, token);
      const expected = initial.path ? mapping.get(initial.path) : null;
      let status;
      if (!expected) status = final.path ? "resolved" : "existing";
      else if (final.path === expected) status = "stable";
      else if (final.path) status = "retargeted";
      else status = final.state === "ambiguous" ? "ambiguous" : "broken";
      counts[status]++;
      const need = hazards.has(status);
      if (need) affected.add(path);
      if (!detailed) continue;
      const suggestion = need ? replacement(token, sourceAfter, expected, index) : null;
      if (suggestion) suggestions++;
      rows.push({ status, source: path, sourceAfter, line: token.line, column: token.column,
        kind: token.kind, destination: token.destination, before: initial.path, beforeState: initial.state,
        expected, after: final.path, afterState: final.state, suggestion });
    }
    return { tool: "MarkdownMove", version: VERSION, masked: false,
      move: { type: file ? "note" : "folder", from, to, moved },
      notes: vault.paths.length, links: vault.references.length, counts,
      atRisk: counts.broken + counts.retargeted + counts.ambiguous,
      affectedNotes: affected.size, suggestions, rows };
  }

  // Explicit, one-note operation. Paths are index keys, never filesystem requests.
  // Re-scan the supplied source and the finished copy, including ignored literal
  // destinations, so a replacement cannot consume a neighbor or change link syntax.
  function prepareRewrite(vault, from, to) {
    const { mapping, literalFiles } = simulate(vault,from,to);
    return {mapping, index:lookup([...mapping.values()],literalFiles), initial:lookup(vault.paths,vault.literalFiles)};
  }
  function rewrite(vault, from, to, source, text) {
    return rewriteOne(vault,source,text,prepareRewrite(vault,from,to));
  }
  function rewriteOne(vault,source,text,{mapping,index,initial}) {
    const original = indexed.get(vault)?.get(source);
    if (!original || typeof text !== "string") throw Error("rewrite-source");
    const tokens = S.scan(text);
    if (tokens.length !== original.length || tokens.some((v, i) => {
      const old = original[i];
      return old.line !== v.line || old.column !== v.column || old.kind !== v.kind || old.destination !== v.destination;
    })) throw Error("stale-note");

    const after = mapping.get(source);
    const breaks = /\r\n?|\n/g;
    let line = 1, offset = text.startsWith("\uFEFF") ? 1 : 0, last = 0;
    const out = [], edits = [], modified = new Map();
    let size = text.length;
    for (const [i, token] of tokens.entries()) {
      const prior = resolve(initial, source, token);
      if (!prior.path || prior.state === "file") continue;
      const expected = mapping.get(prior.path);
      if (resolve(index, after, token).path === expected) continue;
      const value = replacement(token, after, expected, index);
      if (!value) throw Error("rewrite-unsafe");
      while (line < token.line) {
        if (!breaks.exec(text)) throw Error("stale-note");
        line++;
        offset = breaks.lastIndex;
      }
      const at = offset + token.column - 1;
      if (at < last || !text.startsWith(token.destination, at)) throw Error("stale-note");
      size += value.length - token.destination.length;
      if (size > S.MAX_NOTE) throw Error("note-too-large");
      out.push(text.slice(last, at), value);
      last = at + token.destination.length;
      const edit = { line, column: token.column, before: token.destination, value, expected };
      edits.push(edit);
      modified.set(i, edit);
    }
    if (!edits.length) throw Error("rewrite-none");
    out.push(text.slice(last));
    const copy = out.join("");
    const check = S.scan(copy);
    if (check.length !== tokens.length || check.some((v, i) => {
      const old = tokens[i], edit = modified.get(i);
      if (v.kind !== old.kind || v.line !== old.line) return true;
      if (!edit) return v.destination !== old.destination;
      return v.destination !== edit.value || resolve(index, after, v).path !== edit.expected;
    })) throw Error("rewrite-unsafe");
    return { source, after, edits, text: copy };
  }

  // A patch edits the original paths. Renaming is a separate user action.
  // Every replacement stays on the same line, so both hunk ranges coincide.
  function linkPatch(vault, from, to, texts) {
    const report = preview(vault,from,to);
    if (!report.atRisk) throw Error("rewrite-none");
    if (report.atRisk !== report.suggestions) throw Error("rewrite-unsafe");
    const needed = new Set(report.rows.filter(isHazard).map(row=>row.source));
    const sources = [], chunks = [], aliases = new Set();
    const plan = prepareRewrite(vault,from,to);
    let bytes = 0, edits = 0;
    function add(s) {
      bytes += encoder.encode(s).length;
      if (bytes > MAX_BYTES) throw Error("patch-limit");
      chunks.push(s);
    }
    for (const path of vault.paths) {
      const key = folded(path);
      if (aliases.has(key)) throw Error("patch-path");
      aliases.add(key);
    }
    for (const source of needed) {
      if (source.split("/").some(p=>/[<>:"|?*]|[. ]$/.test(p) ||
          /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p))) throw Error("patch-path");
      const original = texts.get(source);
      if (typeof original !== "string") throw Error("stale-note");
      if (original.includes("\0") || /\r(?!\n)/.test(original)) throw Error("patch-lines");
      const copy = rewriteOne(vault,source,original,plan);
      const old = original.split("\n"), fresh = copy.text.split("\n");
      const total = old.length - Number(original.endsWith("\n"));
      if (fresh.length !== old.length) throw Error("rewrite-unsafe");
      const changed = [...new Set(copy.edits.map(e=>e.line-1))];
      const windows = [];
      for (const line of changed) {
        const start = Math.max(0,line-3), end = Math.min(total,line+4);
        const prev = windows.at(-1);
        if (prev && prev.end >= start) prev.end=end;
        else windows.push({start,end});
      }
      const a = '"a/'+source+'"', b = '"b/'+source+'"';
      add("diff --git "+a+" "+b+"\n--- "+a+"\n+++ "+b+"\n");
      const write = (prefix,lines,i) => add(prefix+lines[i]+"\n"+
        (i===lines.length-1 ? "\\ No newline at end of file\n" : ""));
      for (const {start,end} of windows) {
        const range = (start+1)+","+(end-start);
        add("@@ -"+range+" +"+range+" @@\n");
        for (let i=start; i<end;) {
          if (old[i]===fresh[i]) { write(" ",old,i++); continue; }
          const begin=i;
          while (i<end && old[i]!==fresh[i]) write("-",old,i++);
          for (let j=begin; j<i; j++) write("+",fresh,j);
        }
      }
      edits+=copy.edits.length;
      sources.push({ source, after:copy.after, edits:copy.edits.length, hunks:windows.length });
    }
    if (edits!==report.atRisk || sources.length!==report.affectedNotes) throw Error("rewrite-unsafe");
    return {sources, edits, bytes, text:chunks.join("")};
  }

  function preview(vault, from, to) { return evaluate(vault, from, to, true); }

  // Each destination starts with exactly the same original index. A count-only
  // simulation avoids building link rows or suggested rewrites for every option.
  const MAX_OPTIONS = 8;
  const moveErrors = new Set(["invalid-path", "no-change", "need-extension", "collision", "descendant"]);
  function compareMoves(vault, from, paths, masked = false) {
    valid(from);
    if (!vault.paths.includes(from) && !vault.directories.includes(from)) throw Error("unknown-source");
    if (!Array.isArray(paths) || paths.length < 2 || paths.length > MAX_OPTIONS ||
        paths.some(p => typeof p !== "string")) throw Error("option-count");
    if (new Set(paths).size !== paths.length) throw Error("option-duplicate");
    const options = paths.map((to, i) => {
      const row = { option: i + 1, to: masked ? null : to };
      try {
        const r = evaluate(vault, from, to, false);
        return { ...row, issue: null, atRisk: r.atRisk, affectedNotes: r.affectedNotes, ...r.counts };
      } catch (e) {
        if (!moveErrors.has(e.message)) throw e;
        // A path that failed validation must not introduce control characters
        // into a report. Keep its input number so it can still be corrected.
        if (e.message === "invalid-path") row.to = null;
        return { ...row, issue: e.message };
      }
    });
    options.sort((a,b) => {
      if (a.issue || b.issue) return Number(!!a.issue) - Number(!!b.issue) || a.option - b.option;
      return a.atRisk - b.atRisk || a.retargeted - b.retargeted ||
        a.affectedNotes - b.affectedNotes || a.option - b.option;
    });
    return { tool:"MarkdownMove", version:VERSION, format:"markdown-move-comparison/1",
      masked: !!masked, from: masked ? null : from, notes:vault.paths.length, links:vault.references.length,
      first: options[0].issue ? null : options[0].option, options };
  }

  function maskComparison(report) {
    return { ...report, masked:true, from:null, options:report.options.map(row => ({ ...row, to:null })) };
  }

  function comparisonText(report, format = "summary") {
    if (format === "json") return JSON.stringify(report, null, 2) + "\n";
    const cols = ["option","to","issue","atRisk","retargeted","broken","ambiguous","affectedNotes","existing","resolved","stable"];
    if (format === "csv") return [cols.join(","), ...report.options.map(row =>
      cols.map(key => cell(row[key])).join(","))].join("\r\n") + "\r\n";
    if (!["summary", "markdown"].includes(format)) throw Error("option-format");
    const md = format === "markdown", lines = [];
    lines.push((md ? "## " : "") + "Compare move destinations", "",
      report.notes + " notes / " + report.links + " links · " +
      (report.first == null ? "No valid destination" : "First by risk count, retargets and affected notes · option " + report.first), "");
    if (md) lines.push("| Option | Destination | Risks | Retargeted | Broken | Ambiguous | Affected notes | Issue |",
      "| ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |");
    for (const row of report.options) {
      const target = row.to == null ? "Option " + row.option : md ? code(row.to) : row.to;
      if (md) lines.push("| " + [row.option, target, row.atRisk, row.retargeted, row.broken, row.ambiguous,
        row.affectedNotes, row.issue].map(x=>x ?? "—").join(" | ") + " |");
      else lines.push(row.option + "\t" + target + "\t" + (row.issue || (row.atRisk + " at risk · " +
        row.retargeted + " retargeted · " + row.broken + " broken · " + row.ambiguous + " ambiguous · " +
        row.affectedNotes + " affected notes")));
    }
    lines.push("", "Independent dry runs. Check the detailed preview before making a move.");
    return lines.join("\n") + "\n";
  }

  // A masked export contains neither paths nor destination strings. Aliases
  // represent the same logical note on both sides of the simulated move.
  function mask(report) {
    if (report.masked) return report;
    const aliases = new Map(), after = new Map();
    const label = path => {
      if (path == null) return null;
      if (!aliases.has(path)) aliases.set(path, "Note " + String(aliases.size + 1).padStart(3, "0"));
      return aliases.get(path);
    };
    for (const row of report.rows) {
      after.set(row.sourceAfter, label(row.source));
      if (row.expected) after.set(row.expected, label(row.before));
    }
    const projected = path => path == null ? null : after.get(path) || label(nullKey(path));
    // Projected-only targets have no original source or incoming link in this report.
    function nullKey(path) { return "\0" + path; }
    const rows = report.rows.map(r => ({ ...r, source: label(r.source), sourceAfter: label(r.source),
      destination: null, before: label(r.before), expected: projected(r.expected),
      after: projected(r.after), suggestion: null }));
    return { ...report, move: { ...report.move, from: null, to: null }, masked: true, rows };
  }

  const columns = ["status", "source", "sourceAfter", "line", "column", "kind", "destination",
    "before", "beforeState", "expected", "after", "afterState", "suggestion"];
  function cell(value) {
      const s = String(value ?? "");
      const protect = /^\s*[=+\-@＝＋－＠]/u.test(s);
      return '"' + (protect ? "'" : "") + s.replaceAll('"', '""') + '"';
  }
  function csv(report) {
    return [columns.join(","), ...report.rows.map(r => columns.map(k => cell(r[k])).join(","))].join("\r\n") + "\r\n";
  }
  function summary(report) {
    const c = report.counts;
    const lines = [
      report.notes + (report.notes === 1 ? " note / " : " notes / ") + report.links +
        (report.links === 1 ? " link / " : " links / ") + report.move.moved + (report.move.moved === 1 ? " note moved" : " notes moved"),
      report.atRisk + " at risk: " + c.broken + " broken, " + c.retargeted + " retargeted, " + c.ambiguous + " ambiguous",
      c.existing + " already unresolved, " + c.resolved + " newly resolved, " + c.stable + " stable"
    ];
    for (const row of report.rows) {
      if (row.status === "stable") continue;
      lines.push(row.status.toUpperCase() + "\t" + row.source + ":" + row.line + ":" + row.column +
        (row.suggestion ? "\t" + row.suggestion : ""));
    }
    return lines.join("\n") + "\n";
  }

  const MAX_EDGES = 120;
  function mermaid(report) {
    // Edges point to intended targets. Generated IDs and a restricted label
    // alphabet keep paths from becoming Mermaid tags, directives or links.
    const nodes = new Map(), edges = new Map();
    function id(path) {
      if (!nodes.has(path)) nodes.set(path, "n" + (nodes.size + 1));
      return nodes.get(path);
    }
    for (const row of report.rows) {
      if (!isHazard(row)) continue;
      const edge = id(row.sourceAfter) + " -->|" + row.status + "| " + id(row.expected);
      if (edges.size >= MAX_EDGES && !edges.has(edge)) throw Error("graph-limit");
      edges.set(edge, (edges.get(edge) || 0) + 1);
    }
    const lines = ["flowchart LR"];
    if (!edges.size) lines.push('  ok["No newly endangered links"]');
    for (const [path, key] of nodes) {
      const name = path.replace(/[^\p{L}\p{M}\p{N} ._/-]/gu, "_");
      lines.push('  ' + key + '["' + key + ' · ' + name + '"]');
    }
    for (const [edge, count] of edges) lines.push("  " + (count === 1 ? edge : edge.replace("| n", " x" + count + "| n")));
    return lines.join("\n") + "\n";
  }
  // Compact, pasteable review for Markdown discussions. Keep paths inside code
  // spans, even when a note name itself contains Markdown or table syntax.
  function code(value) {
      const safe = String(value).replace(/[`|<>\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu,
        char => encodeURIComponent(char));
      return "`" + safe + "`";
  }
  function markdown(report) {
    const c = report.counts;
    const out = ["## Markdown move preview", "",
      report.masked ? "**Names hidden.** Notes moved " + report.move.moved :
        code(report.move.from) + " → " + code(report.move.to), "",
      "**" + report.atRisk + " at risk** across " + report.affectedNotes + " source notes. " +
        c.retargeted + " retargeted, " + c.broken + " broken, " + c.ambiguous + " ambiguous.",
      "Checked " + report.links + " links in " + report.notes + " notes. " +
        c.existing + " already unresolved, " + c.resolved + " newly resolved, " + c.stable + " stable."];
    if (report.atRisk) {
      out.push("", "| Risk | Original location | Opens after move | Intended target |" +
        (report.masked ? "" : " Suggested destination |"),
        "| --- | --- | --- | --- |" + (report.masked ? "" : " --- |"));
      let shown = 0, size = 0;
      for (const status of ["retargeted", "ambiguous", "broken"]) {
        for (const r of report.rows) {
          if (r.status !== status || shown >= 25 || size >= 32000) continue;
          const row = "| " + status + " | " + code(r.source + ":" + r.line + ":" + r.column) +
            " | " + (r.after ? code(r.after) : r.afterState) + " | " + code(r.expected) + " |" +
            (report.masked ? "" : " " + (r.suggestion ? code(r.suggestion) : "Check manually") + " |");
          out.push(row); size += row.length; shown++;
        }
      }
      if (shown !== report.atRisk) out.push("", "Showing " + shown + " of " + report.atRisk +
        " risks. Export JSON or CSV for the full list.");
      if (report.atRisk <= 20) {
        const graph = mermaid(report);
        if (graph.length <= 6000) out.push("", "```mermaid", graph.trimEnd(), "```");
      }
    }
    out.push("", "_Dry run only. Check headings and block references separately._");
    return out.join("\n") + "\n";
  }
  return { VERSION, MAX_OPTIONS, compareMoves, comparisonText, maskComparison, MAX_NOTES, MAX_BYTES, MAX_EDGES, MAX_PATH, MAX_NOTE: S.MAX_NOTE,
    MAX_LINKS: S.MAX_LINKS, ignored, isNote, isExtensionless, valid, decode, collection, library, preview, rewrite,
    mask, linkPatch, isHazard, csv, summary, mermaid, markdown };
});
