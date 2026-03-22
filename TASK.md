# TASK

## 已完成

- 初始化 TypeScript CLI 项目
- 建立统一 CLI 输出与错误契约
- 实现 `init` 命令
- 实现 `export-strings` 命令
- 为 `export-strings` 接入真实 `.locres` 只读导出
- 为 `import-strings` 接入真实 `.locres` 写回
- 新增 `merge-strings` 增量合并命令
- 实现 `build-font` 命令
- 为 `build-font` 接入 Unreal Editor 外部字体导入接缝
- 为 `pack` / `unpack` 接入真实 `UnrealPak` 外部工具接缝
- 为 `pack` / `unpack` 补充 `repak` 外部工具接缝
- 为 Pak/Font 补充外部工具自动发现能力
- 新增 `doctor` 诊断命令
- 建立 fake `PakAdapter` 测试路径
- 完成单元测试与 E2E 测试
- 修正构建输出目录与 `bin` 入口一致性

## 后续可继续

- 完善 CLI 发布与安装说明
- 如需要，可补 `DEPLOYMENT.md` 用于发布流程
