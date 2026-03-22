# ASA OpenCode Localization Tool Design

## 目标

构建一个最小可用的 CLI 工具，用于管理 *ARK: Survival Ascended* 本地化工作流。首版优先提供稳定、可测试、可扩展的命令接口与模块边界，不在第一阶段强行实现完整的 Unreal `.pak`、`.locres`、`.ufont` 二进制细节。

首版的真实目标不是生成可直接用于游戏加载的最终产物，而是提供一套明确、严格、可测试的本地化工作区协议与 CLI 契约，为后续接入真实 Unreal 工具链做准备。

## 范围

首版包含以下命令：

- `init`
- `unpack`
- `export-strings`
- `build-font`
- `pack`

首版保证：

- 命令可运行
- 参数和路径校验完整
- 项目结构可初始化
- 工作区流程闭环可测试
- 未完成的底层能力通过显式适配器或明确错误暴露，不允许伪成功

首版不包含：

- 完整 Unreal `.pak` 格式原生实现
- 完整 `.locres` binary 解析与回编译
- 真实 `.ufont` 二进制生成器
- Translation API 集成

## MVP 验收标准

只有满足以下条件，首版才算完成：

- 用户可以通过 `init` 创建一个标准项目目录与配置文件
- 用户可以通过 `export-strings` 对受支持的输入样本导出标准 JSON
- 用户可以通过 `build-font` 生成明确标记为占位产物的字体 manifest
- 用户可以调用 `unpack` 与 `pack`，并在未接入真实 adapter 时得到明确失败结果
- 所有命令都具备稳定的参数、退出码、stdout/stderr 约定
- 所有未实现能力都必须失败退出，且不得生成伪装成真实游戏产物的文件

首版最小闭环定义为：

1. `init` 建立项目
2. `export-strings` 生成翻译 JSON
3. `build-font` 生成字体 manifest
4. `pack` / `unpack` 在缺失真实能力时返回可预期错误

这个闭环的目标是验证工具协议与工程结构，不承诺首版直接完成游戏可加载打包。

## 全局 CLI 契约

### 退出码

- `0`：成功
- `1`：参数或输入校验失败
- `2`：未实现能力或缺失 adapter
- `3`：外部工具执行失败
- `4`：文件系统写入失败

### stdout/stderr 规则

- `stdout` 仅输出成功结果
- `stderr` 仅输出失败结果
- 每次命令执行只输出一行主结果
- 默认输出采用稳定文本格式：`OK <command> <message>` 或 `ERR <command> <code> <message>`
- 不输出额外说明性文本
- `--help` 是例外，可输出多行用法文本
- `--version` 输出单行版本号

其中 `<code>` 固定为文本错误码，不使用数字退出码。

示例：

```text
OK init created D:\work\ASA_Chinese_Mod
ERR pack NOT_IMPLEMENTED no pak adapter configured
```

### 通用失败无副作用规则

- 所有写操作先写入临时路径，再执行原子 rename
- 命令失败时不得留下目标产物文件
- 已存在文件不得被修改
- 若创建了临时文件，必须在失败路径清理
- 失败时不得输出 `OK` 前缀文本
- 对多文件命令，若执行过程中创建了新目录或新文件，失败时必须整体回滚本次新建内容
- 若目录是命令执行前已存在的，只允许保留该目录本身，不允许留下本次失败产生的子文件

### 通用覆盖规则

- 首版不支持 `--force`
- 任何目标文件已存在时直接失败
- 任何要求“新建空目录”的目标目录若已存在且非空，则直接失败
- 已存在但为空的目标目录，只有命令文档明确允许时才可使用

### 通用路径边界规则

- 首版允许用户显式指定任意本地路径
- 所有路径都必须先做规范化
- 禁止通过相对跳转、保留名或非法片段绕过目标路径解析
- 当命令要求“项目根相对路径”时，必须以项目根为基准解析
- `loc_config.json` 中的 `workspace` 一律相对项目根目录解析

### 通用帮助契约

- `--help` 返回退出码 `0`，输出命令用法
- `--version` 返回退出码 `0`，输出版本号
- 未知命令返回退出码 `1`
- 缺失必填参数返回退出码 `1`

## 技术选型

- 运行时：`Node.js`
- 语言：`TypeScript`
- CLI：轻量命令解析库或原生参数解析封装
- 测试：`Vitest`
- 构建：`tsup` 或 `tsc`

选择 `TypeScript` 的原因：

- 适合快速构建跨平台 CLI
- 类型约束有利于模块边界和测试
- 后续接入外部 Unreal 工具、原生库或 `Rust` 扩展成本可控

