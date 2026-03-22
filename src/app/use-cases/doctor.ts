import { discoverRePakPath, discoverUnrealEditorPath, discoverUnrealPakPath } from '../../core/tool-discovery.js'

type ToolState = {
  name: string
  found: boolean
  path?: string
}

export async function runDoctor(): Promise<{ tools: ToolState[] }> {
  const unrealPak = await discoverUnrealPakPath()
  const repak = await discoverRePakPath()
  const unrealEditor = await discoverUnrealEditorPath()

  const tools: ToolState[] = [
    {
      name: 'UnrealPak',
      found: Boolean(unrealPak),
      path: unrealPak
    },
    {
      name: 'repak',
      found: Boolean(repak),
      path: repak
    },
    {
      name: 'UnrealEditor-Cmd',
      found: Boolean(unrealEditor),
      path: unrealEditor
    }
  ]

  const suggestions = [
    unrealPak || repak
      ? undefined
      : '未发现 Pak 工具。请安装 repak 或配置 UnrealPak，然后设置 OPENCODE_LOC_PAK_TOOL。',
    unrealEditor
      ? undefined
      : '未发现 UnrealEditor-Cmd。若要真实字体导入，请配置 OPENCODE_LOC_UNREAL_EDITOR_PATH 与 OPENCODE_LOC_UNREAL_PROJECT。'
  ].filter((line): line is string => Boolean(line))

  return {
    tools,
    suggestions
  } as {
    tools: ToolState[]
    suggestions: string[]
  }
}
