"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {spawnSync}=require("node:child_process");
const M=require("./core.js"), demo=require("./sample.js");
const texts=files=>new Map(files.map(f=>[f.path,f.text]));
const make=(files=demo.files,a=demo.from,b=demo.to)=>M.linkPatch(M.library(files),a,b,texts(files));
const cli=args=>spawnSync(process.execPath,["cli.cjs",...args],{cwd:__dirname,encoding:"utf8"});
test("patch covers every new risk in deterministic source order and leaves the move separate",()=>{
  const p=make();
  assert.equal(p.sources.length,4);
  assert.equal(p.edits,7);
  const ui=fs.readFileSync(path.join(__dirname,"app.js"),"utf8");
  assert.ok(ui.includes('t("patchEdits")+" "+pack.edits'));
  assert.equal(p.bytes,Buffer.byteLength(p.text));
  assert.deepEqual(p,make([...demo.files].reverse()));
  assert.match(p.text,/diff --git "a\/Field\/Route.md" "b\/Field\/Route.md"/);
  assert.doesNotMatch(p.text,/^\+.*\[\[Equipment\]\]/m);
  assert.equal(p.text.match(/^diff --git /gm).length,4);
  const res=cli(["--demo","--format","patch"]);
  assert.equal(res.status,0,res.stderr);
  assert.equal(res.stdout,p.text);
  assert.equal(cli(["--root","examples/atlas","--from",demo.from,"--to",demo.to,"--format","patch"]).stdout,p.text);
});
const repeated=[
  {path:"目录/文 档.md",text:"\uFEFF[x](Old.md) [[Old]]\r\n"+("context\r\n".repeat(10))+"[a](Old.md)"},
  {path:"目录/Old.md",text:"unchanged"}
];
test("hunks use three lines of context, preserve CRLF, BOM and missing newline, coalesce a changed line",()=>{
  const p=make(repeated,"目录/Old.md","新文件.md");
  assert.deepEqual([p.edits,p.sources[0].hunks],[3,2]);
  assert.equal(p.text.match(/No newline at end of file/g).length,2);
  assert.match(p.text,/^-\uFEFF.*\r$/m);
  assert.equal(p.text.match(/^ context\r$/gm).length,6);
  assert.match(p.text,/@@ -9,4 \+9,4 @@/);
});
test("stale, missing and unportable files cannot emit a partial patch",()=>{
  const v=M.library(demo.files), map=texts(demo.files);
  map.delete("Index.md");
  assert.throws(()=>M.linkPatch(v,demo.from,demo.to,map),/stale-note/);
  map.set("Index.md","[edited](New.md)");
  assert.throws(()=>M.linkPatch(v,demo.from,demo.to,map),/stale-note/);
  const input=(path,extra="")=>[{path,text:"[x](Old.md)"+extra},{path:"Old.md",text:"ok"}];
  for (const path of ["COM1.md","a:b.md",'quoted".md',"path?.md"])
    assert.throws(()=>make(input(path),"Old.md","D.md"),/patch-path|invalid-path/);
  assert.throws(()=>make([...input("X.md"),{path:"x.md",text:""}],"Old.md","D.md"),/patch-path/);
  assert.throws(()=>make(input("X.md","\rabc"),"Old.md","D.md"),/patch-lines/);
});
test("report switches cannot disclose unmasked context via a patch",()=>{
  for (const extra of [["--strict"],["--mask"],["--alternative","X.md"],["--rewrite","Index.md"]]) {
    const r=cli(["--demo","--format","patch",...extra]);
    assert.equal(r.status,2); assert.equal(r.stdout,""); assert.doesNotMatch(r.stderr,/at sunrise/);
  }
});
test("a move with no changed links does not produce an empty file disguised as a patch",()=>{
  assert.throws(()=>make([{path:"Old.md",text:"unlinked"}],"Old.md","Else.md"),/rewrite-none/);
});
test("Git accepts the patches on fresh copies, and every edited file agrees with single-note rewrite",
  {skip:spawnSync("git",["--version"]).status!==0}, t=>{
  for(const [files,a,b] of [[demo.files,demo.from,demo.to],[repeated,"目录/Old.md","新文件.md"],
    [demo.files,"Field","Library/Field"]]){
    const root=fs.mkdtempSync(path.join(os.tmpdir(),"note-move-"));
    t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
    for(const f of files){
      const p=path.join(root,f.path);
      fs.mkdirSync(path.dirname(p),{recursive:true});
      fs.writeFileSync(p,f.text);
    }
    const patch=make(files,a,b);
    for(const opts of [["--check"],[]]){
      const r=spawnSync("git",["-c","core.autocrlf=false","apply",...opts,"-"],{cwd:root,input:patch.text,encoding:"utf8"});
      assert.equal(r.status,0,r.stderr);
    }
    const before=M.library(files), rewritten=new Set(patch.sources.map(f=>f.source));
    const revised=files.map(f=>{
      const text=fs.readFileSync(path.join(root,f.path),"utf8");
      assert.equal(text,rewritten.has(f.path)?M.rewrite(before,a,b,f.path,f.text).text:f.text);
      return {path:f.path===a||f.path.startsWith(a+"/")?b+f.path.slice(a.length):f.path,text};
    });
    const after=M.library(revised);
    for(const ref of before.references.filter(r=>r.initial.path)) {
      const map=s=>s===a||s.startsWith(a+"/")?b+s.slice(a.length):s;
      const old=before.references.filter(r=>r.path===ref.path);
      const row=after.references.filter(r=>r.path===map(ref.path))[old.indexOf(ref)];
      assert.equal(row.initial.path,map(ref.initial.path));
    }
  }
});