## 架构概览

采用分层加模块化设计，最小化耦合：

- `CLI 层`：参数解析、命令分发、标准输出/错误输出
- `Application 层`：每个命令对应一个 use case，组织流程
- `Module 层`：`PakService`、`LocalizationExportService`、`FontBuildService`
- `Adapter 层`：`PakAdapter`、`LocresAdapter`、`FontAdapter`
- `Core 层`：共享类型、错误模型、路径策略、文件系统抽象

每个模块只暴露少量稳定接口，底层实现通过 adapter/provider 注入，避免业务层依赖具体二进制实现。

职责边界：

- `CLI 层` 只解析参数与映射退出码
- `Application 层` 只负责编排流程
- `Service` 只表达业务能力，不直接感知命令行
- `Adapter` 只负责与具体文件格式或外部工具交互
- `Core` 统一处理路径安全、文件写入策略、错误类型

## 模块设计

### 1. CLI

职责：

- 解析命令与参数
- 校验必填项
- 输出统一错误信息
- 调用对应 application service

约束：

- 不直接操作复杂文件逻辑
- 不直接依赖具体 Unreal 处理细节

## CLI 契约

### `init`

- 参数：`--project <name>`，可选 `--dir <path>`
- 默认行为：在当前目录下创建 `<project>` 目录；若指定 `--dir`，则在 `<dir>/<project>` 创建项目目录
- 成功产物：
  - `README.md`
  - `TASK.md`
  - `SOLUTION.md`
  - `loc_config.json`
  - `workspace/`
  - `workspace/Engine/`
  - `workspace/ShooterGame/`
  - `workspace/exports/`
  - `workspace/fonts/`
- 成功输出：stdout 输出已创建路径
- 失败输出：stderr 输出错误原因
- 退出码：成功 `0`，参数错误 `1`，文件写入失败 `4`
- 成功输出格式：`OK init created <project-root>`
- 失败输出格式：`ERR init <TEXT_ERROR_CODE> <message>`
- 覆盖规则：目标项目根目录若已存在，无论为空还是非空，均直接失败；首版不复用已有目录
- 配置规则：`loc_config.json` 中 `plugin_target` 默认 `cfcore_ui`，`localization_lang` 默认 `zh-Hans`，`workspace` 固定为 `./workspace`
- 路径规则：`workspace` 按项目根目录解析，不按当前 shell 目录解析
- 回滚规则：若初始化过程中任一步失败，必须删除本次新建的项目目录树

示例：

```text
OK init created D:\work\ASA_Chinese_Mod
ERR init FILESYSTEM_ERROR failed to create loc_config.json
```

### `unpack`

- 参数：`--source <pak>` `--dest <path>`
- adapter 启用：仅当应用层显式注入 `PakAdapter` 实现时视为可用；默认状态为不可用
- 成功条件：仅在接入真实 `PakAdapter` 且调用成功时成立
- 失败条件：缺失 adapter、输入文件不存在、扩展名非法、目标路径非法
- 成功输出：stdout 输出解包完成与目标目录
- 失败输出：stderr 输出具体阶段和原因
- 退出码：成功 `0`，参数错误 `1`，未实现 `2`，外部工具失败 `3`，文件写入失败 `4`
- 成功输出格式：`OK unpack unpacked <dest>`
- 失败输出格式：`ERR unpack <TEXT_ERROR_CODE> <message>`
- 落盘规则：失败时不得创建任何看似已完成的解包结果
- 目录规则：`--dest` 若已存在且非空则失败；若不存在，可创建；若为空目录，可使用

示例：

```text
OK unpack unpacked D:\work\workspace
ERR unpack NOT_IMPLEMENTED no pak adapter configured
```

### `export-strings`

- 参数：`--target <locres-like input>` `--out <json>`
- 首版支持：仅支持扩展名为 `.locmeta.json` 的 stub 输入
- stub 输入结构固定为：

```json
{
  "format": "asa-opencode-locmeta@v1",
  "entries": [
    {
      "key": "example.key",
      "value": "Example"
    }
  ]
}
```

- 输入识别规则：
  - 扩展名不是 `.locmeta.json`，返回 `NotImplementedError`
  - JSON 非法或缺少 `format` / `entries`，返回 `ValidationError`
  - `format` 非 `asa-opencode-locmeta@v1`，返回 `ValidationError`
  - `entries` 必须是数组，可为空
  - `entries` 中每个 `key` 必须唯一，重复时报 `ValidationError`
  - 文件编码固定为 `UTF-8`
