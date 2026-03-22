# ASA OpenCode Localization Tool MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个可测试的 TypeScript CLI MVP，提供 `init`、`unpack`、`export-strings`、`build-font`、`pack` 五个命令，并严格实现规格中定义的 CLI 契约、stub 协议、退出码与失败无副作用规则。

**Architecture:** 使用最小分层：`src/cli/` 负责 argv 解析与标准输出；`src/app/use-cases/` 编排命令；`src/modules/` 表达命令相关业务逻辑；`src/adapters/` 封装 stub 与 fake adapter；`src/core/` 负责错误模型、输出格式、原子写入与路径策略。首版 CLI 默认不启用真实 `PakAdapter`，只在测试中注入 fake adapter 验证成功路径。

`src/cli/parse-argv.ts` 是唯一的参数解析入口：所有命令的缺参校验、命令名识别、选项提取都必须先经过它，再交由 `src/cli/run-cli.ts` 分发。`tests/helpers/temp-dir.ts` 是所有命令测试与 E2E 创建临时目录的唯一 helper，不允许各测试文件自行拼接临时目录与清理逻辑。

**Tech Stack:** `Node.js`, `TypeScript`, `Vitest`, `tsup`

---

## 文件结构

### 项目配置

- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `tsup.config.ts`
- Create: `.gitignore`

### CLI 与应用层

- Create: `src/cli/index.ts`
- Create: `src/cli/run-cli.ts`
- Create: `src/cli/parse-argv.ts`
- Create: `src/app/use-cases/init-project.ts`
- Create: `src/app/use-cases/export-strings.ts`
- Create: `src/app/use-cases/build-font.ts`
- Create: `src/app/use-cases/pack-workspace.ts`
- Create: `src/app/use-cases/unpack-pak.ts`

### Core

- Create: `src/core/errors.ts`
- Create: `src/core/exit-codes.ts`
- Create: `src/core/output.ts`
- Create: `src/core/path-policy.ts`
- Create: `src/core/file-write.ts`

### Modules / Adapters

- Create: `src/modules/project/init-service.ts`
- Create: `src/modules/localization/export-service.ts`
- Create: `src/modules/font/build-service.ts`
- Create: `src/modules/pak/pak-service.ts`
- Create: `src/adapters/locres/stub-locmeta-adapter.ts`
- Create: `src/adapters/font/manifest-font-adapter.ts`
- Create: `src/adapters/pak/pak-adapter.ts`

### Tests

- Create: `tests/helpers/run-cli.ts`
- Create: `tests/helpers/temp-dir.ts`
- Create: `tests/helpers/injected-cli.ts`
- Create: `tests/cli/help.test.ts`
- Create: `tests/cli/version.test.ts`
- Create: `tests/cli/error-contract.test.ts`
- Create: `tests/core/path-policy.test.ts`
- Create: `tests/core/file-write.test.ts`
- Create: `tests/commands/init.test.ts`
- Create: `tests/commands/export-strings.test.ts`
- Create: `tests/commands/build-font.test.ts`
- Create: `tests/commands/pack.test.ts`
- Create: `tests/commands/unpack.test.ts`
- Create: `tests/e2e/mvp-workflow.test.ts`

## 任务拆分

### Task 1: 建立可运行测试基线

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `tsup.config.ts`
- Create: `.gitignore`
- Create: `src/cli/index.ts`
- Create: `src/cli/parse-argv.ts`
- Create: `src/cli/run-cli.ts`
- Create: `tests/helpers/run-cli.ts`
- Create: `tests/helpers/temp-dir.ts`
- Create: `tests/cli/version.test.ts`

- [ ] **Step 1: 写失败测试，定义最小 CLI 行为**

```ts
import { describe, expect, test } from 'vitest'
import { runCli } from '../helpers/run-cli'

describe('version', () => {
  test('prints single-line version', async () => {
    const result = await runCli(['--version'])
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toMatch(/^\d+\.\d+\.\d+$/)
    expect(result.stderr).toBe('')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/cli/version.test.ts`
Expected: FAIL，原因是测试环境与 CLI 入口尚未建立

- [ ] **Step 3: 写最小实现**

```ts
// package.json
{
  "name": "opencode-loc",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "test": "vitest run"
  },
  "devDependencies": {
    "tsup": "^8.0.0",
    "tsx": "^4.20.0",
    "vitest": "^3.2.0"
  }
}

// .gitignore
dist/
node_modules/
coverage/

// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "outDir": "dist"
  },
  "include": ["src", "tests"]
}

// vitest.config.ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node'
  }
})

// tsup.config.ts
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/cli/index.ts'],
  format: ['esm'],
  clean: true,
  outDir: 'dist'
})

// tests/helpers/temp-dir.ts
import { rm, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

export async function makeTempDir(name: string) {
  return await mkdtemp(join(tmpdir(), `opencode-loc-${name}-`))
}

export async function cleanupTempDir(dir: string) {
  await rm(dir, { recursive: true, force: true })
}

// tests/helpers/run-cli.ts
import { spawn } from 'node:child_process'

function collectExitCodeStdoutStderr(child: ReturnType<typeof spawn>) {
  return new Promise<{ exitCode: number; stdout: string; stderr: string }>((resolve) => {
    let stdout = ''
    let stderr = ''

    child.stdout?.on('data', (chunk) => {
      stdout += String(chunk)
    })

    child.stderr?.on('data', (chunk) => {
      stderr += String(chunk)
    })

    child.on('close', (exitCode) => {
      resolve({ exitCode: exitCode ?? 1, stdout: stdout.trim(), stderr: stderr.trim() })
    })
  })
}

export async function runCli(args: string[]) {
  const child = spawn(process.execPath, ['dist/cli/index.js', ...args], { stdio: 'pipe' })
  return collectExitCodeStdoutStderr(child)
}

// src/cli/parse-argv.ts
export function parseArgv(argv: string[]) {
  return { argv }
}

// src/cli/run-cli.ts
export async function runCli(input: { argv: string[] }) {
  if (input.argv[0] === '--version') {
    return { exitCode: 0, stdout: '0.1.0', stderr: '' }
  }

  return { exitCode: 1, stdout: '', stderr: 'ERR root VALIDATION_ERROR unsupported command' }
}

// src/cli/index.ts
#!/usr/bin/env node
import { parseArgv } from './parse-argv'
import { runCli } from './run-cli'

const parsed = parseArgv(process.argv.slice(2))
const result = await runCli(parsed)
if (result.stdout) process.stdout.write(`${result.stdout}\n`)
if (result.stderr) process.stderr.write(`${result.stderr}\n`)
process.exit(result.exitCode)
```

