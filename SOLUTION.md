# SOLUTION

## 方案概述

项目采用最小分层结构：

- `src/cli/`：参数接收与结果输出
- `src/core/`：错误、退出码、原子写入
- `src/app/use-cases/`：命令编排
- `src/modules/`：领域逻辑
- `src/adapters/`：外部能力接口
- `tests/`：命令级与 E2E 验证

## 关键实现点

### CLI 契约

- 成功输出：`OK <command> <message>`
- 失败输出：`ERR <command> <TEXT_ERROR_CODE> <message>`
- 成功时 `stderr` 为空
- 失败时 `stdout` 为空

### `init`

- 创建项目目录
- 写入 `README.md`、`TASK.md`、`SOLUTION.md`
- 写入默认 `loc_config.json`
- 创建 `workspace/Engine`、`workspace/ShooterGame`、`workspace/exports`、`workspace/fonts`

### `export-strings`

- 仅接受 `.locmeta.json`
- 校验 `format`
- 校验 `entries`
- 校验重复 key
- 导出标准 JSON

### 真实 `.locres` 读取

- 新增 `src/modules/localization/locres-reader.ts`
- 支持版本 `0` 到 `3` 的最小只读导出
- 对 `Legacy` 走内联字符串读取
- 对 `Compact` / `Optimized` / `CityHash` 走共享字符串表读取
- 导出结果统一为 `namespace`、`key`、`value`
- 对未知版本、非法索引、损坏布局明确报错

### 真实 `.locres` 写回

- 新增 `src/modules/localization/import-service.ts`
- 新增 `import-strings` 命令
- 支持将 `asa-opencode-strings@v1` JSON 写回为 `.locres`
- 默认写回 `Legacy`，可通过 `--locres-version` 指定 `0` 到 `3`
- 当前写回内容聚焦 `namespace`、`key`、`value`

### `merge-strings` 增量合并

- 新增 `src/modules/localization/merge-service.ts`
- 新增 `merge-strings` 命令
- 合并策略：`kept` / `added` / `removed`
- 输出仍保持 `asa-opencode-strings@v1`

### `build-font`

- 校验 `ttf/otf`
- 输出 `.ufont.manifest.json`
- 明确标记 `placeholder`

### 真实字体导入接缝

- 新增 `src/modules/font/external-font-adapter.ts`
- 支持通过环境变量启用 `UnrealEditor-Cmd.exe`
- 由 Node CLI 生成临时 Python 脚本并调用 Unreal Editor
- 未配置 Unreal 工具链时保留 placeholder manifest 路径
- 外部工具失败时统一映射到 `ExternalToolError`

### `pack/unpack`

- 默认无 adapter 时返回 `NOT_IMPLEMENTED`
- 测试内支持 fake adapter
- 覆盖失败无残留路径

### 真实 `PakAdapter`

- 新增 `src/modules/pak/external-pak-adapter.ts`
- 支持通过环境变量启用 `UnrealPak.exe`
- `unpack` 走 `UnrealPak <pak> -Extract <dir>`
- `pack` 走 response file 方式生成 `.pak`
- 缺失工具或执行失败时统一映射到 `ExternalToolError`
- 支持 `repak` 外部工具接缝（`pack/unpack`）

### 工具自动发现与诊断

- 新增 `src/core/tool-discovery.ts`
- 外部工具发现顺序：环境变量 -> PATH
- 新增 `doctor` 命令输出工具发现状态
- 新增对应测试：`tests/core/tool-discovery.test.ts`、`tests/commands/doctor.test.ts`

### 路径与写入安全

- 对 CLI 输入路径执行基础安全校验
- 对路径执行标准化（`normalize`）并统一分隔符处理
- 阻止包含 `..` 的路径穿越输入
- 写文件默认采用原子写入
- 已存在目标默认拒绝覆盖

## 验证结果

- `npm test` 通过
- `npm run build` 通过
- 当前测试总数：`79`
