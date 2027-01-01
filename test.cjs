"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const S = require("./scan.js");
const M = require("./core.js");
const sample = require("./sample.js");
const build = require("./build.cjs");

const note = (path, text = "") => ({ path, text });
const check = (files, from, to) => M.preview(M.library(files), from, to);
const example = () => check(sample.files, sample.from, sample.to);
const move = (text, to, target = "B.md") => check([note("A.md", text), note(target)], target, to);

test("bundled demo is byte-identical to the six included notes", () => {
  for (const item of sample.files) {
    assert.equal(fs.readFileSync(path.join(__dirname, "examples/atlas", item.path), "utf8").replaceAll("\r\n", "\n"), item.text);
  }
  const r = example();
  assert.equal(r.notes, 6); assert.equal(r.links, 13);
  assert.deepEqual(r.counts, { broken: 5, retargeted: 1, ambiguous: 1, existing: 1, resolved: 1, stable: 4 });
  assert.equal(r.atRisk, 7); assert.equal(r.affectedNotes, 4); assert.equal(r.suggestions, 7);
});
test("all seven repairs restore their exact logical targets in a separately parsed copy", () => {
  const before = example();
  const files = sample.files.map(file => {
    const lines = file.text.split("\n");
    const rows = before.rows.filter(r => r.source === file.path && r.suggestion).reverse();
    for (const r of rows) {
      const line = lines[r.line - 1], at = r.column - 1;
      assert.equal(line.slice(at, at + r.destination.length), r.destination);
      lines[r.line - 1] = line.slice(0, at) + r.suggestion + line.slice(at + r.destination.length);
    }
    return note(file.path === sample.from ? sample.to : file.path, lines.join("\n"));
  });
  const after = M.library(files);
  for (const r of before.rows.filter(M.isHazard)) {
    const fixed = after.references.find(x => x.path === r.sourceAfter && x.token.line === r.line);
    assert.equal(fixed.initial.path, r.expected);
  }
  assert.equal(after.references.filter(x => !x.initial.path).length, 1);
  assert.ok(files.find(f => f.path === "Index.md").text.includes('Archive/Survey.md#north-loop "map"'));
  assert.ok(files.find(f => f.path === sample.to).text.includes("[[../Field/Permit|paper copy]]"));
});
test("moving a source can silently retarget a still-valid relative link", () => {
  const r = check([note("A/Main.md", "[keep](Next.md#data)"), note("A/Next.md"), note("B/Next.md")],
    "A/Main.md", "B/Entry.md");
  const row = r.rows[0];
  assert.equal(row.status, "retargeted");
  assert.equal(row.after, "B/Next.md");
  assert.equal(row.expected, "A/Next.md");
  assert.equal(row.suggestion, "../A/Next.md#data");
});
test("moving a folder leaves internal relative destinations intact", () => {
  const r = check([note("one/a.md", "[b](sub/b.md) [root](../root.md)"), note("one/sub/b.md", "[a](../a.md)"),
    note("root.md", "[b](one/sub/b.md)")], "one", "older/one");
  assert.equal(r.move.moved, 2);
  assert.equal(r.counts.stable, 2);
  assert.deepEqual(r.rows.filter(M.isHazard).map(x => x.suggestion).sort(), ["../../root.md", "older/one/sub/b.md"]);
});
test("root-exact wiki precedence catches shadowing; duplicate suffixes remain ambiguous", () => {
  const r = check([note("index.md","[[Map]] [[Sub/Map]]"),note("Sub/Map.md"),note("Draft.md")], "Draft.md", "Map.md");
  assert.equal(r.rows[0].status, "retargeted"); assert.equal(r.rows[0].suggestion, "Sub/Map");
  assert.equal(r.rows[1].status, "stable");
  const other = check([note("index.md","[[Map]]"),note("Sub/Map.md"),note("Draft.md")], "Draft.md", "Alt/Map.md");
  assert.equal(other.rows[0].status, "ambiguous"); assert.equal(other.rows[0].afterState, "ambiguous");
});
test("suffix lookup compares complete path segments with deterministic case folding", () => {
  const out = check([note("index.md", "[[notES/Plan]] [[Plan]] [[LAN]] [case](folder/notes/plan.md)"),
    note("Folder/Notes/Plan.md")], "Folder", "Archive/Folder");
  assert.deepEqual(out.rows.map(x => x.status), ["stable", "stable", "existing", "existing"]);
  assert.equal(out.rows[0].before, "Folder/Notes/Plan.md");
});
test("self-links, relative roots and unicode paths get rechecked suggestions", () => {
  const r = check([note("D/编辑.md", "[me](编辑.md#top) [root](/D/编辑.md) [[./编辑#开头|我]]")], "D/编辑.md", "New/图 (1).md");
  assert.equal(r.atRisk, 3);
  assert.equal(r.rows[0].suggestion, "%E5%9B%BE%20%281%29.md#top");
  assert.equal(r.rows[1].suggestion, "/New/%E5%9B%BE%20%281%29.md");
  assert.equal(r.rows[2].suggestion, "./图 (1)#开头");
});
test("URI-encoded spaces, titles, literal parentheses and queries preserve destinations", () => {
  const r = move('[a](A%20(2).md?tab=1#chapter "secret") [b](<A (2).md> "note") [[A (2)|alias]]',
    "plans/Final #1.md", "A (2).md");
  assert.equal(r.links, 3); assert.equal(r.suggestions, 3);
  assert.equal(r.rows[0].suggestion, "plans/Final%20%231.md?tab=1#chapter");
  assert.equal(r.rows[1].suggestion, "plans/Final%20%231.md");
  assert.equal(r.rows[2].suggestion, "plans/Final %231");
});
test("pre-existing unresolved and newly resolved links stay outside risk counts", () => {
  const r = move("[old](no.md) [new](C.md) [[Other]]", "C.md");
  assert.equal(r.atRisk, 0); assert.equal(r.counts.resolved, 1); assert.equal(r.counts.existing, 2);
  assert.equal(r.rows[1].beforeState, "missing"); assert.equal(r.rows[1].after, "C.md");
  assert.ok(r.rows.every(row => row.suggestion === null));
});
test("moving up a level flags paths that would leave the selected root", () => {
  const r = check([note("sub/a.md","[path](../ref.md)"),note("ref.md")], "sub/a.md","a.md");
  assert.equal(r.rows[0].afterState, "outside");
  assert.equal(r.rows[0].suggestion, "./ref.md");
});
test("fences, code spans, comments, front matter, escaped openers and assets are skipped", () => {
  const text = [
    "\uFEFF---", "links: [[Meta]]", "---", "`[[code]]` ``[x](Hidden.md)``", "    [[Indented]]",
    "```md", "[x](hidden.md)", "```", "~~~", "[[no]]", "~~~", "\\[[escaped]] \\[x](bad.md)",
    "<!-- [[comment]]", "[link](hidden.md) --> [ok](Good.md)", "![[pic.png]] ![x](x.jpg)",
    "[x](https://example.org/p.md) [x](//outside/a.md) [m](mailto:xx@example.org)",
    "[ref][id] [[#self]] [a](#heading)", "![[Good#Heading|Shown]]"
  ].join("\r\n");
  const refs = S.scan(text);
  assert.deepEqual(refs.map(x => x.destination), ["Good.md", "Good#Heading"]);
  assert.deepEqual(refs.map(x => x.line), [14,18]);
});
test("locations are one-based UTF-16 columns after BOM removal on LF, CRLF and CR input", () => {
  for (const end of ["\r\n","\n","\r"]) {
    const line = "🐦 [[B#one|x]] and [x](B.md) [y](<B.md>)";
    const refs = S.scan("\uFEFFstart" + end + line);
    assert.deepEqual(refs.map(x => x.column), [line.indexOf("B#") + 1,line.indexOf("B.md") + 1,line.lastIndexOf("B.md") + 1]);
    assert.ok(refs.every(x => x.line === 2));
  }
});
test("bad percent escapes are represented without opening an external path", () => {
  const r = move("[bad](%GG.md) [up](../../outside.md) [m](B.md)", "Z.md");
  assert.deepEqual(r.rows.map(x => x.beforeState), ["invalid", "outside", "ok"]);
  assert.equal(r.suggestions, 1);
});
test("a new folder must be distinct, collision free and outside its old subtree", () => {
  const v = M.library([note("one/a.md"),note("two/b.md"),note("root.md")]);
  for (const [a,b,code] of [["one","one",/no-change/],["one","one/sub",/descendant/],
    ["one","two",/collision/],["one","root.md/inner",/collision/],["one/a.md","Two/B.MD",/collision/],
    ["one/a.md","new",/need-extension/],["unknown","other",/unknown-source/]]) {
    assert.throws(() => M.preview(v,a,b),code);
  }
  for (const n of ["../x.md","a//x.md","C:/x.md","/B.md",".git/head.md","node_modules/x.md","a/./x.md","a\\x.md","x\u202e.md"]) {
    assert.throws(() => M.preview(v,"root.md",n),/invalid-path/);
  }
});
test("invalid notes, duplicate keys and excessive inputs fail before a report", () => {
  assert.throws(() => M.library([]), /no-notes/);
  assert.throws(() => M.library([note("X.md"),note("X.md")]), /duplicate/);
  assert.throws(() => M.library([note("X.md"),note("X.md/Y.md")]), /collision/);
  assert.throws(() => M.library([note("X.md", "\0")]), /bad-encoding/);
  assert.throws(() => M.decode(Uint8Array.of(255)), /bad-encoding/);
  assert.throws(() => M.decode(new Uint8Array(M.MAX_NOTE+1)), /note-too-large/);
  assert.throws(() => S.scan("猫".repeat(350000)), /note-too-large/);
  assert.throws(() => S.scan("[[A]][[B]]",1), /too-many-links/);
  assert.throws(() => S.scan("[x](" + "x".repeat(2049) + ")"), /long-link/);
  assert.throws(() => S.scan("[[" + "x".repeat(2049) + "]]"), /long-link/);
  assert.throws(() => M.library(Array.from({length:M.MAX_NOTES+1},(_,i)=>note(i+".md"))), /too-many-notes/);
});
test("report projections omit prose and aliases, masking removes all destinations", () => {
  const files = [note("Project/私密.md","SECRET BODY\n[[Secret#frag|hidden alias]]"),note("Secret.md")];
  const r = check(files, "Secret.md","new/Result.md");
  assert.doesNotMatch(JSON.stringify(r),/SECRET BODY|hidden alias/);
  const x = M.mask(r);
  const contents = JSON.stringify(x) + M.summary(x) + M.csv(x) + M.mermaid(x);
  assert.doesNotMatch(contents, /私密|Secret|Project|Result|hidden alias|frag|SECRET BODY/);
  assert.equal(x.masked,true); assert.equal(x.rows[0].suggestion,null);
  assert.equal(x.rows[0].expected,x.rows[0].before);
  assert.equal(JSON.stringify(M.mask(x)),JSON.stringify(x));
});
test("masking keeps logical identity across a retargeting without mutating the input", () => {
  const r = example(), state = JSON.stringify(r);
  const m = M.mask(r), row = m.rows.find(x => x.status === "retargeted");
  assert.notEqual(row.after,row.expected);
  assert.equal(row.before,row.expected); assert.equal(row.source,row.sourceAfter);
  assert.equal(state,JSON.stringify(r));
});
test("CSV quotes separators and prefixes potential spreadsheet formulas", () => {
  const r = check([note(' =SUM(1,2).md','[test](B.md)'),note("B.md")],"B.md","+name.md");
  const text = M.csv(r);
  assert.ok(text.includes("\"' =SUM(1,2).md\"")); assert.ok(text.includes("\"'+name.md\""));
  assert.equal(r.rows[0].source," =SUM(1,2).md");
});
test("Mermaid uses deterministic node IDs, groups duplicate edges and restricts label syntax", () => {
  const flow = M.mermaid(example());
  assert.equal((flow.match(/ -->/g)||[]).length,6);
  assert.match(flow,/broken x2/);
  const unsafe = move("[[B]]", 'x/%%{init}"><script>.md');
  assert.doesNotMatch(M.mermaid(unsafe),/%%|<script>|init}/);
  assert.match(M.mermaid(move("[[B]]","sub/B.md")),/No newly endangered links/);
  const big = check([note("x.md"), ...Array.from({length:M.MAX_EDGES+1},(_,i)=>note(i+".md","[[x]]"))], "x.md","y.md");
  assert.throws(() => M.mermaid(big), /graph-limit/);
});
test("the review includes an exact Mermaid block and prioritizes working links that drift", () => {
  const r = example(), review = M.markdown(r);
  assert.ok(review.includes("```mermaid\n"+M.mermaid(r)+"```"));
  assert.ok(review.indexOf("| retargeted |") < review.indexOf("| broken |"));
  assert.equal(review,fs.readFileSync(path.join(__dirname,"examples/review.md"),"utf8").replaceAll("\r\n","\n"));
  const masked = M.markdown(M.mask(r));
  assert.match(masked,/Names hidden/);
  assert.doesNotMatch(masked,/\.md|Weather|wind|Survey|Suggested destination/);
  assert.doesNotMatch(M.markdown(move("[[B]]","sub/B.md")),/mermaid|Original location/);
});
test("review output bounds long lists and keeps punctuation inside table cells", () => {
  const source = "a```|<img>.md";
  const report = check([note(source,"[[B]]\n".repeat(200)),note("B.md")],"B.md","new.md");
  const review = M.markdown(report);
  assert.match(review,/Showing 25 of 200/);
  assert.match(review,/%60%60%60%7C%3Cimg%3E/);
  assert.doesNotMatch(review,/```|<img>|mermaid/);
  assert.equal((review.match(/^\| broken \|/gm)||[]).length,25);
  assert.ok(review.split("\n").filter(line => line.startsWith("|")).every(line => line.split("|").length===7));
});
test("repaired wiki names encode edge spaces and separators exactly once", () => {
  const r = move("[[B#Section|alias]]", " 新#图%.md");
  assert.equal(r.suggestions, 1);
  assert.equal(decodeURIComponent(r.rows[0].suggestion), " 新#图%#Section");
  const reader = M.library([note("A.md","[["+r.rows[0].suggestion+"|alias]]"), note(" 新#图%.md")]);
  assert.equal(reader.references[0].initial.path, " 新#图%.md");
});
test("control characters in fragments never enter terminal suggestions", () => {
  const r = move("[[B#\u001b[31m]]", "C.md");
  assert.equal(r.atRisk,1);
  assert.equal(r.suggestions,0);
  assert.doesNotMatch(M.summary(r),/\u001b/);
});
test("literal extensionless targets win for Markdown while wikilinks still find notes", () => {
  const text = "[legal](LICENSE) [root](/LICENSE#section) [encoded](%4cICENSE) [[LICENSE]] [full](LICENSE.md)";
  const v = M.library([note("A.md", text),note("LICENSE.md")], ["LICENSE"]);
  const r = M.preview(v,"LICENSE.md","New.md");
  assert.equal(r.links,2);
  assert.deepEqual(r.rows.map(row => row.destination),["LICENSE","LICENSE.md"]);
  assert.deepEqual(r.rows.map(row => row.suggestion),["New","New.md"]);
});
test("an extensionless note link still resolves if only a differently cased file exists", () => {
  const v = M.library([note("A.md","[one](Plan) [two](plan) [next](Missing)"),note("Plan.md")], ["plan"]);
  const r = M.preview(v,"Plan.md","Else.md");
  assert.deepEqual(r.rows.map(x=>[x.destination,x.status]),[["Plan","broken"],["Missing","existing"]]);
  assert.equal(r.rows[0].suggestion,"Else.md");
});
test("a moved source can start opening a plain file in place of a Markdown note", () => {
  const v = M.library([note("Old/A.md","[plan](Plan#goal)"),note("Old/Plan.md"),note("New/Plan.md")], ["New/Plan"]);
  const r = M.preview(v,"Old/A.md","New/A.md");
  const row = r.rows[0];
  assert.equal(row.status,"retargeted");
  assert.equal(row.afterState,"file");
  assert.equal(row.after,"New/Plan");
  assert.equal(row.suggestion,"../Old/Plan.md#goal");
  assert.doesNotMatch(JSON.stringify(M.mask(r)),/Old|New|Plan|goal/);
});
test("extensionless files follow their directory and prevent invalid proposed locations", () => {
  const v = M.library([note("Start.md","[old](dest/Plan) [doc](source/Plan)"),note("source/Note.md")],
    ["source/Plan","license","other/deeper/Makefile"]);
  const r = M.preview(v,"source","dest");
  assert.equal(r.links,1);
  assert.equal(r.rows[0].status,"resolved");
  assert.equal(r.rows[0].after,"dest/Plan");
  assert.equal(r.rows[0].afterState,"file");
  for (const target of ["license","other","other/deeper/Makefile/sub"]) {
    assert.throws(()=>M.preview(v,"source",target),/collision/);
  }
});
test("shuffling inputs leaves the complete report and diagram unchanged", () => {
  const r = check(sample.files.slice().reverse(), sample.from, sample.to);
  assert.deepEqual(r,example()); assert.equal(M.mermaid(r),M.mermaid(example()));
});
test("portable build embeds exactly four pinned scripts and makes no external requests", () => {
  const page = build();
  assert.equal(page,build());
  assert.equal(M.VERSION,require("./package.json").version);
  assert.doesNotMatch(page,/<script\s+src=|<link rel="stylesheet"/);
  assert.match(page,/connect-src 'none'/);
  const tags = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(tags.length,4);
  for (const tag of tags) {
    const digest = crypto.createHash("sha256").update(tag[1]).digest("base64");
    assert.ok(page.includes("'sha256-" + digest + "'"));
  }
});
