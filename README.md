# ASA OpenCode Localization Tool

一个面向 *ARK: Survival Ascended* 本地化流程的轻量 CLI 工具。

当前版本是 `MVP`，重点提供稳定、可测试的命令协议，而不是完整的 Unreal 二进制处理能力。

## 当前支持的命令

- `init`
- `export-strings`
- `build-font`
- `pack`
- `unpack`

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

### 生成字体 manifest

```bash
node dist/cli/index.js build-font --input ./NotoSansSC-Bold.ttf --name NotoSansSC-Bold-zhHans --out ./fonts
```

### pack / unpack

当前默认未接入真实 `PakAdapter`，会返回：

- `ERR pack NOT_IMPLEMENTED no pak adapter configured`
- `ERR unpack NOT_IMPLEMENTED no pak adapter configured`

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

- 不支持真实 `.locres` binary 解析
- 不支持真实 `.pak` 打包与解包
- 不生成真实 `.ufont`，只生成 manifest
- 当前路径安全策略会拒绝包含 `..` 的 CLI 输入路径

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
      "key": "menu.play",
      "value": "Play"
    }
  ]
}
```
