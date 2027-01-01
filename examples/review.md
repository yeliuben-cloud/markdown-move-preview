## Markdown move preview

`Field/Route.md` → `Archive/Survey.md`

**7 at risk** across 4 source notes. 1 retargeted, 5 broken, 1 ambiguous.
Checked 13 links in 6 notes. 1 already unresolved, 1 newly resolved, 4 stable.

| Risk | Original location | Opens after move | Intended target | Suggested destination |
| --- | --- | --- | --- | --- |
| retargeted | `Field/Route.md:5:21` | `Archive/Weather.md` | `Field/Weather.md` | `../Field/Weather.md#wind` |
| ambiguous | `Index.md:5:24` | ambiguous | `Drafts/Survey.md` | `Drafts/Survey` |
| broken | `Drafts/Survey.md:4:21` | missing | `Archive/Survey.md` | `../Archive/Survey.md` |
| broken | `Field/Permit.md:3:30` | missing | `Archive/Survey.md` | `Archive/Survey#North loop` |
| broken | `Field/Route.md:6:12` | missing | `Field/Permit.md` | `../Field/Permit` |
| broken | `Index.md:3:18` | missing | `Archive/Survey.md` | `Archive/Survey.md#north-loop` |
| broken | `Index.md:4:18` | missing | `Archive/Survey.md` | `Archive/Survey#North loop` |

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

_Dry run only. Check headings and block references separately._
