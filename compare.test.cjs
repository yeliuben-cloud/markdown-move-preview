"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { spawnSync } = require("node:child_process");
const M = require("./core.js"), demo = require("./sample.js");
const vault = M.library(demo.files);
const choices = [demo.to, "Archive/Route.md", "Field/New.md", "Index.md"];
const compare = (items=choices, mask=false) => M.compareMoves(vault,demo.from,items,mask);
const run = args => spawnSync(process.execPath, [path.join(__dirname,"cli.cjs"),...args],
  {cwd:__dirname, encoding:"utf8", timeout:15000});
const flags = choices.slice(1).flatMap(p=>["--alternative",p]);

test("atlas ranking matches checked-in example, preserves original IDs and keeps collisions separate", () => {
  const c=compare();
  assert.equal(c.first,3);
  assert.deepEqual(c.options.map(o=>[o.option,o.atRisk,o.issue]),[
    [3,4,null],[2,5,null],[1,7,null],[4,undefined,"collision"]
  ]);
  assert.equal(c.links,13);
  assert.equal(M.comparisonText(c,"markdown"),
    fs.readFileSync(path.join(__dirname,"examples/destinations.md"),"utf8").replaceAll("\r\n","\n"));
});

test("evaluate notes and folders against the original library with no accumulated edits", () => {
  const original=structuredClone(vault);
  for (const from of [...vault.paths,...vault.directories]) {
    const ext=vault.paths.includes(from)?".md":"";
    const list=["Workspace/Map","New","Field/Permit","Trail","A/B/C","Drafts/Route","New spot/路线"].map(s=>s+ext);
    for(const paths of [list,[...list].reverse()]) {
      const result=M.compareMoves(vault,from,paths);
      for (const row of result.options) {
        if (row.issue) {
          assert.throws(()=>M.preview(vault,from,paths[row.option-1]), new RegExp(row.issue));
          continue;
        }
        const p=M.preview(vault,from,paths[row.option-1]);
        assert.deepEqual(row,{option:row.option,to:paths[row.option-1],issue:null,
          atRisk:p.atRisk,affectedNotes:p.affectedNotes,...p.counts});
        assert.equal(p.atRisk,p.rows.filter(M.isHazard).length);
      }
    }
  }
  assert.deepEqual(vault,original);
});

test("equal risk counts prefer fewer wrong targets, then fewer notes, then original order", () => {
  const lib=M.library([{path:"a/One.md",text:"[local](Two.md)"},{path:"a/Two.md",text:""},{path:"b/Two.md",text:""}]);
  const c=M.compareMoves(lib,"a/One.md",["b/One.md","c/One.md","d/One.md"]);
  assert.deepEqual(c.options.map(o=>[o.option,o.atRisk,o.retargeted]),[[2,1,0],[3,1,0],[1,1,1]]);
  const v=M.library([{path:"work/src.md",text:"[i](p.md) [j](p.md)"},{path:"work/p.md",text:""},
    {path:"b.md",text:"[[src]]"},{path:"c.md",text:"[[src]]"}]);
  const order=M.compareMoves(v,"work/src.md",["work/new.md","moved/src.md"]);
  assert.deepEqual(order.options.map(o=>[o.option,o.atRisk,o.affectedNotes]),[[2,2,1],[1,2,2]]);
});

test("invalid destinations never qualify as zero risk or inject control characters", () => {
  const c=compare(["Index.md","bad\nname.md",demo.from,"NoExt","\ud800.md","/abs.md"]);
  assert.equal(c.first,null);
  assert.deepEqual(c.options.map(x=>x.issue),["collision","invalid-path","no-change","need-extension","invalid-path","invalid-path"]);
  assert.ok(c.options.every(x=>x.atRisk===undefined));
  assert.doesNotMatch(JSON.stringify(c),/bad|ud800|abs\.md/);
  assert.match(M.comparisonText(c),/No valid destination/);
});

test("an invalid folder candidate cannot hide independent valid alternatives", () => {
  const v=M.library([{path:"Notes/T.md",text:""}],["README","Code/Makefile"]);
  const c=M.compareMoves(v,"Notes",["Notes/Child","README","Code","Private"]);
  assert.deepEqual(c.options.map(o=>o.issue),[null,"descendant","collision","collision"]);
  assert.equal(c.first,4);
  assert.equal(c.options[0].atRisk,0);
  assert.equal(c.links,0);
});

