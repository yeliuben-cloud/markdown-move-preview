# Why preview a move?

Two directories each contain a `Weather.md`. A relative link in a route note opens the field forecast. Move the route to the archive and the link opens a historical log instead. The name and heading exist in both folders. Checking that the link opens would miss the change.

This project tracks the identity of the old target, applies a proposed move to an in-memory index, then compares that identity with the new match. Its [worked example](examples/review.md) deliberately includes a silent switch, an ambiguous name, an old problem and a newly working link.

## Projects examined

Star counts below are a GitHub API snapshot from 2027-01-01 UTC. They indicate the size of the projects we looked at and can change.

| Project | Stars | Idea considered |
| --- | ---: | --- |
| [Mermaid](https://github.com/mermaid-js/mermaid) | 91,734 | Plain text diagrams are easy to review alongside Markdown. The exporter groups repeated edges and assigns diagram IDs. |
| [Obsidian releases and community directory](https://github.com/obsidianmd/obsidian-releases) | 24,518 | Notes often mix standard destinations, aliases, wikilinks and embeds. The sample library exercises these together. |
| [Quartz](https://github.com/jackyzha0/quartz) | 13,804 | A folder of linked notes can also be a publishing source. Ambiguous names deserve a separate review state. |
| [lychee](https://github.com/lycheeverse/lychee) | 4,259 | A command-line report and a meaningful exit code make a check usable during review. |

## Related community tools

- [Broken Links](https://github.com/ipshing/obsidian-broken-links) helps surface unresolved links and headings in Obsidian. This preview keeps existing problems separate from those introduced by the move.
- [Update Relative Links](https://github.com/val3344/obsidian-update-relative-links) addresses link maintenance when files move. Here, the user can compare several proposed names without writing a file.
- [Mermaid Maker](https://github.com/Akitaroh/obsidian-mermaid-maker) connects notes with visual diagram editing. Here, exported diagram source can travel with the review.

These projects provided design context. The scanner, resolver, test notes and interface are implemented independently. The portable HTML does not bundle another editor or a Mermaid renderer.

## Interpretation

[Obsidian's link notation](https://help.obsidian.md/links) and [Quartz's wikilink documentation](https://quartz.jzhao.xyz/features/wikilinks) describe different parts of the note ecosystem. The [matching rules](README.md#matching-rules) used here are intentionally explicit. If an editor uses a proximity rule or metadata alias, compare its actual result before changing links.

The export follows [Mermaid flowchart syntax](https://mermaid.js.org/syntax/flowchart.html). GitHub supports [diagrams in Markdown](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams). Its renderer version can differ from a local editor's version. The review table remains usable on its own.
