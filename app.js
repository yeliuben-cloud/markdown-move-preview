(() => {
  "use strict";
  const M = window.MarkdownMove, sample = window.MoveExample;
  const $ = id => document.getElementById(id);
  const words = {
    patch: ["Preview link patch", "预览链接补丁"], patchSave:["Download .patch","下载 .patch"],
    patchEdits:["Verified edits across all notes","共复核替换"],
    patchHeading:["All affected notes","全部受影响笔记"],
    patchInfo:["This patch edits links at their ORIGINAL paths. Inspect it on a copy with git apply --check before applying it. Move the file or folder separately afterwards.","补丁只修改原路径下的链接。请先在副本中运行 git apply --check 并检查内容。应用补丁后还要单独移动文件或目录。"],
    patchWarning:["Contains real paths and lines from the notes, even if reports are masked. Existing unresolved links are left alone.","补丁含真实路径、正文及相邻行，即使报告已隐藏路径。原有的无效链接保持不变。"],
    patchRead:["Inspect patch text","查看补丁文本"], patchShort:["Preview limited to 50 notes and 40,000 characters. Download for the full patch.","仅预览前 50 篇和 4 万字符。下载可查看完整补丁。"],
    "patch-limit":["Patch exceeds 32 MiB. Export individual notes.","补丁超过 32 MiB，请逐篇导出。"],
    "patch-path":["A path is not portable or collides under case folding.","路径可能无法跨平台使用，或存在不区分大小写的重名。"],
    "patch-lines":["Patch export needs LF or CRLF lines without NUL.","补丁要求使用 LF 或 CRLF 换行，且不能包含空字符。"],
    rewrite: ["Preview revised note", "预览修订副本"], revised: ["Revised Markdown copy", "修订后的 Markdown 副本"],
    saveNote: ["Download Markdown copy", "下载笔记副本"], fullNote: ["Show full revised text", "展开完整修订正文"],
    textWarning: ["This separate download includes the full note, paths and metadata. Report masking does not apply. Save it outside the source folder and check it against a backup.", "单独下载的副本包含完整正文、路径和元数据，不使用报告隐藏选项。请另存到原目录以外，再对照备份检查。"],
    editTotal: ["Verified changes in this note", "此笔记已复核的替换"],
    firstEdits: ["Showing the first 40. The copy includes all verified changes.", "仅列出前 40 处，副本包含全部通过复核的改动。"],
    "rewrite-source": ["Select an original note from the index.", "请选择已扫描的原笔记。"],
    "stale-note": ["The source is unavailable or its links changed. Reload the folder.", "源文件不可用或链接有变化，请重新载入文件夹。"],
    "rewrite-unsafe": ["Could not verify every change. No copy was generated.", "无法核实每一处替换，本次不生成副本。"],
    "rewrite-none": ["No new link risks in this note.", "此笔记没有新增链接风险。"],
    compareTitle: ["Compare destinations", "比较多个目标位置"],
    compareDescription: ["Add up to 7 other paths below, one per line. Each move starts from the original library.", "与上方新路径一起比较，另填最多 7 个路径，每行一个。每次都从原始笔记库开始模拟。"],
    compareGo: ["Compare options", "比较方案"], option: ["Option", "方案"], viewOption: ["View links", "查看链接"],
    viewing: ["Showing below", "下方已显示"], sources: ["Affected notes", "影响笔记"],
    hideOptions: ["Hide paths in comparison exports", "导出比较表时隐藏路径"],
    compareRank: ["Sorted by new risks, retargeted links, then affected notes. Check details before moving.", "按新增风险、指向改变、影响笔记数依次升序排列。移动前请查看链接详情。"],
    noOption: ["None of these destinations is valid. Check each reason.", "没有可用的目标位置，请按下列原因修改。"],
    "option-count": ["Enter the main path and 1–7 alternatives.", "请填写主路径，并另填 1 至 7 个目标。"],
    "option-duplicate": ["Remove repeated destinations before comparing.", "请移除重复的目标位置。"],
    local: ["Offline · read only", "本机处理 · 只读"], guide: ["Guide", "使用说明"], close: ["Close", "关闭"],
    title: ["Check links before moving notes", "移动笔记前，先检查链接"],
    tagline: ["Preview a file or folder move without changing any Markdown.", "模拟移动一篇笔记或整个目录，提前找出断链和误指。原文件保持不变。"],
    demo: ["Load example", "载入示例"], open: ["Choose folder", "选择文件夹"], files: ["Choose files", "选择文件"],
    reset: ["Clear", "清空"], from: ["Move this note or folder", "原笔记或目录"], to: ["New path, including the name", "新路径，含文件名或目录名"],
    run: ["Preview move", "模拟移动"], diagram: ["Impact map", "影响关系图"], export: ["Export report", "导出报告"],
    notes: ["Notes", "篇笔记"], refs: ["Links", "条链接"], folders: ["Folders", "目录"], noteList: ["Notes", "笔记"],
    example: ["Example · Field atlas", "示例 · 野外手册"], selectedFiles: ["Local files", "本地文件"],
    ready: ["Enter a new path and preview the move. Use forward slashes for folders.", "请输入新路径，然后点击“模拟移动”。目录之间使用正斜杠。"],
    wait: ["Choose a Markdown folder, or load the example.", "选择 Markdown 文件夹，或载入内置示例。"],
    reading: ["Reading notes", "正在读取笔记"], stale: ["Path changed. Run the preview again to update the report.", "路径已更改，请重新模拟以更新报告。"],
    findings: ["Link review", "链接清单"], detail: ["Link details", "链接详情"], search: ["Search path or link", "搜索路径或链接"],
    status: ["Filter by status", "按状态筛选"], all: ["All links", "全部链接"], risk: ["At risk", "本次有风险"],
    broken: ["Broken", "新增断链"], retargeted: ["Retargeted", "指向改变"], ambiguous: ["Ambiguous", "新增歧义"],
    existing: ["Unresolved", "原有问题"], resolved: ["Newly found", "新解析成功"], stable: ["Stable", "指向稳定"],
    noscan: ["No links in this view.", "当前筛选下没有链接。"], choose: ["Choose a link to inspect it.", "选择一条链接查看详情。"],
    missing: ["No matching note", "找不到目标笔记"], outside: ["Outside the folder", "超出所选目录"],
    invalid: ["Invalid destination", "目标格式无效"], many: ["Several possible notes", "存在多个同名候选"],
    prev: ["Previous", "上一页"], next: ["Next", "下一页"], copy: ["Copy", "复制"],
    suggestion: ["Suggested destination", "建议替换目标"], copied: ["Copied.", "已复制。"],
    fixHelp: ["Replace the destination only. Keep the link label, brackets, alias and title.", "只替换链接目标，保留原有括号、标签、别名和标题。"],
    manualCopy: ["Select the suggestion above and copy it manually.", "可选中上面的建议手动复制。"],
    sourceAfter: ["Source after the move", "移动后的来源文件"], typed: ["Written destination", "原链接目标"],
    before: ["Before", "原来指向"], now: ["After, if unchanged", "不修改链接时将指向"], intended: ["Intended destination", "应指向"],
    brokenInfo: ["This link currently works. After the move, its destination cannot be found.", "这条链接当前有效，移动后将无法找到目标笔记。"],
    ambiguousInfo: ["The target was unique. Several notes now match the same wikilink.", "原来只有一个匹配项，移动后有多篇笔记符合此双链。"],
    retargetedInfo: ["The link will still open, but it will point to a different note.", "链接看起来依然可用，但会打开另一篇笔记。"],
    fileInfo: ["The destination now matches an extensionless file. Check whether you intended to open a Markdown note.", "移动后会直接命中一个无扩展名文件。请核对原意是否为打开 Markdown 笔记。"],
    resolvedInfo: ["An unresolved link now finds a note. Check that the new match is intentional.", "原来无法定位的链接将找到目标，请核对是否符合原意。"],
    existingInfo: ["This link was unresolved before the move. Confirm the target manually.", "模拟前就无法定位该链接，请手动确认目标。"],
    stableInfo: ["Both paths resolve to the same logical note. No change is needed.", "移动前后都能找到同一篇笔记，无需修改。"],
    rules: ["How matching works", "匹配规则"],
    rulesText: ["Markdown links are case-sensitive and relative to the source. A leading slash starts at the selected root. A link to an existing extensionless file is skipped before inferring .md. Only its name is checked. Wikilinks ignore case and try a full root path, then a unique suffix. With ./ or ../ they resolve relative to the note.", "普通链接按来源笔记相对定位，区分大小写。开头的 / 表示所选根目录。若原链接直接命中无扩展名文件，则跳过该链接，不补 .md，只检查名称。双链忽略大小写，优先匹配根目录下的精确路径，再尝试唯一的路径后缀。以 ./ 或 ../ 开头时按来源笔记相对定位。"],
    limits: ["Scope and limits", "适用范围"],
    limitsText: ["Single-line inline links, wikilinks and note embeds in UTF-8 .md files. Fragments are preserved without checking headings or blocks. No external URL checks, attachment scans, reference definitions or frontmatter aliases. Hidden folders and node_modules are excluded. Limits are 5,000 notes, 1 MiB per note, 32 MiB total and 50,000 links.", "只分析 UTF-8 的 .md 笔记，支持单行行内链接、双链及笔记嵌入。会保留锚点，不检查标题和块是否存在。跳过外部网址、附件、引用式链接定义、元数据别名、隐藏目录和 node_modules。上限为 5,000 篇、单篇 1 MiB、合计 32 MiB 和 50,000 条链接。"],
    workflow: ["Try it safely", "如何使用"],
    workflowText: ["Select the common root for both the old and proposed locations. Enter the full new path with its name. No files move. Check proposed destinations in your editor before applying them. Choosing another folder clears this session.", "选择包含原位置和新位置的共同根目录，输入带名称的目标路径。工具不会移动文件。请在编辑器中核对建议后自行修改。载入其他目录会清空当前结果。"],
    foot: ["Checks note targets only. No uploads or file changes.", "仅检查笔记文件的指向。不会上传或修改文件。"],
    exportInfo: ["JSON and CSV include every link. Markdown summarizes up to 25 risks. Filters do not affect exports. Reports may contain private paths and fragments. Note bodies and labels are omitted.", "JSON 和 CSV 包含全部链接，Markdown 摘要最多列出 25 条风险。导出不受筛选影响，可能包含私人路径和锚点，省略正文和链接标签。"],
    mask: ["Replace paths with IDs and omit fixes", "用编号替代路径并省略修正内容"],
    maskInfo: ["Masked reports keep counts, line numbers, link types and relationships. Review them before sharing.", "隐藏后仍保留统计、行号、链接类型和对应关系，分享前请核对。"],
    graphInfo: ["Arrows connect source notes after the move to the intended targets of at-risk links. Repeated connections are grouped.", "箭头从移动后的来源文件指向风险链接应到达的位置。相同关系已合并。"],
    graphFormat: ["The .mmd diagram uses Mermaid flowchart syntax. Some punctuation in labels is replaced for safe display.", "关系图以 .mmd 格式导出，可用于 Mermaid 流程图。标签中的部分标点会替换为下划线。"],
    graphEmpty: ["No links at risk in this simulation.", "这次模拟未发现新增风险。"],
    "graph-limit": ["The diagram exceeds 120 distinct connections. Export JSON or CSV for the complete report.", "关系超过 120 组，请导出 JSON 或 CSV 查看全部结果。"],
    "no-notes": ["No Markdown notes found in this selection.", "所选范围内未找到 Markdown 笔记。"],
    "invalid-path": ["Use relative paths with forward slashes. Avoid hidden names, drive prefixes and dot segments.", "请使用正斜杠分隔的相对路径，避免隐藏文件名、盘符和点路径段。"],
    "unknown-source": ["Choose an existing note or folder.", "请选择已存在的笔记或目录。"],
    "need-extension": ["Include the new file name with its .md extension.", "目标路径须包含带 .md 后缀的新文件名。"],
    "no-change": ["The two paths are the same. Enter a new destination.", "两个路径相同，请输入不同的目标位置。"],
    "descendant": ["A folder cannot be moved inside itself.", "不能将目录移入其自身的子目录。"],
    collision: ["A note or folder conflicts with this path. Choose another name.", "目标与已有笔记或目录冲突，请另选路径。"],
    duplicate: ["Duplicate file names. Select their parent directory.", "存在重复文件名，请选择共同的上级目录。"],
    "bad-encoding": ["A note is not plain UTF-8 text.", "有笔记不符合 UTF-8 纯文本格式。"],
    "too-many-notes": ["Choose a smaller folder with at most 5,000 notes.", "请选择不超过 5,000 篇笔记的目录。"],
    "too-many-links": ["More than 50,000 links. Choose a smaller folder.", "链接超过 50,000 条，请缩小输入范围。"],
    limit: ["More than 100,000 extensionless file names. Choose a smaller folder.", "无扩展名文件超过 100,000 个，请缩小输入范围。"],
    "long-link": ["A destination exceeds 2,048 characters.", "有链接目标超过 2,048 个字符。"],
    "note-too-large": ["A note exceeds 1 MiB.", "有笔记超过 1 MiB。"],
    "too-large": ["The notes exceed 32 MiB in total.", "笔记合计大小超过 32 MiB。"],
    read: ["Could not read these notes. Check file permissions and try again.", "读取失败，请检查文件权限后重试。"]
  };
  let zh = navigator.language.toLowerCase().startsWith("zh");
  const t = key => words[key][zh ? 1 : 0];
  const number = n => n.toLocaleString(zh ? "zh-CN" : "en");
  const el = (tag, value, cls) => {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  };
  function button(value, fn, cls) {
    const node = el("button", value, cls);
    node.type = "button";
    node.onclick = fn;
    return node;
  }
  const states = ["retargeted", "broken", "ambiguous", "existing", "resolved", "stable"];
  const pageSize = 12;
  let filesByPath = new Map();
  let comparison = null;
  let vault = null, source = "", example = false, report = null, items = [];
  let selected = null, scope = "risk", page = 0, masked = false;
  let revision = 0, message = "", loading = "", issue = false;
  const folderMode = "webkitdirectory" in $("folder");

  function note(key, bad = false) {
    message = key; issue = bad;
    $("notice").className = bad ? "error" : "";
    $("notice").hidden = !key;
    $("notice").textContent = key ? t(key) + (key === "reading" ? " · " + loading : "") : "";
  }
  function failure(e) { note(Object.hasOwn(words, e.message) ? e.message : "read", true); }
  function controls() {
    $("libraryName").textContent = example ? t("example") : source || t("selectedFiles");
    if (vault) {
      const n = number(vault.paths.length), l = number(vault.references.length);
      $("sourceInfo").textContent = zh ? n + " 篇笔记 · " + l + " 条内部链接" : "Notes " + n + " · Links " + l;
    } else $("sourceInfo").textContent = "";
    for (const id of ["from", "to", "run"]) $(id).disabled = !vault;
    $("alternatives").hidden = !vault;
    $("reset").disabled = !vault && message !== "reading";
  }
  function translate() {
    document.documentElement.lang = zh ? "zh-CN" : "en";
    for (const n of document.querySelectorAll("[data-t]")) n.textContent = t(n.dataset.t);
    if (!folderMode) $("open").querySelector("span").textContent = t("files");
    $("lang").textContent = zh ? "English" : "简体中文";
    $("version").textContent = "Markdown Move Preview · v" + M.VERSION;
    $("query").placeholder = t("search");
    $("query").setAttribute("aria-label", t("search"));
    $("status").setAttribute("aria-label", t("status"));
    for (const group of $("from").children) group.label = t(group.dataset.group);
    controls(); note(message, issue);
    if (report) paint();
    drawComparison();
  }
  function clearReport() {
    report = null; selected = null; items = [];
    scope = "risk"; page = 0;
    $("query").value = "";
    $("results").hidden = true;
    $("chosen").replaceChildren();
    $("chosen").hidden = true;
    $("rewrite").disabled = false;
    $("fix").hidden = true;
    for (const id of ["inspection", "list", "metrics", "replacement", "status", "headline", "impact"]) $(id).replaceChildren();
    $("dialog").close();
    $("dialogBody").replaceChildren();
  }
  function clear() {
    revision++;
    clearComparison();
    $("otherPaths").value = "";
    $("alternatives").open = false;
    filesByPath.clear();
    vault = null; example = false; source = ""; loading = "";
    clearReport();
    $("from").replaceChildren(); $("to").value = ""; $("to").placeholder = "";
    $("folder").value = "";
    note("wait"); controls();
  }
  function assign(data, name, demo) {
    vault = data; source = name; example = demo;
    const choices = [];
    for (const [key, names] of [["noteList", vault.paths], ["folders", vault.directories]]) {
      if (!names.length) continue;
      const group = el("optgroup");
      group.dataset.group = key;
      group.label = t(key);
      for (const path of names) {
        const option = el("option", path + (key === "folders" ? "/" : ""));
        option.value = path;
        group.append(option);
      }
      choices.push(group);
    }
    $("from").replaceChildren(...choices);
    if (example) $("from").value = sample.from;
    $("to").value = example ? sample.to : "";
    $("otherPaths").value = example ? "Archive/Route.md\nField/New.md\nIndex.md" : "";
    $("to").placeholder = $("from").value;
    controls();
    if (example) run(); else note("ready");
  }
  function exampleRun() {
    clear();
    assign(M.library(sample.files), "", true);
  }
  async function read(files) {
    clear();
    const id = revision;
    try {
      const root = files[0]?.webkitRelativePath?.split("/")[0] || "";
      const notes = [], collection = M.collection();
      let total = 0;
      for (const file of files) {
        const path = file.webkitRelativePath ? file.webkitRelativePath.split("/").slice(1).join("/") : file.name;
        if (!M.isNote(path)) { collection.addFileName(path); continue; }
        if (file.size > M.MAX_NOTE) throw Error("note-too-large");
        if ((total += file.size) > M.MAX_BYTES) throw Error("too-large");
        if (notes.length >= M.MAX_NOTES) throw Error("too-many-notes");
        notes.push({ file, path });
      }
      loading = "0 / " + notes.length; note("reading"); controls();
      // Bound simultaneous reads. Keep only locations and link tokens after each batch.
      for (let i = 0; i < notes.length; i += 8) {
        if (revision !== id) return;
        const group = notes.slice(i, i + 8);
        const batch = await Promise.all(group.map(x => x.file.arrayBuffer()));
        if (revision !== id) return;
        for (let j = 0; j < group.length; j++) collection.add(group[j].path, M.decode(batch[j]));
        loading = Math.min(i + 8, notes.length) + " / " + notes.length;
        note("reading");
      }
      if (revision === id) {
        filesByPath = new Map(notes.map(n => [n.path, n.file]));
        assign(collection.finish(), root, false);
        $("folder").value = "";
      }
    } catch (e) {
      if (revision !== id) return;
      clear(); failure(e);
    }
  }
  function clearComparison() {
    comparison = null;
    $("options").replaceChildren();
    $("compareActions").replaceChildren();
    $("ranking").replaceChildren();
    $("comparison").hidden = true;
  }
  function drawComparison() {
    $("hideOptions").checked = masked;
    if (!comparison) return;
    const list = $("options");
    list.replaceChildren();
    $("comparison").hidden = false;
    $("ranking").textContent = t(comparison.first == null ? "noOption" : "compareRank");
    for (const r of comparison.options) {
      const active = report && report.move.to === r.to;
      const row = el("div", "", "destination" + (active ? " selected" : ""));
      const desc = el("div");
      desc.append(el("strong", t("option") + " " + r.option));
      if (r.to !== null) desc.append(el("code", r.to));
      row.append(desc);
      if (r.issue) row.append(el("span", t(r.issue), "blocked"));
      else {
        const summary = el("div", "", "destination-stats");
        summary.append(el("b", t("risk") + " " + r.atRisk),
          el("span", [t("retargeted") + " " + r.retargeted, t("broken") + " " + r.broken,
            t("ambiguous") + " " + r.ambiguous, t("sources") + " " + r.affectedNotes].join(" · ")));
        const view = button(t(active ? "viewing" : "viewOption"), () => {
          run(r.to);
          if (report) {
            $("headline").tabIndex = -1;
            $("headline").focus();
          }
        });
        view.disabled = !!active;
        view.setAttribute("aria-label", view.textContent + " · " + t("option") + " " + r.option);
        row.append(summary, view);
      }
      list.append(row);
    }
    const actions = $("compareActions");
    actions.replaceChildren();
    for (const [label, format, ext, mime] of [["JSON","json","json","application/json"],
      ["CSV","csv","csv","text/csv"], ["Markdown","markdown","md","text/markdown"]]) {
      const b = button(label, () => {
        const data = M.comparisonText(masked ? M.maskComparison(comparison) : comparison, format);
        save((format === "csv" ? "\uFEFF" : "") + data, ext, mime, "-comparison");
      });
      b.setAttribute("aria-label", t("compareTitle") + " · " + label);
      actions.append(b);
    }
  }
  $("hideOptions").onchange = () => { masked = $("hideOptions").checked; };
  $("compare").onclick = () => {
    clearComparison();
    try {
      const choices = $("otherPaths").value.split("\n").filter(p => p.trim());
      if (!$("to").value.trim()) throw Error("option-count");
      comparison = M.compareMoves(vault, $("from").value, [$("to").value, ...choices]);
      note("");
      drawComparison();
    } catch (e) { failure(e); }
  };
  function run(path = $("to").value) {
    clearReport();
    try {
      report = M.preview(vault, $("from").value, path);
      scope = report.atRisk ? "risk" : "all";
      note(""); paint();
    } catch (e) { failure(e); }
    drawComparison();
  }
  function paint() {
    $("results").hidden = false;
    const r = report, n = number(r.atRisk);
    $("patch").disabled = !r.atRisk;
    $("chosen").hidden = false;
    $("chosen").textContent = r.move.from + " → " + r.move.to;
    $("headline").textContent = zh ? n + " 条链接需要检查" :
      n + (r.atRisk === 1 ? " link at risk" : " links at risk");
    $("impact").textContent = zh ? "模拟移动 " + number(r.move.moved) + " 篇 · 影响 " +
      number(r.affectedNotes) + " 篇来源笔记 · " + number(r.suggestions) + " 条建议已验证指向" :
      "Notes moved " + number(r.move.moved) + " · Affected sources " + number(r.affectedNotes) +
      " · Verified suggestions " + number(r.suggestions);
    $("metrics").replaceChildren();
    $("status").replaceChildren();
    for (const [key, n] of [["risk", r.atRisk], ["all", r.links], ...states.map(s => [s, r.counts[s]])]) {
      const o = el("option", t(key) + " (" + number(n) + ")");
      o.value = key;
      $("status").append(o);
      if (key === "all" || key === "risk") continue;
      const b = button("", () => filter(scope === key ? "all" : key), key);
      b.dataset.scope = key;
      b.append(el("span", t(key)), el("b", number(n)));
      $("metrics").append(b);
    }
    filter(scope, false);
  }
  function filter(key, reset = true) {
    scope = key;
    $("status").value = scope;
    if (reset) { page = 0; selected = null; }
    for (const b of $("metrics").children) b.setAttribute("aria-pressed", String(scope === b.dataset.scope));
    const query = $("query").value.trim().toLowerCase();
    items = report.rows.filter(row =>
      (scope === "all" || (scope === "risk" ? M.isHazard(row) : row.status === scope)) &&
      (!query || [row.source, row.sourceAfter, row.destination, row.expected, row.after].some(value =>
        value && value.toLowerCase().includes(query))));
    items.sort((a, b) => states.indexOf(a.status) - states.indexOf(b.status));
    list();
  }
  function list() {
    const shown = items.slice(page * pageSize, (page + 1) * pageSize);
    if (!shown.includes(selected)) selected = shown[0] || null;
    $("list").replaceChildren();
    $("showing").textContent = number(items.length) + " / " + number(report.links);
    if (!shown.length) $("list").append(el("p", t("noscan"), "blank"));
    for (const r of shown) {
      const b = button("", () => {
        selected = r;
        for (const item of $("list").children) item.setAttribute("aria-pressed", String(item === b));
        inspect();
        if (matchMedia("(max-width:850px)").matches) {
          $("detail").focus({ preventScroll: true });
          $("detail").scrollIntoView({ block: "start" });
        }
      }, "finding " + r.status);
      b.setAttribute("aria-pressed", String(r === selected));
      const paths = el("span", "", "paths");
      paths.append(el("b", r.source), el("small", r.destination));
      b.append(el("span", t(r.status), "badge"), paths, el("span", "L" + r.line, "location"));
      $("list").append(b);
    }
    const pages = Math.ceil(items.length / pageSize);
    $("pager").hidden = pages < 2;
    $("page").textContent = (page + 1) + " / " + pages;
    $("prev").disabled = !page;
    $("next").disabled = page + 1 >= pages;
    inspect();
  }
  function inspect() {
    const r = selected, body = $("inspection");
    body.replaceChildren();
    $("syntax").textContent = r ? (r.kind === "markdown" ? "Markdown" : "Wikilink") : "";
    $("fix").hidden = !r?.suggestion;
    $("replacement").textContent = r?.suggestion || "";
    $("copyHelp").textContent = t("fixHelp");
    if (!r) { body.append(el("p", t("choose"))); return; }
    const head = el("div", "", "line-head " + r.status);
    head.append(el("code", r.source + "  ·  L" + r.line + ":" + r.column), el("span", t(r.status), "badge"));
    body.append(head, el("p", t(r.afterState === "file" ? "fileInfo" : r.status + "Info")));
    const state = code => t(code === "ambiguous" ? "many" : code);
    function route(key, value, cls = "") {
      const row = el("div", "", "route " + cls + " " + r.status);
      const part = el("div");
      part.append(el("small", t(key)), el("code", value));
      row.append(el("i"), part);
      body.append(row);
    }
    if (r.source !== r.sourceAfter) route("sourceAfter", r.sourceAfter);
    route("typed", r.destination);
    route("before", r.before || state(r.beforeState));
    route("now", r.after || state(r.afterState), "current");
    if (M.isHazard(r)) route("intended", r.expected, "intended");
  }
  function open(title, ...children) {
    $("dialogTitle").textContent = t(title);
    $("dialogBody").replaceChildren(...children);
    $("dialog").showModal();
    $("dialog").scrollTop = 0;
  }
  function save(data, ext, mime, suffix = "", copyName = "") {
    const a = el("a");
    a.href = URL.createObjectURL(new Blob([data], { type: mime + ";charset=utf-8" }));
    a.download = copyName || "markdown-move" + suffix + (masked ? "-masked" : "") + "." + ext;
    document.body.append(a);
    a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function share(graphOnly) {
    const privacy = el("label", "", "mask"), toggle = el("input");
    toggle.type = "checkbox"; toggle.checked = masked;
    privacy.append(toggle, el("span", t("mask")));
    const actions = el("div", "", "export-actions"), list = el("div", "", "diagram-list");
    const info = el("p"), warning = el("p", "", "error");
    function update() {
      masked = toggle.checked;
      $("hideOptions").checked = masked;
      const view = masked ? M.mask(report) : report;
      actions.replaceChildren(); list.replaceChildren();
      info.textContent = masked ? t("maskInfo") : t(graphOnly ? "graphFormat" : "exportInfo");
      if (!graphOnly) actions.append(
        button("JSON", () => save(JSON.stringify(view, null, 2) + "\n", "json", "application/json"), "dark"),
        button("CSV", () => save("\uFEFF" + M.csv(view), "csv", "text/csv")),
        button("Markdown .md", () => save(M.markdown(view), "md", "text/markdown")));
      warning.hidden = true;
      try {
        const flow = M.mermaid(view);
        actions.append(button("Mermaid .mmd", () => save(flow, "mmd", "text/plain"), graphOnly ? "dark" : ""));
      } catch {
        warning.textContent = t("graph-limit");
        warning.hidden = false;
        return;
      }
      if (!graphOnly) return;
      const edges = new Map();
      for (const row of view.rows) {
        if (!M.isHazard(row)) continue;
        const key = JSON.stringify([row.sourceAfter, row.expected, row.status]);
        if (!edges.has(key)) edges.set(key, { row, count: 0 });
        edges.get(key).count++;
      }
      if (!edges.size) list.append(el("p", t("graphEmpty")));
      for (const { row, count } of edges.values()) {
        const edge = el("div", "", "edge " + row.status);
        const hint = el("div", t(row.status) + (count > 1 ? " ×" + count : ""), "arrow-label");
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 80 14");
        svg.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(svg.namespaceURI, "path");
        path.setAttribute("d", "M2 7h74m-6-5 6 5-6 5");
        path.setAttribute("fill", "none"); path.setAttribute("stroke", "currentColor");
        path.setAttribute("stroke-width", "1.7");
        svg.append(path); hint.append(svg);
        edge.append(el("code", row.sourceAfter), hint, el("code", row.expected));
        list.append(edge);
      }
    }
    toggle.onchange = update;
    update();
    open(graphOnly ? "diagram" : "export", ...(graphOnly ? [el("p", t("graphInfo"))] : []),
      privacy, info, actions, warning, ...(graphOnly ? [list] : []));
  }

  $("lang").onclick = () => { zh = !zh; translate(); };
  $("demo").onclick = exampleRun;
  $("open").onclick = () => $("folder").click();
  $("folder").onchange = () => {
    const files = Array.from($("folder").files);
    if (files.length) read(files);
  };
  $("reset").onclick = clear;
  $("moveForm").onsubmit = e => { e.preventDefault(); run(); };
  function changed() {
    clearComparison();
    clearReport();
    $("to").placeholder = $("from").value;
    note("stale");
  }
  $("from").onchange = () => { $("to").value = ""; $("otherPaths").value = ""; changed(); };
  $("otherPaths").oninput = () => {
    clearComparison();
    if (report && report.move.to !== $("to").value) changed();
    else if (message !== "stale") note("");
  };
  $("to").oninput = changed;
  $("query").oninput = () => filter(scope);
  $("status").onchange = () => filter($("status").value);
  $("prev").onclick = () => { page--; list(); };
  $("next").onclick = () => { page++; list(); };
  $("patch").onclick = async () => {
    const current=report;
    if (!current?.atRisk) return;
    $("patch").disabled=true;
    try {
      const paths=[...new Set(current.rows.filter(M.isHazard).map(row=>row.source))];
      const originals=new Map();
      if (example) {
        for (const {path,text} of sample.files) originals.set(path,text);
      } else {
        for (let i=0;i<paths.length;i+=8) {
          if (current!==report || $("dialog").open) return;
          await Promise.all(paths.slice(i,i+8).map(async path=>{
            const file=filesByPath.get(path);
            if (!file) throw Error("stale-note");
            const data=await file.arrayBuffer();
            originals.set(path,M.decode(data));
          }));
        }
      }
      if (current!==report || $("dialog").open) return;
      const pack=M.linkPatch(vault,current.move.from,current.move.to,originals);
      const list=el("div","","patch-list");
      for(const item of pack.sources.slice(0,50)) {
        const path=item.source===item.after ? item.source : item.source+" → "+item.after;
        list.append(el("p",path+" · "+number(item.edits)));
      }
      const details=el("details","","note-text");
      details.append(el("summary",t("patchRead")),el("pre",pack.text.slice(0,40000)));
      const short=pack.text.length>40000 || pack.sources.length>50;
      const download=button(t("patchSave"),()=>{
        if (current===report) save(pack.text,"patch","text/x-diff","","markdown-links.patch");
      },"primary");
      open("patchHeading",el("strong",t("sources")+" "+pack.sources.length+" · "+t("patchEdits")+" "+pack.edits),
        list,details,...(short?[el("p",t("patchShort"))]:[]),
        el("p",t("patchInfo")),el("p",t("patchWarning"),"copy-warning"),download);
    } catch(e) {
      if (report===current) failure(e);
    } finally {
      if (current===report) $("patch").disabled=false;
    }
  };
  $("rewrite").onclick = async () => {
    const current = report, row = selected;
    if (!current || !row?.suggestion) return;
    $("rewrite").disabled = true;
    try {
      let original;
      if (example) original = sample.files.find(f => f.path === row.source)?.text;
      else {
        const file = filesByPath.get(row.source);
        if (!file) throw Error("stale-note");
        let data;
        try { data = await file.arrayBuffer(); } catch { throw Error("stale-note"); }
        original = M.decode(data);
      }
      if (report !== current || selected !== row || $("dialog").open) return;
      const copy = M.rewrite(vault, current.move.from, current.move.to, row.source, original);
      const rows = el("div", "", "note-edits");
      for (const edit of copy.edits.slice(0, 40)) {
        const line = el("div");
        line.append(el("b", "L" + edit.line + ":" + edit.column),
          el("del", edit.before), el("ins", edit.value));
        rows.append(line);
      }
      const full = el("details", "", "note-text");
      full.append(el("summary", t("fullNote")), el("pre", copy.text));
      const name = copy.after.split("/").at(-1).replace(/\.md$/i, "").replace(/[^\p{L}\p{N}_.-]/gu, "-").slice(0, 72);
      const download = button(t("saveNote"), () => {
        if (report !== current || selected !== row) return;
        save(copy.text, "md", "text/markdown", "", "revised-" + name + ".md");
      }, "primary");
      open("revised", el("p", copy.source === copy.after ? copy.after : copy.source + " → " + copy.after),
        el("strong", t("editTotal") + " · " + number(copy.edits.length)), rows,
        ...(copy.edits.length > 40 ? [el("p", t("firstEdits"))] : []),
        full, el("p", t("textWarning"), "copy-warning"), download);
    } catch (e) {
      if (report === current && selected === row) $("copyHelp").textContent = t(Object.hasOwn(words, e.message) ? e.message : "stale-note");
    } finally {
      if (report === current) $("rewrite").disabled = false;
    }
  };
  $("copy").onclick = async () => {
    const row = selected;
    if (!row?.suggestion) return;
    try {
      await navigator.clipboard.writeText(row.suggestion);
      if (selected === row) $("copyHelp").textContent = t("copied");
    } catch {
      if (selected === row) $("copyHelp").textContent = t("manualCopy");
    }
  };
  $("diagram").onclick = () => share(true);
  $("export").onclick = () => share(false);
  $("close").onclick = () => $("dialog").close();
  $("dialog").onclose = () => { if (!$("dialog").open) $("dialogBody").replaceChildren(); };
  $("guide").onclick = () => open("guide", ...["workflow", "rules", "limits"].flatMap(k =>
    [el("h3", t(k)), el("p", t(k + "Text"))]));
  translate();
  exampleRun();
})();
