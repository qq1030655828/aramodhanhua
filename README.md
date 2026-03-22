# ASA OpenCode Localization Tool

一个面向 *ARK: Survival Ascended* 本地化流程的轻量 CLI 工具。

当前版本是 `MVP`，重点提供稳定、可测试的命令协议，而不是完整的 Unreal 二进制处理能力。

## 当前支持的命令

- `init`
- `export-strings`
- `import-strings`
- `merge-strings`
- `build-font`
- `pack`
- `unpack`
- `doctor`
- `ui`

## 安装依赖

```bash
npm install
```

## 构建

```bash
npm run build
```

## 测试

```bash
npm test
```

## 命令示例

### 初始化项目

```bash
node dist/cli/index.js init --project ASA_Chinese_Mod --dir ./output
```

### 导出字符串

```bash
node dist/cli/index.js export-strings --target ./ShooterGame.locmeta.json --out ./translations.json
```

也支持真实 `.locres` 读取导出：

```bash
node dist/cli/index.js export-strings --target ./ShooterGame.locres --out ./translations.json
```

### 导入字符串并写回 `.locres`

```bash
node dist/cli/index.js import-strings --input ./translations.json --target ./ShooterGame.locres --locres-version 3
```

### 增量合并字符串

```bash
node dist/cli/index.js merge-strings --base ./old-translations.json --latest ./new-template.json --out ./merged.json
```

合并规则：

- 最新模板里已存在的 key：优先保留旧翻译值（`status=kept`）
- 最新模板里新增的 key：采用最新模板值（`status=added`）
- 旧翻译里已删除的 key：保留并标记为 `status=removed`

输出中还包含 `merge` 元信息：

- `strategy`
- `stats.kept`
- `stats.added`
- `stats.removed`

### 生成字体 manifest

```bash
node dist/cli/index.js build-font --input ./NotoSansSC-Bold.ttf --name NotoSansSC-Bold-zhHans --out ./fonts
```

如果你本地有 Unreal Editor / DevKit 命令行工具，可通过环境变量启用真实字体导入链路：

```bash
set OPENCODE_LOC_FONT_TOOL=unreal-editor
set OPENCODE_LOC_UNREAL_EDITOR_PATH=C:\Path\To\UnrealEditor-Cmd.exe
set OPENCODE_LOC_UNREAL_PROJECT=C:\Path\To\ASA.uproject
```

此模式下，`build-font` 会生成临时 Python 导入脚本并调用 Unreal Editor 进行字体导入编排。

### pack / unpack

当前默认未接入真实 `PakAdapter`，会返回：

- `ERR pack NOT_IMPLEMENTED no pak adapter configured`
- `ERR unpack NOT_IMPLEMENTED no pak adapter configured`

如果你本地有 `UnrealPak.exe`，可通过环境变量启用真实 adapter：

```bash
set OPENCODE_LOC_PAK_TOOL=unrealpak
set OPENCODE_LOC_UNREALPAK_PATH=C:\Path\To\UnrealPak.exe
```

也支持 `repak`：

```bash
set OPENCODE_LOC_PAK_TOOL=repak
set OPENCODE_LOC_REPAK_PATH=C:\Path\To\repak.exe
```

然后使用：

```bash
node dist/cli/index.js unpack --source ./ShooterGame-Windows_2.pak --dest ./workspace
node dist/cli/index.js pack --source ./workspace --out ./ShooterGame-Windows_zh_Mod.pak
```

### 诊断环境

```bash
node dist/cli/index.js doctor
```

会输出 JSON，包含 `UnrealPak`、`repak`、`UnrealEditor-Cmd` 的发现状态和路径。

### 启动内置 UI

```bash
node dist/cli/index.js ui --port 4173
```

浏览器打开：

```text
http://127.0.0.1:4173
```

UI 功能：

- Doctor
- Export Strings
- Import Strings
- Merge Strings
- Pack / Unpack

## 工具自动发现顺序

对 `Pak` 与字体外部工具，CLI 会按以下顺序自动发现：

1. 显式环境变量路径（如 `OPENCODE_LOC_UNREALPAK_PATH`）
2. `PATH` 中的常见可执行名（如 `UnrealPak.exe`、`repak.exe`、`UnrealEditor-Cmd.exe`）

如果自动发现失败：

- `pack` / `unpack` 返回 `NOT_IMPLEMENTED`
- `build-font` 回退到 placeholder manifest

## CLI 输出规则

- 成功：`OK <command> <message>`
- 失败：`ERR <command> <TEXT_ERROR_CODE> <message>`
- 成功时 `stderr` 为空
- 失败时 `stdout` 为空

## 退出码

- `0`: 成功
- `1`: `ValidationError`
- `2`: `NotImplementedError`
- `3`: `ExternalToolError`
- `4`: `FileSystemError`

## 当前限制

- 已支持真实 `.locres` 读取导出与最小写回
- 已支持基于外部 `UnrealPak.exe` 的真实 `.pak` 接缝，但依赖本地工具链
- 已支持基于 Unreal Editor 外部工具链接缝的真实字体导入编排；未配置工具链时仍回退为 placeholder manifest
- 当前路径安全策略会拒绝包含 `..` 的 CLI 输入路径

## 初始化配置默认值

`init` 生成的 `loc_config.json` 默认包含：

```json
{
  "plugin_target": "cfcore_ui",
  "plugin_paths": ["ShooterGame/Plugins/cfcore_ui/"],
  "localization_lang": "zh-Hans",
  "workspace": "./workspace"
}
```

## 当前真实 `.locres` 支持范围

- 支持 `Legacy`、`Compact`、`Optimized`、`CityHash`（版本 `0` 到 `3`）读取导出
- 支持 `Legacy`、`Compact`、`Optimized`、`CityHash`（版本 `0` 到 `3`）写回
- 当前导出字段为：`namespace`、`key`、`value`
- 遇到未知版本、非法字符串索引、损坏布局时会明确失败

## 导入 JSON 协议

```json
{
  "format": "asa-opencode-strings@v1",
  "entries": [
    {
      "namespace": "UI",
      "key": "menu.play",
      "value": "开始"
    }
  ]
}
```

## JSON 协议

### 输入 stub

文件扩展名必须为 `.locmeta.json`：

```json
{
  "format": "asa-opencode-locmeta@v1",
  "entries": [
    {
      "key": "menu.play",
      "value": "Play"
    }
  ]
}
```

### 导出结果

```json
{
  "source": "ShooterGame.locmeta.json",
  "format": "asa-opencode-strings@v1",
  "entries": [
    {
      "namespace": "UI",
      "key": "menu.play",
      "value": "Play"
    }
  ]
}
```
