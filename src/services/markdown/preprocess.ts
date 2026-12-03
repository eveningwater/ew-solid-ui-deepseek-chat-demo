/**
 * demo 特有语法的薄预处理。公式（$...$ / $$...$$ / \(...\) / \[...\]）已由
 * ew-solid-ui Markdown 自己解析，这里只处理它不认识的两处：
 * - [citation:N] → [N]，交给 Markdown 的 citation 渲染钩子
 * - <br> → 换行（配合 Markdown 的 breaks）
 *
 * 改写时跳过代码块和行内代码，避免误伤示例代码。
 */

const FENCE = /^ {0,3}(`{3,}|~{3,})/
const BR = /^<br\s*\/?>/i
const CITATION = /^\[citation:(\d+)\]/

/** 处理一行里的引用与 <br>，行内代码整段跳过 */
const transformInline = (line: string): string => {
  let output = ''
  let index = 0

  while (index < line.length) {
    const char = line[index]

    if (char === '`') {
      const run = /^`+/.exec(line.slice(index))?.[0] ?? '`'
      const end = line.indexOf(run, index + run.length)
      if (end >= 0) {
        output += line.slice(index, end + run.length)
        index = end + run.length
      } else {
        output += run
        index += run.length
      }
      continue
    }

    const br = BR.exec(line.slice(index))
    if (br) {
      output += '\n'
      index += br[0].length
      continue
    }

    const citation = CITATION.exec(line.slice(index))
    if (citation) {
      output += `[${citation[1]}]`
      index += citation[0].length
      continue
    }

    output += char
    index += 1
  }

  return output
}

export const preprocessMarkdown = (input: string): string => {
  const output: string[] = []
  let fence: string | null = null

  for (const line of input.split('\n')) {
    if (fence) {
      output.push(line)
      if (line.trimStart().startsWith(fence)) {
        fence = null
      }
      continue
    }

    const fenceMatch = FENCE.exec(line)
    if (fenceMatch) {
      fence = fenceMatch[1]
      output.push(line)
      continue
    }

    output.push(transformInline(line))
  }

  return output.join('\n')
}