- 成功产物：标准 JSON，结构固定为：

```json
{
  "source": "ShooterGame.locmeta.json",
  "format": "asa-opencode-strings@v1",
  "entries": [
    {
      "key": "example.key",
      "value": "Example"
    }
  ]
}
```

- 输出规则：
  - `source` 固定为输入文件 basename
  - `entries` 保持输入顺序
  - 输出编码固定为 `UTF-8`

- 退出码：成功 `0`，参数错误 `1`，未实现 `2`，文件写入失败 `4`
- 成功输出格式：`OK export-strings exported <out>`
- 失败输出格式：`ERR export-strings <TEXT_ERROR_CODE> <message>`
- 错误策略：不支持的真实 `.locres` 输入必须明确报 `NotImplementedError`
- 覆盖规则：`--out` 已存在时直接失败

示例：

```text
OK export-strings exported D:\work\workspace\exports\translations_zh.json
ERR export-strings NOT_IMPLEMENTED locres binary parsing is not available
```

### `build-font`

- 参数：`--input <ttf|otf>` `--name <font-name>` `--out <dir>`
- 首版产物：`<name>.ufont.manifest.json`
- 成功输出：stdout 输出 manifest 路径
- 失败输出：stderr 输出错误原因
- 退出码：成功 `0`，参数错误 `1`，文件写入失败 `4`
- 成功输出格式：`OK build-font generated <manifest-path>`
- 失败输出格式：`ERR build-font <TEXT_ERROR_CODE> <message>`
- 硬规则：不得生成 `.ufont` 扩展名文件，避免伪装成真实游戏资源
- 目录规则：`--out` 目录不存在则创建；若目标 manifest 已存在则失败
- 回滚规则：若创建输出目录后 manifest 写入失败，必须删除本次新建目录；若输出目录原本存在，则失败后目录保留但不得留下新文件

示例：

```text
OK build-font generated D:\work\workspace\fonts\NotoSansSC-Bold-zhHans.ufont.manifest.json
ERR build-font VALIDATION_ERROR unsupported font extension
```

### `pack`

- 参数：`--source <workspace>` `--out <pak>`
- adapter 启用：仅当应用层显式注入 `PakAdapter` 实现时视为可用；默认状态为不可用
- 成功条件：仅在接入真实 `PakAdapter` 且调用成功时成立
- 失败条件：缺失 adapter、目录结构非法、输出路径非法
- 成功输出：stdout 输出打包完成与产物路径
- 失败输出：stderr 输出具体原因
- 退出码：成功 `0`，参数错误 `1`，未实现 `2`，外部工具失败 `3`，文件写入失败 `4`
- 成功输出格式：`OK pack packed <out>`
- 失败输出格式：`ERR pack <TEXT_ERROR_CODE> <message>`
- 硬规则：在未实现真实打包时不得生成 `.pak` 文件
- 最低合法工作区：`--source` 下必须存在 `Engine/` 或 `ShooterGame/` 至少一个目录；两者都不存在则视为非法工作区
- 覆盖规则：`--out` 已存在时直接失败
- 大小写规则：`.pak` 扩展名比较不区分大小写

示例：

```text
OK pack packed D:\work\ShooterGame-Windows_zh_Mod.pak
ERR pack NOT_IMPLEMENTED no pak adapter configured
```

## 文件协议

### `loc_config.json`

首版 schema：

```json
{
  "project": "ASA_Chinese_Mod",
  "plugin_target": "cfcore_ui",
  "localization_lang": "zh-Hans",
  "workspace": "./workspace"
}
```

### 工作区结构

`init` 创建的标准结构：

```text
<project>/
  README.md
  TASK.md
  SOLUTION.md
  loc_config.json
  workspace/
    Engine/
    ShooterGame/
    exports/
    fonts/
```

说明：

- `workspace/Engine/` 与 `workspace/ShooterGame/` 初始化时默认创建为空目录
- `workspace/exports/` 用于保存字符串导出文件
- `workspace/fonts/` 用于保存字体 manifest
- `pack` 在 MVP 中仅校验目录存在性，不要求目录非空

### 字体占位产物

`build-font` 输出 manifest 示例：

```json
{
  "format": "asa-opencode-font-manifest@v1",
  "name": "NotoSansSC-Bold-zhHans",
  "source": "NotoSansSC-Bold.ttf",
  "status": "placeholder",
  "target": "ShooterGame/Content/PrimalEarth/UI/Fonts/"
}
```