在这一任务中，先用 `tsup` 生成 `dist/cli/index.js`，再由 `tests/helpers/run-cli.ts` 运行编译产物，确保后续所有测试都基于同一执行方式。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/cli/version.test.ts`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add package.json tsconfig.json vitest.config.ts tsup.config.ts .gitignore src/cli/index.ts src/cli/parse-argv.ts src/cli/run-cli.ts tests/helpers/run-cli.ts tests/helpers/temp-dir.ts tests/cli/version.test.ts
git commit -m "feat: bootstrap cli test baseline"
```

### Task 2: 实现全局错误与输出契约

**Files:**
- Create: `src/core/errors.ts`
- Create: `src/core/exit-codes.ts`
- Create: `src/core/output.ts`
- Create: `src/cli/run-cli.ts`
- Update: `src/cli/index.ts`
- Create: `tests/cli/error-contract.test.ts`
- Create: `tests/cli/help.test.ts`

- [ ] **Step 1: 写失败测试，固定全局 CLI 契约**

```ts
test('prints multi-line help for --help', async () => {
  const result = await runCli(['--help'])
  expect(result.exitCode).toBe(0)
  expect(result.stdout).toContain('Usage:')
  expect(result.stderr).toBe('')
})

test('maps validation errors to exit code 1', async () => {
  const result = await runCli(['unknown'])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR unknown VALIDATION_ERROR unknown command: unknown')
})

test('maps not implemented errors to exit code 2', () => {
  expect(toExitCode(new NotImplementedError('x'))).toBe(2)
})

test('maps external tool errors to exit code 3', () => {
  expect(toExitCode(new ExternalToolError('x'))).toBe(3)
})

test('maps filesystem errors to exit code 4', () => {
  expect(toExitCode(new FileSystemError('x'))).toBe(4)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/cli/help.test.ts tests/cli/error-contract.test.ts`
Expected: FAIL，原因是错误模型和统一输出尚未实现

- [ ] **Step 3: 写最小实现**

```ts
export class ValidationError extends Error { code = 'VALIDATION_ERROR' as const }
export class NotImplementedError extends Error { code = 'NOT_IMPLEMENTED' as const }
export class ExternalToolError extends Error { code = 'EXTERNAL_TOOL_ERROR' as const }
export class FileSystemError extends Error { code = 'FILESYSTEM_ERROR' as const }
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/cli/help.test.ts tests/cli/error-contract.test.ts`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/core/errors.ts src/core/exit-codes.ts src/core/output.ts src/cli/run-cli.ts src/cli/index.ts tests/cli/help.test.ts tests/cli/error-contract.test.ts
git commit -m "feat: add cli error contracts"
```

### Task 3: 实现路径策略与原子写入

**Files:**
- Create: `src/core/path-policy.ts`
- Create: `src/core/file-write.ts`
- Create: `tests/core/path-policy.test.ts`
- Create: `tests/core/file-write.test.ts`

- [ ] **Step 1: 写失败测试，覆盖路径与无副作用规则**

```ts
test('rejects path traversal', () => {
  expect(() => ensureSafePath('C:/tmp/base', '../evil.txt')).toThrow(/VALIDATION_ERROR/)
})

