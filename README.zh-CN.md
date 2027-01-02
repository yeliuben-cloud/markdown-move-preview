# Markdown Move Preview · 移动笔记前检查链接

[English](README.md) · [下载单文件 HTML](https://github.com/yeliuben-cloud/markdown-move-preview/releases/latest/download/MarkdownMove.html) · [查看示例报告](examples/review.md) · [全部版本](https://github.com/yeliuben-cloud/markdown-move-preview/releases)

**最容易漏掉的问题，是链接仍能打开，却已经指向另一篇笔记。** 整理 Markdown 笔记、改文件名或移动目录前，先模拟一次，找出新增断链、同名歧义和指向改变。

下载 `MarkdownMove.html` 后直接在现代浏览器中打开即可。网页和命令行共用同一套解析规则，均在本机运行，保留原文件。网页支持中英文切换，无需安装插件或登录账号。

## 从示例开始

打开网页会自动载入[野外手册的 6 篇笔记](examples/atlas/Index.md)。示例把 `Field/Route.md` 移到 `Archive/Survey.md`。

路线笔记里有条 `Weather.md#wind` 链接。两个目录中恰好都有 Weather.md。移动后，这条链接会从[实地天气预报](examples/atlas/Field/Weather.md)跳到[上一年冬天的记录](examples/atlas/Archive/Weather.md)。选择第一条“指向改变”即可看到建议 `../Field/Weather.md#wind`。同一次移动还会让 `[[Survey]]` 匹配到两篇笔记，可以改用 `Drafts/Survey` 明确原来的目标。

| 13 条内部链接 | 数量 | 需要留意什么 |
| --- | ---: | --- |
| 指向改变 | 1 | 链接可以打开，目标已变化 |
| 新增断链 | 5 | 原来能定位，移动后找不到 |
| 新增歧义 | 1 | 原来只有一个匹配项，移动后出现多个 |
| 原有问题 | 1 | 模拟前就无法唯一定位 |
| 新解析成功 | 1 | 确认新匹配到的笔记符合原意 |
| 指向稳定 | 4 | 前后仍能找到同一篇笔记 |

前三类合计 **7 条新增风险，分布在 4 篇来源笔记中**。工具会在模拟移动后的索引中重新解析每条建议，确认它能找到原来的笔记。测试还将示例中 7 条建议逐项应用到独立副本，再重新读取核对。

### 影响关系图

箭头从**移动后的来源笔记**指向**希望保留的目标**。同一来源、目标和状态的多条链接会合并显示。查看[完整报告](examples/review.md)还可以对照移动后实际会打开哪篇笔记。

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

## 一次比较最多八个位置

展开 **比较多个目标位置**，点击 **比较方案**。内置示例的[对比表](examples/destinations.md)中，每个方案均从同一份六篇笔记的原始索引开始计算。

| `Field/Route.md` 的目标位置 | 新增风险 | 指向改变 | 受影响的笔记 |
| --- | ---: | ---: | ---: |
| `Field/New.md` | 4 | 0 | 3 |
| `Archive/Route.md` | 5 | 1 | 3 |
| `Archive/Survey.md` | 7 | 1 | 4 |
| `Index.md` | 已存在 | — | — |

点击 **查看链接** 可逐条核对方案。详情上方显示当前查看的移动路径。点 **模拟移动** 可回到主路径。比较表导出全部方案，详细报告和影响关系图仅对应当前查看的方案。

```sh
node cli.cjs --demo --alternative Archive/Route.md --alternative Field/New.md --alternative Index.md --format markdown
node cli.cjs --root examples/atlas --from Field --to Archive/Field --alternative Library/Field --mask --format csv
```

在 `--to` 或 `--demo` 后最多追加 7 个 `--alternative`。按新增风险数、指向改变数、受影响的来源笔记数及输入顺序依次排序。风险少的方案也可能影响重要链接，请在移动前核对。路径冲突等无效项保留原编号并排在末尾。没有可用目标时 JSON 的 `first` 为 `null`。请勿重复填写相同路径。`--mask` 去掉原路径和目标名称，保留计数和方案编号。支持摘要、JSON、Markdown 和 CSV 对比表。Mermaid 仅用于单个目标。

## 使用自己的笔记

1. 点击**选择文件夹**，选择包含新旧位置以及其他引用笔记的共同根目录。如果浏览器只能选择文件，所选文件会被视为处于同一级目录。
2. 从“原笔记或目录”选择要移动的对象。输入含名称的新相对路径，目录用 `/` 分隔，笔记带 `.md` 后缀。移动目录时请填写新目录的完整路径，暂不支持合并进已有目录。
3. 点击**模拟移动**。按状态筛选、搜索路径，点击某一行，对照原目标、移动后实际会打开的笔记和应保留的目标。
4. 真正整理笔记时，在编辑器中只替换链接目标，保留括号、标题、显示文本或双链别名。先在副本里核对。没有建议时需要手动判断。

结果基于选择文件时的内容。修改磁盘上的笔记后，请重新选择文件夹。点击**清空**即可从页面移除本次索引和报告。

## 下载修订副本

选中有建议的风险链接，点 **预览修订副本**，核对这篇来源笔记的所有目标变更。展开修订正文检查全文，再点 **下载笔记副本**。示例中的 `Index.md` 有三处变化，`Field/Route.md` 有两处。移动范围以外的引用笔记也可能需要修订。

```sh
node cli.cjs --demo --rewrite Index.md > revised-Index.md
node cli.cjs --root examples/atlas --from Field/Route.md --to Archive/Survey.md --rewrite Field/Route.md > revised-Survey.md
```

`--rewrite` 填写笔记**移动前的相对路径**。命令行只会选取目录扫描中完全匹配的笔记。网页保留本次选择的文件引用，生成副本时重新读取该笔记，清空或重新选择目录会移除旧引用。修改磁盘文件后请重新载入。副本包含完整正文、元数据和私密链接，请另存到原目录以外，对照备份检查。命令行重定向请使用新文件名。

此笔记的每个新增风险都必须有可验证的建议。工具核对链接原文和位置，仅替换对应目标，再按模拟移动后的路径重新扫描。标题、双链别名、BOM、混合换行以及替换范围外的空白都保留。原先已无法解析的链接维持原状。支持的语法与预览相同，不会自动移动或改写工作目录。手动应用后请再次检查。

`--rewrite` 每次仅适用一个移动方案，不能与 `--mask`、`--format`、`--alternative` 或 `--strict` 混用。找不到原文件、没有新增风险、输出过大或复核失败时返回 2，标准输出为空。

## 一次预览多篇笔记的链接补丁

选择**预览链接补丁**。[示例笔记库](examples/atlas/Index.md)会列出 4 篇笔记中的 7 处修改。检查原路径和补丁内容后，下载 `markdown-links.patch`。也可以在仓库根目录运行：

```sh
node cli.cjs --demo --format patch > markdown-links.patch
git apply --check --directory=examples/atlas markdown-links.patch
```

处理自己的笔记库时，用 `--root`、`--from`、`--to` 和 `--format patch`。在笔记库的干净副本中，以该目录为根检查补丁。先审核并在**原路径**应用链接修改，再单独移动文件或目录，最后复查链接。补丁不包含移动、新建或删除文件的操作。

每一篇都必须通过单篇修订的指向复核。原本无法解析的链接保持不变。补丁含真实路径、改动行及每侧最多三行上下文，报告隐藏设置不适用于它，请单独保存。命令行不能同时启用 `--mask`、`--strict`、`--rewrite` 或备选位置。

仅在有已验证修改时生成补丁。需要 LF 或 CRLF 换行，以及无歧义、可移植的来源路径。补丁上限为 32 MiB，网页预览前 50 篇和 4 万字符。生成补丁不需要 Git。已安装 Git 时，测试会在临时目录中检查并应用补丁。

## 命令行

使用 Node.js 20 或更新版本，在源码目录中运行。命令行只读取笔记，最后两行通过终端重定向保存报告。

```sh
node cli.cjs --demo
node cli.cjs --root examples/atlas --from Field/Route.md --to Archive/Survey.md --format json
node cli.cjs --root examples/atlas --from Field --to Library/Field --strict
node cli.cjs --demo --format markdown --mask > review.md
node cli.cjs --demo --format mermaid > impact.mmd
```

`--root` 默认使用当前工作目录。`--demo` 允许搭配输出参数，不能和目录、来源路径或目标路径同时指定。

| 格式 | 内容 |
| --- | --- |
| `summary` | 命令行默认输出，含统计和所有非稳定链接的位置 |
| `json` | 全部链接的位置、移动前后路径、解析状态和建议 |
| `csv` | 全部链接明细，对可能被表格软件识别成公式的前缀做转义，浏览器导出带 UTF-8 BOM |
| `markdown` | 可贴进代码审查的摘要，优先列出指向改变的链接，最多 25 条风险，较小的报告附 Mermaid 图 |
| `mermaid` | 单独输出 `.mmd` 文件，支持最多 120 组不同来源、目标和状态，超过时可导出 JSON 或 CSV |

退出码 `0` 表示报告生成成功。加入 `--strict` 后，新增断链、歧义或指向改变会让命令返回 `1`。比较多个目标时，只要有一个方案无效或存在新风险就会返回 `1`，即使其余方案没有风险。仅有原先就存在的问题时不会触发。参数、输入或导出错误返回 `2`。报告写入标准输出，错误提示写入标准错误。

## 匹配规则和边界

- **普通 Markdown 链接**按来源笔记的相对路径查找，区分大小写。以 `/` 开头时从所选根目录定位。匹配前会解码 URI 转义。无扩展名的链接若直接指向已有文件（如 `LICENSE`），就跳过这条非笔记链接，其他情况尝试补上 `.md`。若原先指向笔记的链接在移动后改为打开普通文件，报告会将 `afterState` 标为 `file`。
- **双链和笔记嵌入**使用 Unicode NFC 规范化后的小写路径。优先精确匹配根目录下的路径，再按完整路径段查找唯一后缀。以 `./` 或 `../` 开头时只按来源笔记的相对路径匹配，以 `/` 开头时只从根目录匹配。多个候选保留为歧义。
- 模拟会记录每篇笔记移动前后的对应关系，再重新解析原链接。报告中的 `expected` 是原目标移动后的位置，`after` 是保留原链接时实际会打开的位置。
- 行号和列号从 1 开始，指向原文件中链接目标的开头。列按 UTF-16 代码单元计数，忽略文件开头的 BOM。尽量保留查询参数和锚点，标题和块是否存在需要另外核对。

支持单行的行内链接、双链和笔记嵌入。跳过围栏及缩进代码块、单行代码片段、HTML 注释、开头的 YAML 元数据、外部网址、页内锚点及非笔记扩展名。暂不解析引用式定义、HTML 链接、元数据别名及编辑器特有规则。笔记名中间有点号时需写全 `.md` 扩展名。嵌套或跨行语法的结果可能与编辑器不同。

## 隐私与容量

单文件页面内嵌所有脚本，内容安全策略禁止联网请求，不持久保存索引。命令行只读取所选目录下的文件，不会打开链接里写的路径。跳过点号开头的名称及 `node_modules`，命令行还会跳过符号链接并拒绝符号链接根目录。除笔记路径外，索引还会记录最多 100,000 个无扩展名文件的名称，用于判断是否为直接文件引用。只读取 Markdown 文件的内容。其他文件、空目录、操作系统的命名限制仍需另行核对。

导出不受界面筛选影响。完整报告可能含有私密名称、路径、查询参数或锚点。勾选隐藏路径或使用 `--mask` 后，文件名会替换为本次报告中的编号，链接原文和修改建议也会移除。统计、行列位置和引用关系仍然可见，请在分享前检查。

| 输入 | 上限 |
| --- | ---: |
| UTF-8 Markdown 笔记 | 5,000 篇 |
| 单篇 / 总计 | 1 MiB / 32 MiB |
| 内部链接 | 50,000 条 |
| 相对路径 / 链接目标 | 512 / 2,048 个 UTF-16 代码单元 |
| 命令行遍历的目录条目 | 100,000 个 |

## 测试与构建

```sh
node --test test.cjs cli.test.cjs compare.test.cjs rewrite.test.cjs patch.test.cjs
node build.cjs
```

构建结果写入 `dist/MarkdownMove.html`。无需第三方运行时依赖。发布的 ZIP 内含源码、示例、测试及单文件网页。`SHA256SUMS.txt` 可用于核对两个下载文件。

[设计参考](research.md) · [版本记录](CHANGELOG.md)

本项目独立开发，使用 OpenAI Codex 辅助编写和测试。