test("masking removes all source and destination strings, even when an option failed", () => {
  const c=compare(), hidden=M.maskComparison(c);
  assert.deepEqual(hidden,compare(choices,true));
  assert.deepEqual(M.maskComparison(hidden),hidden);
  for(const format of ["summary","markdown","json","csv"]) {
    const out=M.comparisonText(hidden,format);
    assert.doesNotMatch(out,/Field\/|Survey\.md|Archive\/|Index\.md|Route\.md/);
    assert.match(out,/collision/);
  }
  assert.equal(c.from,demo.from);
  assert.equal(c.options[0].to,choices[2]);
});

test("comparison reports quote spreadsheet formulas, delimiters and Markdown syntax", () => {
  const c=compare(['=test,"a".md','a|\u0060<b>.md','＠cmd.md']);
  const csv=M.comparisonText(c,"csv");
  assert.match(csv,/"'=test,""a"".md"/);
  assert.ok(csv.includes("'＠cmd.md"));
  assert.equal(csv.split("\r\n").length,5);
  assert.match(M.comparisonText(c,"markdown"),/a%7C%60%3Cb%3E\.md/);
});

test("bad comparison arguments are rejected before ranking", () => {
  for(const v of [[],["only.md"],[null,"also.md"],Array(9).fill("a.md")])
    assert.throws(()=>compare(v),/option-count/);
  assert.throws(()=>compare(["X.md","X.md"]),/option-duplicate/);
  assert.throws(()=>M.compareMoves(vault,"missing.md",choices),/unknown-source/);
  assert.throws(()=>M.comparisonText(compare(),"mermaid"),/option-format/);
});

test("50,000 links and eight destinations return small independent reports", () => {
  const v=M.library([{path:"A.md",text:"[[B]] ".repeat(M.MAX_LINKS)},{path:"B.md",text:""}]);
  const paths=Array.from({length:M.MAX_OPTIONS},(_,i)=>"dir"+i+(i%2?"/C.md":"/B.md"));
  const c=M.compareMoves(v,"B.md",paths);
  assert.deepEqual(c.options.map(o=>o.atRisk),[0,0,0,0,M.MAX_LINKS,M.MAX_LINKS,M.MAX_LINKS,M.MAX_LINKS]);
  assert.ok(JSON.stringify(c).length<3000);
});

test("CLI and core agree in all formats with an actual folder or a built-in library", () => {
  for(const format of ["summary","markdown","csv","json"]) {
    const args=["--format",format,...flags];
    const report=run(["--demo",...args]);
    assert.equal(report.status,0,report.stderr);
    assert.equal(report.stdout,M.comparisonText(compare(),format));
    const onDisk=run(["--root","examples/atlas","--from",demo.from,"--to",demo.to,"--mask",...args]);
    assert.equal(onDisk.status,0,onDisk.stderr);
    assert.equal(onDisk.stdout,M.comparisonText(compare(choices,true),format));
  }
});

test("strict mode succeeds when all moves are safe and fails on a collision alone", t => {
  const folder=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"move-options-"));
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  fs.writeFileSync(path.join(folder,"One.md"),"[[Already unresolved]]");
  fs.writeFileSync(path.join(folder,"Taken.md"),"");
  const args=["--strict","--root",folder,"--from","One.md","--to","A.md","--alternative"];
  const ok=run([...args,"B.md"]), failed=run([...args,"Taken.md"]);
  assert.equal(ok.status,0,ok.stderr);
  assert.equal(failed.status,1);
  assert.match(failed.stdout,/collision/);
  assert.equal(fs.existsSync(path.join(folder,"A.md")),false);
  assert.equal(fs.readFileSync(path.join(folder,"One.md"),"utf8"),"[[Already unresolved]]");
});

test("strict comparison flags any risky or blocked option while errors print no report", () => {
  const checked=run(["--demo",...flags,"--strict"]);
  assert.equal(checked.status,1);
  assert.match(checked.stdout,/collision/);
  for(const args of [["--alternative",demo.to],[...flags,"--format","mermaid"],["--alternative"],
    ["--alternative","x.md","--alternative","x.md"],Array(8).fill(["--alternative","other.md"]).flat()]){
    const r=run(["--demo",...args]);
    assert.equal(r.status,2);
    assert.equal(r.stdout,"");
  }
});