## Adapter 可用性判定

首版不做自动探测真实 Unreal 工具。adapter 可用性仅由应用层显式注入决定：

- 未注入 adapter：命令返回 `NotImplementedError`，退出码 `2`
- 已注入 adapter 但调用失败：返回 `ExternalToolError`，退出码 `3`
- 测试环境可注入 fake adapter 验证成功路径

CLI 用户可见契约：

- MVP 发布版 CLI 默认不提供真实 adapter 启用入口
- `pack` 与 `unpack` 的成功路径仅在测试或后续集成版本中通过依赖注入启用
- 因此首版面向用户的 CLI 行为中，`pack` 与 `unpack` 的默认结果是稳定失败而非部分成功

Adapter 回滚契约：

- `PakAdapter` 必须将所有中间产物写入临时目录或临时文件
- `PakAdapter` 只有在完整成功后才可原子移动到最终目标位置
- `PakAdapter` 失败时必须清理本次执行创建的临时内容
- `PakAdapter` 不得留下半成品目录、半成品文件或空 `.pak` 文件

这样可以避免基于环境变量、路径探测或隐式 fallback 造成误判。

### 2. PakService

职责：

- 校验 `.pak` 输入输出路径
- 调用 `PakAdapter` 执行 unpack/pack

接口建议：

- `unpack(source, dest)`
- `pack(source, out)`

首版实现：

- 提供默认 adapter 接口
- 若未配置真实工具，则返回明确的 `NotImplementedError`
- 保留 mock/stub adapter，仅用于测试，不用于面向用户的成功命令执行

### 3. LocalizationExportService

职责：

- 管理字符串导出流程编排
- 调用 `LocresAdapter` 将目标输入导出为 JSON

接口建议：

- `exportStrings(target, out)`

首版实现：

- 先提供可测试的文档化 JSON 导出链路
- 若输入不是受支持的 mock/stub 格式，则显式返回未实现错误

### 4. FontBuildService

职责：

- 校验字体输入文件
- 调用 `FontAdapter` 生成 manifest

接口建议：

- `buildFont(input, name, out)`

首版实现：

- 生成占位 `.ufont.manifest.json` 清单文件
- 明确标识为 MVP 产物，供后续真实生成器替换
- 不生成 `.ufont`

## 目录结构

建议目录：

```text
src/
  cli/
    commands/
    index.ts
  app/
    use-cases/
  adapters/
    pak/
    locres/
    font/
  core/
    errors/
    fs/
    paths/
    types/
  modules/
    pak/
    localization/
    font/
  utils/
tests/
README.md
TASK.md
SOLUTION.md
```

说明：

- `src/app/use-cases/` 保持每个命令一个 use case
- `src/core/` 放置不依赖具体模块的通用能力
- `src/adapters/` 收拢具体格式或外部工具交互
- `tests/` 按模块和命令组织

## 数据与文件流

### init

- 创建项目基础结构
- 输出默认配置文件
- 不覆盖已有配置，除非显式允许

### unpack

- 校验 `source` 是否存在且扩展名合法
- 校验 `dest` 是否安全可写
- 调用 `PakAdapter`
- 失败时保留原文件，不进行危险清理
- 缺失真实 adapter 时必须以非零退出，不落盘产物

### export-strings

- 校验目标文件
- 调用 `LocresAdapter`
- 输出标准 JSON 文件

### build-font

- 校验字体文件存在且后缀为 `ttf`/`otf`
- 校验输出目录
- 生成占位字体 manifest 文件

### pack

- 校验源工作区结构
- 校验输出路径
- 调用 `PakAdapter`
- 缺失真实 adapter 时必须以非零退出，不生成 `.pak`

## 错误处理

定义统一错误体系：

- `ValidationError`
- `FileSystemError`
- `NotImplementedError`
- `ExternalToolError`

要求：

- CLI 仅输出用户可理解的错误消息
- 调试信息可以通过 `--verbose` 扩展
- 所有错误必须带上下文，如路径、命令名、失败阶段
- 未实现能力统一映射为非零退出码，并写入 stderr

建议错误码文本：

- `VALIDATION_ERROR`
- `NOT_IMPLEMENTED`
- `EXTERNAL_TOOL_ERROR`
- `FILESYSTEM_ERROR`

`--verbose` 不属于 MVP 契约，首版不实现，避免影响单行输出规则。

## 安全策略

- 所有路径使用规范化与边界校验，防止路径穿越
- 输出写入前检查目标是否已存在
- 外部命令调用时不拼接未经处理的原始字符串
- 不自动执行网络请求
- 不隐式覆盖工作区文件