test('does not overwrite existing file', async () => {
  writeFileSync(target, 'old')
  await expect(writeFileAtomic(target, 'new')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
  expect(readFileSync(target, 'utf8')).toBe('old')
})

test('removes temp file on failed write', async () => {
  await expect(writeFileAtomic(target, 'x', failingWriter)).rejects.toBeDefined()
  expect(existsSync(`${target}.tmp`)).toBe(false)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/core/path-policy.test.ts tests/core/file-write.test.ts`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
const resolved = resolve(base, candidate)
if (!resolved.startsWith(resolve(base))) throw new ValidationError('path escapes base directory')
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/core/path-policy.test.ts tests/core/file-write.test.ts`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/core/path-policy.ts src/core/file-write.ts tests/core/path-policy.test.ts tests/core/file-write.test.ts
git commit -m "feat: add safe path and atomic write helpers"
```

### Task 4: 实现 `init` 成功路径

**Files:**
- Create: `src/app/use-cases/init-project.ts`
- Create: `src/modules/project/init-service.ts`
- Update: `src/cli/run-cli.ts`
- Create: `tests/commands/init.test.ts`

- [ ] **Step 1: 写失败测试，固定 `init` 成功契约**

```ts
const { makeTempDir, cleanupTempDir } = await import('../helpers/temp-dir')

const baseDir = await makeTempDir('init-command')
const projectRoot = join(baseDir, 'ASA_Chinese_Mod')
afterEach(async () => {
  await cleanupTempDir(baseDir)
})

test('creates a new project root under dir/project', async () => {
  const result = await runCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])
  expect(result.exitCode).toBe(0)
  expect(result.stdout).toBe(`OK init created ${projectRoot}`)
  expect(result.stderr).toBe('')
  expect(existsSync(join(projectRoot, 'README.md'))).toBe(true)
  expect(existsSync(join(projectRoot, 'TASK.md'))).toBe(true)
  expect(existsSync(join(projectRoot, 'SOLUTION.md'))).toBe(true)
  expect(existsSync(join(projectRoot, 'workspace', 'Engine'))).toBe(true)
  expect(existsSync(join(projectRoot, 'workspace', 'ShooterGame'))).toBe(true)
  expect(existsSync(join(projectRoot, 'workspace', 'exports'))).toBe(true)
  expect(existsSync(join(projectRoot, 'workspace', 'fonts'))).toBe(true)
})

test('writes default loc_config.json values', async () => {
  const config = readJsonSync(join(projectRoot, 'loc_config.json'))
  expect(config.plugin_target).toBe('cfcore_ui')
  expect(config.localization_lang).toBe('zh-Hans')
  expect(config.workspace).toBe('./workspace')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/init.test.ts -t "creates a new project root under dir/project|writes default loc_config.json values"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
const projectRoot = join(dir ?? cwd(), project)
await writeFileAtomic(join(projectRoot, 'README.md'), '# README\n')
await writeFileAtomic(join(projectRoot, 'TASK.md'), '# TASK\n')
await writeFileAtomic(join(projectRoot, 'SOLUTION.md'), '# SOLUTION\n')
await mkdir(join(projectRoot, 'workspace', 'Engine'), { recursive: true })
await mkdir(join(projectRoot, 'workspace', 'ShooterGame'), { recursive: true })
await mkdir(join(projectRoot, 'workspace', 'exports'), { recursive: true })
await mkdir(join(projectRoot, 'workspace', 'fonts'), { recursive: true })
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/init.test.ts -t "creates a new project root under dir/project|writes default loc_config.json values"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/app/use-cases/init-project.ts src/modules/project/init-service.ts src/cli/run-cli.ts tests/commands/init.test.ts
git commit -m "feat: add init command success path"
```

### Task 5: 实现 `init` 失败与回滚路径

**Files:**
- Modify: `src/modules/project/init-service.ts`
- Modify: `tests/commands/init.test.ts`
- Create: `tests/helpers/injected-cli.ts`

- [ ] **Step 1: 写失败测试，覆盖已存在目录失败与整体回滚**

```ts
test('fails when project root already exists', async () => {
  mkdirSync(projectRoot, { recursive: true })
  const result = await runCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe(`ERR init VALIDATION_ERROR target already exists: ${projectRoot}`)
})

test('rolls back entire project tree on filesystem failure', async () => {
  const result = await runInitWithInjectedFailure(baseDir)
  expect(result.exitCode).toBe(4)
  expect(existsSync(projectRoot)).toBe(false)
})

test('fails when required parameter is missing', async () => {
  const result = await runCli(['init', '--dir', baseDir])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR init VALIDATION_ERROR missing required option: --project')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/init.test.ts -t "fails when project root already exists|rolls back entire project tree on filesystem failure"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
try {
  // create files
} catch (error) {
  await rm(projectRoot, { recursive: true, force: true })
  throw new FileSystemError('failed to initialize project')
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/init.test.ts -t "fails when project root already exists|rolls back entire project tree on filesystem failure"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/modules/project/init-service.ts tests/commands/init.test.ts tests/helpers/injected-cli.ts
git commit -m "feat: add init rollback rules"
```

### Task 6: 实现 `export-strings` 成功路径

**Files:**
- Create: `src/adapters/locres/stub-locmeta-adapter.ts`
- Create: `src/modules/localization/export-service.ts`
- Create: `src/app/use-cases/export-strings.ts`
- Update: `src/cli/run-cli.ts`
- Create: `tests/commands/export-strings.test.ts`

- [ ] **Step 1: 写失败测试，固定 stub 输入输出协议**

```ts
const { makeTempDir, cleanupTempDir } = await import('../helpers/temp-dir')

const baseDir = await makeTempDir('export-strings')
const target = join(baseDir, 'ShooterGame.locmeta.json')
const out = join(baseDir, 'translations.json')
afterEach(async () => {
  await cleanupTempDir(baseDir)
})

test('exports locmeta json to strings json', async () => {
  const result = await runCli(['export-strings', '--target', target, '--out', out])
  expect(result.exitCode).toBe(0)
  expect(result.stdout).toBe(`OK export-strings exported ${out}`)
  expect(result.stderr).toBe('')
  const body = readJsonSync(out)
  expect(body.source).toBe('ShooterGame.locmeta.json')
  expect(body.format).toBe('asa-opencode-strings@v1')
  expect(body.entries.map((entry: { key: string }) => entry.key)).toEqual(['a', 'b'])
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/export-strings.test.ts -t "exports locmeta json to strings json"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
return {
  source: basename(target),
  format: 'asa-opencode-strings@v1',
  entries: parsed.entries,
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/export-strings.test.ts -t "exports locmeta json to strings json"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/adapters/locres/stub-locmeta-adapter.ts src/modules/localization/export-service.ts src/app/use-cases/export-strings.ts src/cli/run-cli.ts tests/commands/export-strings.test.ts
git commit -m "feat: add export-strings success path"
```

### Task 7: 实现 `export-strings` 校验与写入失败路径

**Files:**
- Modify: `src/adapters/locres/stub-locmeta-adapter.ts`
- Modify: `src/modules/localization/export-service.ts`
- Modify: `tests/commands/export-strings.test.ts`
- Modify: `tests/helpers/injected-cli.ts`

- [ ] **Step 1: 写失败测试，覆盖未实现、非法 JSON、重复 key、写入失败无残留**

```ts
test('fails on binary locres input', async () => {
  const result = await runCli(['export-strings', '--target', binaryLocres, '--out', out])
  expect(result.exitCode).toBe(2)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings NOT_IMPLEMENTED locres binary parsing is not available')
})

test('fails on invalid locmeta json', async () => {
  writeFileSync(invalidJsonTarget, '{not-json')
  const result = await runCli(['export-strings', '--target', invalidJsonTarget, '--out', out])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR invalid locmeta json')
})

test('fails when locmeta file misses required fields', async () => {
  writeFileSync(missingFieldsTarget, JSON.stringify({ format: 'asa-opencode-locmeta@v1' }))
  const result = await runCli(['export-strings', '--target', missingFieldsTarget, '--out', out])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR locmeta must include format and entries')
})

test('fails when locmeta file misses format', async () => {
  writeFileSync(missingFormatTarget, JSON.stringify({ entries: [{ key: 'a', value: 'A' }] }))
  const result = await runCli(['export-strings', '--target', missingFormatTarget, '--out', out])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR locmeta must include format and entries')
})

test('fails when locmeta file misses entries', async () => {
  writeFileSync(missingEntriesTarget, JSON.stringify({ format: 'asa-opencode-locmeta@v1' }))
  const result = await runCli(['export-strings', '--target', missingEntriesTarget, '--out', out])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR locmeta must include format and entries')
})

test('fails when locmeta format value is unsupported', async () => {
  writeFileSync(unsupportedFormatTarget, JSON.stringify({
    format: 'unsupported@v1',
    entries: [{ key: 'a', value: 'A' }]
  }))
  const result = await runCli(['export-strings', '--target', unsupportedFormatTarget, '--out', out])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR unsupported locmeta format: unsupported@v1')
})

test('fails on duplicate keys', async () => {
  writeFileSync(duplicateKeyTarget, JSON.stringify({
    format: 'asa-opencode-locmeta@v1',
    entries: [
      { key: 'dup', value: 'A' },
      { key: 'dup', value: 'B' }
    ]
  }))
  const result = await runCli(['export-strings', '--target', duplicateKeyTarget, '--out', out])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR duplicate localization key: dup')
})

test('does not leave output file on write failure', async () => {
  const result = await runExportWithInjectedFailure(target, out)
  expect(result.exitCode).toBe(4)
  expect(existsSync(out)).toBe(false)
})

test('fails when output file already exists and keeps original content', async () => {
  writeFileSync(out, 'original')
  const result = await runCli(['export-strings', '--target', target, '--out', out])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(readFileSync(out, 'utf8')).toBe('original')
})

test('fails when required parameter is missing', async () => {
  const result = await runCli(['export-strings', '--target', target])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR missing required option: --out')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/export-strings.test.ts -t "fails on binary locres input|fails on invalid locmeta json|fails when locmeta file misses required fields|fails when locmeta file misses format|fails when locmeta file misses entries|fails when locmeta format value is unsupported|fails on duplicate keys|does not leave output file on write failure|fails when output file already exists and keeps original content|fails when required parameter is missing"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
if (!target.endsWith('.locmeta.json')) throw new NotImplementedError('locres binary parsing is not available')

const parsed = JSON.parse(readFileSync(target, 'utf8'))

if (!parsed.format || !parsed.entries) {
  throw new ValidationError('locmeta must include format and entries')
}

if (parsed.format !== 'asa-opencode-locmeta@v1') {
  throw new ValidationError(`unsupported locmeta format: ${parsed.format}`)
}

const seen = new Set<string>()
for (const entry of parsed.entries) {
  if (seen.has(entry.key)) {
    throw new ValidationError(`duplicate localization key: ${entry.key}`)
  }
  seen.add(entry.key)
}

await writeFileAtomic(out, JSON.stringify({
  source: basename(target),
  format: 'asa-opencode-strings@v1',
  entries: parsed.entries,
}))
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/export-strings.test.ts -t "fails on binary locres input|fails on invalid locmeta json|fails when locmeta file misses required fields|fails when locmeta file misses format|fails when locmeta file misses entries|fails when locmeta format value is unsupported|fails on duplicate keys|does not leave output file on write failure|fails when output file already exists and keeps original content|fails when required parameter is missing"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/adapters/locres/stub-locmeta-adapter.ts src/modules/localization/export-service.ts tests/commands/export-strings.test.ts tests/helpers/injected-cli.ts
git commit -m "feat: add export-strings validation rules"
```

### Task 8: 实现 `build-font` 成功路径

**Files:**
- Create: `src/adapters/font/manifest-font-adapter.ts`
- Create: `src/modules/font/build-service.ts`
- Create: `src/app/use-cases/build-font.ts`
- Update: `src/cli/run-cli.ts`
- Create: `tests/commands/build-font.test.ts`

- [ ] **Step 1: 写失败测试，固定 manifest 协议**

```ts
const { makeTempDir, cleanupTempDir } = await import('../helpers/temp-dir')

const baseDir = await makeTempDir('build-font')
const input = join(baseDir, 'NotoSansSC-Bold.ttf')
const outDir = join(baseDir, 'fonts')
const manifestPath = join(outDir, 'NotoSansSC-Bold-zhHans.ufont.manifest.json')
afterEach(async () => {
  await cleanupTempDir(baseDir)
})

test('creates placeholder manifest for ttf input', async () => {
  const result = await runCli(['build-font', '--input', input, '--name', 'NotoSansSC-Bold-zhHans', '--out', outDir])
  expect(result.exitCode).toBe(0)
  expect(result.stdout).toBe(`OK build-font generated ${manifestPath}`)
  expect(result.stderr).toBe('')
  const body = readJsonSync(manifestPath)
  expect(body.format).toBe('asa-opencode-font-manifest@v1')
  expect(body.status).toBe('placeholder')
  expect(body.source).toBe('NotoSansSC-Bold.ttf')
  expect(body.target).toBe('ShooterGame/Content/PrimalEarth/UI/Fonts/')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/build-font.test.ts -t "creates placeholder manifest for ttf input"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
const fileName = `${name}.ufont.manifest.json`
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/build-font.test.ts -t "creates placeholder manifest for ttf input"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/adapters/font/manifest-font-adapter.ts src/modules/font/build-service.ts src/app/use-cases/build-font.ts src/cli/run-cli.ts tests/commands/build-font.test.ts
git commit -m "feat: add build-font success path"
```

### Task 9: 实现 `build-font` 校验与回滚路径

**Files:**
- Modify: `src/modules/font/build-service.ts`
- Modify: `tests/commands/build-font.test.ts`
- Modify: `tests/helpers/injected-cli.ts`

- [ ] **Step 1: 写失败测试，覆盖非法扩展名、已有目标、目录回滚**

```ts
test('fails on unsupported font extension', async () => {
  const result = await runCli(['build-font', '--input', badInput, '--name', 'font', '--out', outDir])
  expect(result.exitCode).toBe(1)
  expect(result.stderr).toBe('ERR build-font VALIDATION_ERROR unsupported font extension')
})

test('removes newly created directory when manifest write fails', async () => {
  const result = await runBuildFontWithInjectedFailure(input, outDir)
  expect(result.exitCode).toBe(4)
  expect(existsSync(outDir)).toBe(false)
})

test('keeps existing directory but leaves no new file on write failure', async () => {
  mkdirSync(outDir, { recursive: true })
  const result = await runBuildFontWithInjectedFailure(input, outDir)
  expect(result.exitCode).toBe(4)
  expect(existsSync(outDir)).toBe(true)
  expect(existsSync(join(outDir, 'NotoSansSC-Bold-zhHans.ufont.manifest.json'))).toBe(false)
})

test('fails when target manifest already exists and keeps original file', async () => {
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'NotoSansSC-Bold-zhHans.ufont.manifest.json'), 'original')
  const result = await runCli(['build-font', '--input', input, '--name', 'NotoSansSC-Bold-zhHans', '--out', outDir])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(readFileSync(join(outDir, 'NotoSansSC-Bold-zhHans.ufont.manifest.json'), 'utf8')).toBe('original')
})

test('fails when required parameter is missing', async () => {
  const result = await runCli(['build-font', '--input', input, '--name', 'font'])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR build-font VALIDATION_ERROR missing required option: --out')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/build-font.test.ts -t "fails on unsupported font extension|removes newly created directory when manifest write fails|keeps existing directory but leaves no new file on write failure|fails when target manifest already exists and keeps original file|fails when required parameter is missing"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
if (!/\.(ttf|otf)$/i.test(input)) throw new ValidationError('unsupported font extension')
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/build-font.test.ts -t "fails on unsupported font extension|removes newly created directory when manifest write fails|keeps existing directory but leaves no new file on write failure|fails when target manifest already exists and keeps original file|fails when required parameter is missing"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/modules/font/build-service.ts tests/commands/build-font.test.ts tests/helpers/injected-cli.ts
git commit -m "feat: add build-font rollback rules"
```

### Task 10: 实现 `unpack` 默认失败与成功 fake adapter 路径

**Files:**
- Create: `src/adapters/pak/pak-adapter.ts`
- Create: `src/modules/pak/pak-service.ts`
- Create: `src/app/use-cases/unpack-pak.ts`
- Update: `src/cli/run-cli.ts`
- Create: `tests/commands/unpack.test.ts`
- Modify: `tests/helpers/injected-cli.ts`

- [ ] **Step 1: 写失败测试，覆盖默认未实现、输入校验、fake adapter 成功输出**

```ts
const { makeTempDir, cleanupTempDir } = await import('../helpers/temp-dir')

const baseDir = await makeTempDir('unpack-command')
const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
const dest = join(baseDir, 'workspace')
afterEach(async () => {
  await cleanupTempDir(baseDir)
})

test('fails without pak adapter', async () => {
  const result = await runCli(['unpack', '--source', sourcePak, '--dest', dest])
  expect(result.exitCode).toBe(2)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR unpack NOT_IMPLEMENTED no pak adapter configured')
})

test('succeeds with fake pak adapter', async () => {
  const result = await runCliWithPakAdapter(['unpack', '--source', sourcePak, '--dest', dest])
  expect(result.exitCode).toBe(0)
  expect(result.stdout).toBe(`OK unpack unpacked ${dest}`)
  expect(result.stderr).toBe('')
})

test('fails when required parameter is missing', async () => {
  const result = await runCli(['unpack', '--source', sourcePak])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR unpack VALIDATION_ERROR missing required option: --dest')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/unpack.test.ts -t "fails without pak adapter|succeeds with fake pak adapter"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
if (!adapter) throw new NotImplementedError('no pak adapter configured')
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/unpack.test.ts -t "fails without pak adapter|succeeds with fake pak adapter"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/adapters/pak/pak-adapter.ts src/modules/pak/pak-service.ts src/app/use-cases/unpack-pak.ts src/cli/run-cli.ts tests/commands/unpack.test.ts tests/helpers/injected-cli.ts
git commit -m "feat: add unpack command contracts"
```

### Task 11: 实现 `unpack` 校验与失败无残留

**Files:**
- Modify: `src/modules/pak/pak-service.ts`
- Modify: `tests/commands/unpack.test.ts`

- [ ] **Step 1: 写失败测试，覆盖扩展名、文件不存在、目标目录规则、adapter 失败清理**

```ts
const { makeTempDir, cleanupTempDir } = await import('../helpers/temp-dir')

const baseDir = await makeTempDir('unpack-validation')
const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
const missingPak = join(baseDir, 'Missing.pak')
const badSourceTxt = join(baseDir, 'invalid.txt')
const dest = join(baseDir, 'workspace')
afterEach(async () => {
  await cleanupTempDir(baseDir)
})

test('fails on invalid source extension before checking file existence', async () => {
  writeFileSync(badSourceTxt, 'x')
  const result = await runCli(['unpack', '--source', badSourceTxt, '--dest', dest])
  expect(result.exitCode).toBe(1)
  expect(result.stderr).toBe('ERR unpack VALIDATION_ERROR source must be a .pak file')
})

test('fails when source pak does not exist', async () => {
  const result = await runCli(['unpack', '--source', missingPak, '--dest', dest])
  expect(result.exitCode).toBe(1)
  expect(result.stderr).toBe(`ERR unpack VALIDATION_ERROR source file does not exist: ${missingPak}`)
})

test('fails when dest directory is non-empty', async () => {
  writeFileSync(sourcePak, 'pak')
  mkdirSync(dest, { recursive: true })
  writeFileSync(join(dest, 'occupied.txt'), 'busy')
  const result = await runCli(['unpack', '--source', sourcePak, '--dest', dest])
  expect(result.exitCode).toBe(1)
  expect(result.stderr).toBe(`ERR unpack VALIDATION_ERROR dest directory must be empty: ${dest}`)
})

test('allows existing empty dest directory', async () => {
  writeFileSync(sourcePak, 'pak')
  mkdirSync(dest, { recursive: true })
  const result = await runCliWithPakAdapter(['unpack', '--source', sourcePak, '--dest', dest])
  expect(result.exitCode).toBe(0)
  expect(result.stdout).toBe(`OK unpack unpacked ${dest}`)
  expect(result.stderr).toBe('')
})

test('cleans temp content when adapter fails', async () => {
  writeFileSync(sourcePak, 'pak')
  const result = await runCliWithFailingPakAdapter(['unpack', '--source', sourcePak, '--dest', dest])
  expect(result.exitCode).toBe(3)
  expect(existsSync(dest)).toBe(false)
  expect(existsSync(`${dest}.tmp`)).toBe(false)
  expect(result.stderr).toBe('ERR unpack EXTERNAL_TOOL_ERROR pak unpack failed')
})

test('keeps existing empty dest directory empty when adapter fails', async () => {
  writeFileSync(sourcePak, 'pak')
  mkdirSync(dest, { recursive: true })
  const result = await runCliWithFailingPakAdapter(['unpack', '--source', sourcePak, '--dest', dest])
  expect(result.exitCode).toBe(3)
  expect(existsSync(dest)).toBe(true)
  expect(readdirSync(dest)).toEqual([])
  expect(result.stderr).toBe('ERR unpack EXTERNAL_TOOL_ERROR pak unpack failed')
})

test('rejects unsafe dest path', async () => {
  writeFileSync(sourcePak, 'pak')
  const result = await runCli(['unpack', '--source', sourcePak, '--dest', '../escape'])
  expect(result.exitCode).toBe(1)
  expect(result.stderr).toBe('ERR unpack VALIDATION_ERROR path escapes base directory')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/unpack.test.ts -t "fails on invalid source extension before checking file existence|fails when source pak does not exist|fails when dest directory is non-empty|allows existing empty dest directory|cleans temp content when adapter fails|keeps existing empty dest directory empty when adapter fails|rejects unsafe dest path"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
// 顺序必须固定：
// 1. parse-argv 先处理缺参
// 2. path-policy 校验目标路径是否合法
// 3. 校验 source 扩展名是否为 .pak
// 4. 校验 source 文件是否存在
// 5. 校验 dest 目录是否允许使用
// 6. 最后才调用 adapter，并通过 tempDest -> dest 的目录级 rename 落位
if (!/\.pak$/i.test(source)) throw new ValidationError('source must be a .pak file')

if (!existsSync(source)) {
  throw new ValidationError(`source file does not exist: ${source}`)
}

const destExists = existsSync(dest)
const destWasEmpty = destExists && readdirSync(dest).length === 0
const tempDest = `${dest}.tmp`

if (destExists && !destWasEmpty) {
  throw new ValidationError(`dest directory must be empty: ${dest}`)
}

try {
  await adapter.unpack(source, tempDest)
  if (destExists) {
    await rm(dest, { recursive: true, force: true })
  }
  await rename(tempDest, dest)
} catch (error) {
  await rm(tempDest, { recursive: true, force: true })
  if (!destExists) {
    await rm(dest, { recursive: true, force: true })
  } else if (destWasEmpty && existsSync(dest)) {
    await rm(dest, { recursive: true, force: true })
    await mkdir(dest, { recursive: true })
  }
  throw new ExternalToolError('pak unpack failed')
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/unpack.test.ts -t "fails on invalid source extension before checking file existence|fails when source pak does not exist|fails when dest directory is non-empty|allows existing empty dest directory|cleans temp content when adapter fails|keeps existing empty dest directory empty when adapter fails|rejects unsafe dest path"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/modules/pak/pak-service.ts tests/commands/unpack.test.ts
git commit -m "feat: add unpack validation rules"
```

### Task 12: 实现 `pack` 默认失败与成功 fake adapter 路径

**Files:**
- Create: `src/app/use-cases/pack-workspace.ts`
- Modify: `src/modules/pak/pak-service.ts`
- Update: `src/cli/run-cli.ts`
- Create: `tests/commands/pack.test.ts`
- Modify: `tests/helpers/injected-cli.ts`

- [ ] **Step 1: 写失败测试，覆盖默认未实现与 fake adapter 成功**

```ts
const { makeTempDir, cleanupTempDir } = await import('../helpers/temp-dir')

const baseDir = await makeTempDir('pack-command')
const workspace = join(baseDir, 'workspace')
const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')
afterEach(async () => {
  await cleanupTempDir(baseDir)
})

test('fails without pak adapter', async () => {
  const result = await runCli(['pack', '--source', workspace, '--out', outPak])
  expect(result.exitCode).toBe(2)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR pack NOT_IMPLEMENTED no pak adapter configured')
})

test('packs workspace with fake adapter', async () => {
  const result = await runCliWithPakAdapter(['pack', '--source', workspace, '--out', outPak])
  expect(result.exitCode).toBe(0)
  expect(result.stdout).toBe(`OK pack packed ${outPak}`)
  expect(result.stderr).toBe('')
  expect(existsSync(outPak)).toBe(true)
})

test('fails when required parameter is missing', async () => {
  const result = await runCli(['pack', '--source', workspace])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(result.stderr).toBe('ERR pack VALIDATION_ERROR missing required option: --out')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/pack.test.ts -t "fails without pak adapter|packs workspace with fake adapter"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
if (!adapter) throw new NotImplementedError('no pak adapter configured')
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/pack.test.ts -t "fails without pak adapter|packs workspace with fake adapter"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/app/use-cases/pack-workspace.ts src/modules/pak/pak-service.ts src/cli/run-cli.ts tests/commands/pack.test.ts tests/helpers/injected-cli.ts
git commit -m "feat: add pack command contracts"
```

### Task 13: 实现 `pack` 校验与失败无残留

**Files:**
- Modify: `src/modules/pak/pak-service.ts`
- Modify: `tests/commands/pack.test.ts`

- [ ] **Step 1: 写失败测试，覆盖 workspace 规则、扩展名大小写、adapter 失败清理**

```ts
test('fails on invalid workspace without Engine and ShooterGame', async () => {
  const result = await runCli(['pack', '--source', emptyWorkspace, '--out', outPak])
  expect(result.exitCode).toBe(1)
})

test('accepts upper-case pak extension', async () => {
  const result = await runCliWithPakAdapter(['pack', '--source', workspace, '--out', outPakUpper])
  expect(result.exitCode).toBe(0)
})

test('cleans target file when adapter fails', async () => {
  const result = await runCliWithFailingPakAdapter(['pack', '--source', workspace, '--out', outPak])
  expect(result.exitCode).toBe(3)
  expect(existsSync(outPak)).toBe(false)
})

test('fails when output pak already exists and keeps original file', async () => {
  writeFileSync(outPak, 'original')
  const result = await runCli(['pack', '--source', workspace, '--out', outPak])
  expect(result.exitCode).toBe(1)
  expect(result.stdout).toBe('')
  expect(readFileSync(outPak, 'utf8')).toBe('original')
})

test('rejects unsafe output path', async () => {
  const result = await runCli(['pack', '--source', workspace, '--out', '../escape.pak'])
  expect(result.exitCode).toBe(1)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/commands/pack.test.ts -t "fails on invalid workspace without Engine and ShooterGame|accepts upper-case pak extension|cleans target file when adapter fails|fails when output pak already exists and keeps original file|rejects unsafe output path"`
Expected: FAIL

- [ ] **Step 3: 写最小实现**

```ts
if (!existsSync(join(source, 'Engine')) && !existsSync(join(source, 'ShooterGame'))) {
  throw new ValidationError('workspace must include Engine or ShooterGame')
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test -- --run tests/commands/pack.test.ts -t "fails on invalid workspace without Engine and ShooterGame|accepts upper-case pak extension|cleans target file when adapter fails|fails when output pak already exists and keeps original file|rejects unsafe output path"`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add src/modules/pak/pak-service.ts tests/commands/pack.test.ts
git commit -m "feat: add pack validation rules"
```

### Task 14: 端到端闭环测试

**Files:**
- Create: `tests/e2e/mvp-workflow.test.ts`
- Modify: `src/cli/run-cli.ts`
- Modify: `src/modules/project/init-service.ts`
- Modify: `src/modules/localization/export-service.ts`
- Modify: `src/modules/font/build-service.ts`
- Modify: `src/modules/pak/pak-service.ts`

- [ ] **Step 1: 写失败测试，覆盖用户可见 MVP 流程**

```ts
const { makeTempDir, cleanupTempDir } = await import('../helpers/temp-dir')

const baseDir = await makeTempDir('mvp-e2e')
const projectRoot = join(baseDir, 'ASA_Chinese_Mod')
const outJson = join(projectRoot, 'workspace', 'exports', 'translations.json')
const manifestPath = join(projectRoot, 'workspace', 'fonts', 'NotoSansSC-Bold-zhHans.ufont.manifest.json')
const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')
afterEach(async () => {
  await cleanupTempDir(baseDir)
})

test('runs mvp workflow with default cli behavior', async () => {
  const initResult = await runCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])
  const exportResult = await runCli(['export-strings', '--target', join(baseDir, 'ShooterGame.locmeta.json'), '--out', outJson])
  const fontResult = await runCli(['build-font', '--input', join(baseDir, 'NotoSansSC-Bold.ttf'), '--name', 'NotoSansSC-Bold-zhHans', '--out', join(projectRoot, 'workspace', 'fonts')])
  const unpackResult = await runCli(['unpack', '--source', join(baseDir, 'ShooterGame-Windows_2.pak'), '--dest', join(projectRoot, 'workspace')])
  const packResult = await runCli(['pack', '--source', join(projectRoot, 'workspace'), '--out', outPak])

  expect(initResult.exitCode).toBe(0)
  expect(initResult.stdout).toBe(`OK init created ${projectRoot}`)
  expect(exportResult.exitCode).toBe(0)
  expect(exportResult.stdout).toBe(`OK export-strings exported ${outJson}`)
  expect(fontResult.exitCode).toBe(0)
  expect(fontResult.stdout).toBe(`OK build-font generated ${manifestPath}`)
  expect(unpackResult.exitCode).toBe(2)
  expect(unpackResult.stdout).toBe('')
  expect(unpackResult.stderr).toBe('ERR unpack NOT_IMPLEMENTED no pak adapter configured')
  expect(packResult.exitCode).toBe(2)
  expect(packResult.stdout).toBe('')
  expect(packResult.stderr).toBe('ERR pack NOT_IMPLEMENTED no pak adapter configured')
  expect(existsSync(outPak)).toBe(false)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- --run tests/e2e/mvp-workflow.test.ts`
Expected: FAIL

- [ ] **Step 3: 写最小实现修正**

```ts
// 仅允许修改以下类型的问题：
// 1. run-cli.ts 中的 stdout/stderr/exitCode 映射
// 2. init-service.ts 中的项目产物或回滚细节
// 3. export-service.ts 中的输出结构或写入无残留行为
// 4. build-service.ts 中的 manifest 内容或目录回滚行为
// 5. pak-service.ts 中的 NOT_IMPLEMENTED / EXTERNAL_TOOL_ERROR / 无残留行为
```

- [ ] **Step 4: 运行全部测试确认通过**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add tests/e2e/mvp-workflow.test.ts src/cli/run-cli.ts src/modules/project/init-service.ts src/modules/localization/export-service.ts src/modules/font/build-service.ts src/modules/pak/pak-service.ts
git commit -m "test: cover mvp workflow"
```

## 执行说明

- 严格按任务顺序执行
- 每个步骤只处理一个失败测试集
- 不要提前实现未被当前测试要求的能力
- 不要在仓库根创建功能无关的 `README.md`、`TASK.md`、`SOLUTION.md`
- `init` 生成的文档属于被创建项目的产物，应在命令测试或 E2E 中断言
- 命令缺参测试统一通过 `src/cli/parse-argv.ts` 驱动，不允许在 `run-cli.ts` 中重复手写缺参判断
- 所有命令测试和 E2E 必须通过 `tests/helpers/temp-dir.ts` 获取临时目录并在测试结束时清理

## 测试辅助约定

- `tests/helpers/run-cli.ts`：通过子进程执行编译后的 CLI `dist/cli/index.js`，返回 `{ exitCode, stdout, stderr }`
- `tests/helpers/injected-cli.ts`：提供 `runCliWithPakAdapter`、`runCliWithFailingPakAdapter`、`runInitWithInjectedFailure`、`runExportWithInjectedFailure`、`runBuildFontWithInjectedFailure`，用于在测试内以依赖注入方式执行 `src/cli/run-cli.ts`
- `tests/helpers/temp-dir.ts`：提供 `makeTempDir` 与 `cleanupTempDir`，所有 `tests/commands/*.test.ts` 与 `tests/e2e/*.test.ts` 必须只通过它创建和清理临时目录
- 若某个 helper 需要新的注入点，必须优先修改 `src/cli/run-cli.ts` 或对应 service 文件，不允许在测试里直接篡改业务状态
