// A small, deliberately bounded scanner for note destinations. It never renders Markdown.
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.MoveScan = make();
})(this, function () {
  "use strict";
  const MAX_NOTE = 1024 * 1024, MAX_LINKS = 50000, MAX_DEST = 2048;
  const encoder = new TextEncoder();

  function markdown(line, open) {
    let i = open + 1;
    while (line[i] === " " || line[i] === "\t") i++;
    const angled = line[i] === "<";
    const start = angled ? ++i : i;
    let depth = 0;
    for (; i < line.length && i - start <= MAX_DEST; i++) {
      const c = line[i];
      if (c === "\\") { i++; continue; }
      if (angled) {
        if (c === ">") break;
      } else {
        if (c === "(") depth++;
        if (c === ")") {
          if (!depth) break;
          depth--;
        }
        if (c === " " || c === "\t") break;
      }
    }
    if (i - start > MAX_DEST) throw Error("long-link");
    if (i <= start || i >= line.length) return null;
    const end = i;
    if (angled && line[i++] !== ">") return null;
    while (line[i] === " " || line[i] === "\t") i++;
    if (line[i] === '"' || line[i] === "'" || line[i] === "(") {
      const quote = line[i] === "(" ? ")" : line[i];
      i++;
      while (i < line.length && line[i] !== quote) {
        if (line[i] === "\\") i++;
        i++;
      }
      if (line[i++] !== quote) return null;
      while (line[i] === " " || line[i] === "\t") i++;
    }
    return line[i] === ")" ? { start, end, next: i + 1 } : null;
  }

  // A blank or external destination can never depend on the selected move.
  function target(raw, kind) {
    const split = raw.search(/[?#]/);
    const stem = split < 0 ? raw : raw.slice(0, split);
    const suffix = raw.slice(stem.length);
    if (!stem || stem.startsWith("//") || /^[a-z][\w+.-]*:/i.test(stem)) return null;
    let path = kind === "markdown" ? stem.replace(/\\([\\()[\] ])/g, "$1") : stem;
    try { path = decodeURIComponent(path); }
    catch { return { invalid: true, suffix }; }
    if (path.startsWith("//") || /^[a-z][\w+.-]*:/i.test(path)) return null;
    if (/[\x00-\x1f\x7f\\]/.test(path)) return { invalid: true, suffix };
    const leaf = path.slice(path.lastIndexOf("/") + 1);
    if (!leaf || leaf === "." || leaf === "..") return null;
    if (leaf.includes(".") && !/\.md$/i.test(leaf)) return null;
    return { path, suffix, invalid: false };
  }

  function scan(text, limit = MAX_LINKS) {
    if (typeof text !== "string" || text.length > MAX_NOTE || encoder.encode(text).length > MAX_NOTE)
      throw Error("note-too-large");
    if (text.includes("\0")) throw Error("bad-encoding");
    const result = [];
    let fence = null, comment = false, front = false, number = 0;
    // Each returned location points to the start of the destination, not the link label.
    function capture(line, kind, start, end) {
      if (end - start > MAX_DEST) throw Error("long-link");
      const value = line.slice(start, end);
      const destination = value.trim();
      if (!destination) return;
      const parts = target(destination, kind);
      if (!parts) return;
      if (result.length >= limit) throw Error("too-many-links");
      result.push({ kind, line: number, column: start + value.length - value.trimStart().length + 1,
        destination, ...parts });
    }
    for (const item of text.matchAll(/[^\r\n]*(?:\r\n?|\n|$)/g)) {
      number++;
      const line = (number === 1 ? item[0].replace(/^\uFEFF/, "") : item[0]).replace(/[\r\n]+$/, "");
      if (number === 1 && /^---[ \t]*$/.test(line)) { front = true; continue; }
      if (front) { if (/^(?:---|\.\.\.)[ \t]*$/.test(line)) front = false; continue; }
      if (!comment) {
        const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
        if (fence) {
          if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length &&
              !line.slice(marker[0].length).trim()) fence = null;
          continue;
        }
        if (marker) { fence = marker[1]; continue; }
        if (/^(?: {4}|\t)/.test(line)) continue;
      }
      let labels = 0, noWikiEnd = false;
      for (let i = 0; i < line.length;) {
        if (comment) {
          const end = line.indexOf("-->", i);
          if (end < 0) break;
          comment = false;
          i = end + 3;
        } else if (line.startsWith("<!--", i)) {
          comment = true; i += 4;
        } else if (line[i] === "\\") {
          i += 2;
        } else if (line[i] === "`") {
          let n = 1;
          while (line[i + n] === "`") n++;
          i += n;
          while (i < line.length) {
            if (line[i] !== "`") { i++; continue; }
            const begin = i;
            while (line[i] === "`") i++;
            if (i - begin === n) break;
          }
        } else if (!noWikiEnd && line.startsWith("[[", i)) {
          const end = line.indexOf("]]", i + 2);
          if (end < 0) { noWikiEnd = true; i += 2; continue; }
          const body = line.slice(i + 2, end);
          const pipe = body.indexOf("|");
          const length = pipe < 0 ? body.length : pipe;
          if (!body.includes("[[")) capture(line, "wiki", i + 2, i + 2 + length);
          i = end + 2;
        } else if (line[i] === "[") {
          labels++; i++;
        } else if (line[i] === "]" && labels) {
          labels--;
          const link = line[i + 1] === "(" && markdown(line, i + 1);
          if (link) {
            capture(line, "markdown", link.start, link.end);
            i = link.next;
          } else i++;
        } else i++;
      }
    }
    return result;
  }
  return { MAX_NOTE, MAX_LINKS, MAX_DEST, scan, target };
});