## 测试策略

严格使用 TDD：先写失败测试，再写最小实现。

测试覆盖：

- CLI 命令解析
- 参数缺失与非法路径
- `--help` / `--version` / 未知命令
- stdout/stderr 与退出码断言
- `init` 的目录与配置生成
- `unpack` / `pack` 的 adapter 调用与错误传播
- `export-strings` 的 JSON 输出
- `build-font` 的输入校验与占位产物输出
- 路径穿越防护
- 已存在文件覆盖保护
- 未实现能力显式失败
- adapter contract tests
- 基于临时目录的端到端工作区闭环测试
- 失败无副作用测试

每个命令至少包含：

- 1 条成功测试
- 1 条失败测试

关键断言必须包含：

- 退出码正确
- 产物是否生成符合预期
- 错误信息包含命令上下文
- 未实现命令不会伪造成功文件
- 失败后目标路径不存在或保持未修改

### 关键用例清单

- `init`：成功创建项目；目标目录已存在且非空时失败
- `export-strings`：stub 输入成功导出；真实 `.locres` 输入返回 `NotImplementedError`；非法 JSON 返回 `ValidationError`
- `build-font`：`ttf` 输入成功生成 manifest；目标文件已存在时失败
- `unpack`：未注入 adapter 时返回 `NotImplementedError`；注入 fake adapter 时成功
- `pack`：注入 fake adapter 时成功并生成目标产物；非法 workspace 失败；未注入 adapter 时返回 `NotImplementedError`
- 全局：未知命令失败；缺少参数失败；失败时 stderr 正确且 stdout 为空

### 命令成功输出测试

- `init` 成功时断言 stdout 为 `OK init created <project-root>`
- `export-strings` 成功时断言 stdout 为 `OK export-strings exported <out>`
- `build-font` 成功时断言 stdout 为 `OK build-font generated <manifest-path>`
- `unpack` 在 fake adapter 成功路径下断言 stdout 为 `OK unpack unpacked <dest>`
- `pack` 在 fake adapter 成功路径下断言 stdout 为 `OK pack packed <out>`

### E2E 闭环定义

端到端测试使用临时目录执行：

1. `init --project ASA_Chinese_Mod`
2. 写入一个合法 `.locmeta.json` stub 样本
3. `export-strings` 输出到 `workspace/exports/`
4. `build-font` 输出到 `workspace/fonts/`
5. `unpack` 在未注入 adapter 时失败
6. `pack` 在未注入 adapter 时失败

E2E 必须断言：

- `init` 成功时 stdout 符合 `OK init created <project-root>` 单行格式
- `init` 后目录结构存在
- `export-strings` 成功时 stdout 符合 `OK export-strings exported <out>` 单行格式
- 导出 JSON 结构符合协议
- `build-font` 成功时 stdout 符合 `OK build-font generated <manifest-path>` 单行格式
- 字体 manifest 存在且 `status=placeholder`
- `unpack` 返回退出码 `2`
- `pack` 返回退出码 `2`
- 未生成 `.pak` 文件
- `unpack` 与 `pack` 失败时 `stdout` 为空
- `unpack` 与 `pack` 失败时 `stderr` 符合 `ERR <command> <TEXT_ERROR_CODE> <message>` 单行格式
- 失败后目标路径不存在或不包含本次执行产生的残留文件

### 失败回滚专项测试

- `init`：模拟创建部分文件后写入失败，断言项目根目录被整体删除
- `export-strings`：模拟写入失败，断言 `--out` 目标文件不存在
- `build-font`：在新建输出目录后模拟 manifest 写入失败，断言本次新建目录被删除
- `pack` / `unpack`：模拟 adapter 失败，断言目标文件、目标目录和临时文件均不存在

## 文档策略

按用户要求，仅保留主要文档：

- `README.md`
- `TASK.md`
- `SOLUTION.md`

文档使用简体中文，技术术语保持英文。

## 里程碑

### 阶段 1：MVP CLI

- 初始化 TypeScript CLI 项目
- 实现 5 个命令入口
- 接入 service 与 adapter 边界
- 建立测试框架并完成核心测试

### 阶段 2：真实能力替换

- 接入真实 `.pak` 工具链
- 接入真实 `.locres` parser/compiler
- 接入真实字体打包能力

## 非目标

- 不在首版直接支持所有语言包变体
- 不在首版实现 GUI
- 不在首版处理 CurseForge UI 的完整自动复制策略，仅保留配置与路径支持能力
