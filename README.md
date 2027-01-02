# Markdown Move Preview

[简体中文](README.zh-CN.md) · [Download offline HTML](https://github.com/yeliuben-cloud/markdown-move-preview/releases/latest/download/MarkdownMove.html) · [Example report](examples/review.md) · [Releases](https://github.com/yeliuben-cloud/markdown-move-preview/releases)

**A link can still open and take you to the wrong note.** Preview a file rename or a folder move before reorganizing a Markdown library. See which links break, pick up a second match, or quietly switch targets.

Open the single HTML file locally or run the Node.js CLI. Both use the same scanner, run offline and leave the original files alone. No installation, account or editor plugin is needed for the HTML version.

## Try one move

Open **MarkdownMove.html**. The [six-note field atlas](examples/atlas/Index.md) loads automatically. The proposed move is `Field/Route.md` → `Archive/Survey.md`.

The route links to `Weather.md#wind`. Both folders contain a weather note. The link would open [last winter's records](examples/atlas/Archive/Weather.md) instead of [the field forecast](examples/atlas/Field/Weather.md). The inspector suggests `../Field/Weather.md#wind`. It also catches `[[Survey]]` becoming ambiguous and suggests the more specific `Drafts/Survey`.

| Result for the 13 links | Count | What to review |
| --- | ---: | --- |
| Retargeted | 1 | A valid link would reach a different note. |
| Broken | 5 | A unique target would disappear or move out of reach. |
| Ambiguous | 1 | More than one note would match. |
| Already unresolved | 1 | The original link already had a problem. |
| Newly resolved | 1 | Confirm the new match is intentional. |
| Stable | 4 | The same logical note is reachable after the move. |

The first three rows add up to **7 risks across 4 source notes**. Each suggestion is checked against the simulated index. The test suite also applies all seven suggestions to a separate copy and scans the result again.

### Impact map

Arrows go from the **source after the move** to its **intended target**. The retargeted arrow shows the note to preserve. The table in the [full example](examples/review.md) shows the unintended destination too. Two links of the same kind between the same notes share an arrow.

```mermaid
flowchart LR
  n1["n1 · Drafts/Survey.md"]
  n2["n2 · Archive/Survey.md"]
  n3["n3 · Field/Permit.md"]
  n4["n4 · Field/Weather.md"]
  n5["n5 · Index.md"]
  n1 -->|broken| n2
  n3 -->|broken| n2
  n2 -->|retargeted| n4
  n2 -->|broken| n3
  n5 -->|broken x2| n2
  n5 -->|ambiguous| n1
```

## Compare up to eight destinations

Expand **Compare destinations** and choose **Compare options**. The demo's [comparison](examples/destinations.md) starts from the same six notes for every move.

| Destination for `Field/Route.md` | New risks | Changes target | Affected notes |
| --- | ---: | ---: | ---: |
| `Field/New.md` | 4 | 0 | 3 |
| `Archive/Route.md` | 5 | 1 | 3 |
| `Archive/Survey.md` | 7 | 1 | 4 |
| `Index.md` | Already exists | — | — |

Select **View links** to inspect a candidate. The heading above the detailed report identifies the move being shown. **Preview move** returns to the primary path. The comparison exports cover all options. The detailed report and impact map cover the selected move only.

```sh
node cli.cjs --demo --alternative Archive/Route.md --alternative Field/New.md --alternative Index.md --format markdown
node cli.cjs --root examples/atlas --from Field --to Archive/Field --alternative Library/Field --mask --format csv
```

Use `--alternative` up to seven times with `--to` or `--demo`. Rank by new risks, then retargeted links, affected source notes and input order. A lower count may still involve an important link. Review the detailed changes before moving anything. Blocked options keep their original numbers and appear last. With no valid move, JSON `first` is `null`. Identical destinations are rejected. `--mask` removes source and target names while preserving counts and option numbers. Comparisons accept summary, JSON, Markdown and CSV. Mermaid needs a single destination.

## Use your own folder

1. Select **Choose folder** and choose the common root of the original and proposed locations. Include the notes that link into that folder. Browsers without directory selection can only read a flat selection of files.
2. Select a note or directory. Enter its complete new path, including the new name. Use forward slashes and include `.md` for a file. Choose a new directory name for a folder move. Merging into an existing directory is unsupported.
3. Click **Preview move**. Use the status buttons or search by path, then select a row. Compare the old target, the destination that would open and the target you meant to keep.
4. Copy only the suggested destination into your editor when you make the move. Keep the brackets, display text, title and wiki alias. Review the result on a copy first. An empty suggestion means the target needs a manual check.

The preview uses the selected snapshot. Choose the folder again after editing files on disk. **Clear** removes the loaded index and report from the page.

## Download a revised note

Select a risk with a suggested destination. Choose **Preview revised note** and inspect the old and new destinations for that entire source note. Expand the text to review everything, then choose **Download Markdown copy**. In the demo, `Index.md` has three edits and `Field/Route.md` has two. Notes outside the moved folder can need changes too.

```sh
node cli.cjs --demo --rewrite Index.md > revised-Index.md
node cli.cjs --root examples/atlas --from Field/Route.md --to Archive/Survey.md --rewrite Field/Route.md > revised-Survey.md
```

Use the note’s **original relative path**, even if it will move. The CLI selects only exact names from its directory scan. The browser holds local file references until you clear or replace the library, reading that note again on request. Reload after any external edit. The download includes the full text, front matter and private links. Store it outside the source folder and compare with your backup. Use a new filename for redirection.

Every recognized new risk in that note must have a checked suggestion. The scanner verifies the original destinations and positions, substitutes only those spans, and scans the result again on the proposed paths. This preserves titles, wiki aliases, BOM, mixed newlines and trailing whitespace outside the replacements. Existing unresolved links are left alone. These checks have the same syntax limits as the preview. The tool never moves files or updates your working tree. Run a fresh preview after applying copies yourself.

Use `--rewrite` on its own with one move. It cannot be combined with `--mask`, `--format`, `--alternative` or `--strict`. Unknown sources, unchanged notes, oversize output or a failed check produce exit 2 with empty stdout.

## Review all link changes in one patch

Choose **Preview link patch**. The [field atlas](examples/atlas/Index.md) example produces seven link edits in four notes. Inspect the original paths and the text before downloading `markdown-links.patch`. With the CLI, from this repository's root:

```sh
node cli.cjs --demo --format patch > markdown-links.patch
git apply --check --directory=examples/atlas markdown-links.patch
```

For your own library, use `--root`, `--from` and `--to` with `--format patch`. Check the patch inside a clean copy of that library, with Git running at its root. Review and apply the link edits at the **original paths** before moving the file or folder separately. A patch never moves, creates or deletes your notes. Verify the resulting links after the move.

All changed notes must pass the same destination checks as individual copies. Pre-existing unresolved links are left alone. Patch output includes real names, edited text and up to three lines of surrounding context on each side. Report masking does not cover it. Store it separately. The CLI refuses `--mask`, `--strict`, `--rewrite` and alternate destinations in patch mode.

A patch needs at least one verified change, LF or CRLF input and unambiguous, portable source paths. Patch output is limited to 32 MiB. The preview shows the first 50 sources and 40,000 characters. Git is optional for generating the file. If installed, the test suite also checks and applies patches in temporary folders.

## CLI

Use Node.js 20 or later from the source folder. All commands below are read-only. Shell redirection writes the named report.

```sh
node cli.cjs --demo
node cli.cjs --root examples/atlas --from Field/Route.md --to Archive/Survey.md --format json
node cli.cjs --root examples/atlas --from Field --to Library/Field --strict
node cli.cjs --demo --format markdown --mask > review.md
node cli.cjs --demo --format mermaid > impact.mmd
```

`--root` defaults to the working directory. Use `--demo` on its own or with output options. Do not combine it with a root or move paths.

| Output | Contents |
| --- | --- |
| `summary` | Counts and one line per non-stable link. The CLI default. |
| `json` | All links with positions, old and new paths, resolution states and checked suggestions. |
| `csv` | All link rows. Spreadsheet formula prefixes are escaped. The browser adds a UTF-8 BOM. |
| `markdown` | A review table with up to 25 risks, prioritizing retargeted links. Small reports include a Mermaid diagram. |
| `mermaid` | A standalone `.mmd` file with at most 120 distinct source, target and status combinations. Use JSON or CSV above this limit. |

Exit `0` means the report completed. With `--strict`, exit `1` means at least one newly broken, ambiguous or retargeted link. For comparisons, any risky or invalid option triggers exit `1`, even if another option is safe. An existing unresolved link alone does not fail this check. Exit `2` indicates a usage, input or export error. Reports go to stdout and diagnostics to stderr.

## Matching rules

- **Markdown** uses a case-sensitive relative path from the source note. A leading slash starts at the selected root. URI escapes are decoded for matching. If an extensionless path already points to a file such as `LICENSE`, the link falls outside the note scan. Otherwise the scanner tries `.md`. If a note link would switch to a plain file after a move, the report shows `afterState` as `file`.
- **Wikilinks and note embeds** use Unicode NFC and lowercasing. Try the full path from the root first, then a unique suffix of complete path segments. With `./` or `../`, resolve relative to the source only. With `/`, resolve from the root only. Multiple candidates remain ambiguous.
- A move remaps the original note identities and resolves the same link text a second time. `expected` is the original target at its new location. `after` is what the unchanged link would open.
- A location identifies the start of a destination in the original file. Lines and UTF-16 columns start at 1, ignoring an initial BOM. Queries and fragments are kept when possible. Heading and block existence is unchecked.

This is a deliberately small Markdown subset. It handles single-line inline links, wikilinks and note embeds. It skips fenced or indented code, single-line code spans, HTML comments, opening YAML front matter, external URLs, same-note anchors and non-note extensions. Reference definitions, HTML links, aliases in metadata and renderer-specific resolution rules are outside its scope. Dotted note names need an explicit `.md`. Nested syntax and multiline constructs can yield different results in your editor.

## Privacy and limits

The portable page embeds all scripts, blocks network connections through its content security policy and keeps no persistent index. The CLI reads the selected directory and never opens paths discovered in links. Names beginning with a dot and `node_modules` are skipped. The CLI also skips symbolic links and rejects a symbolic link root. The index includes note paths and up to 100,000 extensionless file names to distinguish literal references. Only Markdown file contents are read. Verify other files, empty directories and filesystem naming rules separately.

Exports ignore interface filters. Full reports can contain sensitive names, paths, queries and fragments. The **mask** checkbox and `--mask` replace names with report-local IDs and omit destinations and suggestions. Counts, relationships and locations remain visible. Review before sharing.

| Input | Limit |
| --- | ---: |
| UTF-8 Markdown notes | 5,000 |
| Per note / total | 1 MiB / 32 MiB |
| Scanned local links | 50,000 |
| Relative path / link destination | 512 / 2,048 UTF-16 code units |
| Directory entries visited by CLI | 100,000 |

## Build and verify

```sh
node --test test.cjs cli.test.cjs compare.test.cjs rewrite.test.cjs patch.test.cjs
node build.cjs
```

The build writes `dist/MarkdownMove.html`. There are no third-party runtime dependencies. The release ZIP includes the source, sample notes, tests and portable HTML. `SHA256SUMS.txt` covers both downloadable packages.

[Design references](research.md) · [Changes](CHANGELOG.md)

Developed and tested with assistance from OpenAI Codex. This is an independent project.
