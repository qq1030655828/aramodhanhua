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

### `build-font`

- 校验 `ttf/otf`
- 输出 `.ufont.manifest.json`
- 明确标记 `placeholder`

### `pack/unpack`

- 默认无 adapter 时返回 `NOT_IMPLEMENTED`
- 测试内支持 fake adapter
- 覆盖失败无残留路径

### 路径与写入安全

- 对 CLI 输入路径执行基础安全校验
- 阻止包含 `..` 的路径穿越输入
- 写文件默认采用原子写入
- 已存在目标默认拒绝覆盖

## 验证结果

- `npm test` 通过
- `npm run build` 通过
- 当前测试总数：`45`
