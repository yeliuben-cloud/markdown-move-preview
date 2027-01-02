# Changes

## 0.4.0 · 2027-01-02

- Preview and download one unified diff across every affected note at its original path. Reuse the lookup indexes for all edits and fail the full export if a target is unverified.
- Test real Git application on temporary folders, including non-ASCII paths, CRLF, BOM and a missing final newline.

## 0.3.0 · 2027-01-01

- Preview and download a revised copy of one source note. Use `--rewrite` with its exact original path to print the same copy.
- Verify links before and after applying destination changes. Keep file contents separate from masked reports and preserve original line endings, BOMs, link labels and titles.

## 0.2.0 · 2027-01-01

- Compare two to eight possible moves against one original Markdown library. Rank valid destinations, identify conflicts and open the detailed report for a selected move.
- Export comparison summaries, Markdown tables, CSV and JSON with optional path masking. Accept repeated `--alternative` in the CLI.
- Compare all options with count-only simulations. Exercise folder moves, strict mode, ties, masking and the full 50,000-link limit.

## 0.1.1 · 2027-01-01

- Skip ordinary Markdown links that point to existing extensionless files such as `LICENSE` or `Makefile`. Only the file names are needed. Wikilinks can still resolve to the corresponding notes.
- Report a link that would silently switch from a note to a plain file. Retain explicit `.md` in the proposed repair.
- Cover both cases in tests, including a large non-text file, a directory move and a masked export.

## 0.1.0 · 2027-01-01

- Preview a proposed Markdown file or directory move in an offline HTML page or Node.js CLI.
- Compare original and projected destinations. Separate broken, ambiguous and silently retargeted links from existing issues, new matches and stable targets.
- Inspect the source line, UTF-16 column, actual target and intended note before copying a checked replacement.
- Filter results, switch between English and Simplified Chinese and export JSON, CSV, Markdown or Mermaid. Optional masking keeps names and destinations out of shared reports.
- Include a six-note example, a generated review, regression tests and a reproducible single-page build.

This release checks note paths only. Review heading and block anchors in the editor.
