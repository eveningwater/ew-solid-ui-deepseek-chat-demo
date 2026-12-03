import { createEffect, createMemo, createSignal, type Accessor } from 'solid-js'
import type { AssistantMessage } from '../../services/chat/types'
import { buildReplyView, type Source } from '../../services/chat/view'

const sameSource = (a: Source, b: Source) =>
  a.url === b.url &&
  a.title === b.title &&
  a.siteName === b.siteName &&
  a.publishedAt === b.publishedAt &&
  a.snippet === b.snippet &&
  a.siteIcon === b.siteIcon &&
  a.index === b.index

/**
 * 将助手消息转换为界面渲染所需的回复视图数据：步骤时间线、正文、引用来源和搜索结果。
 * 来源内容未变时复用 sources 数组，避免流式文本更新绕过 Markdown 的解析节流。
 */
export const useReplyView = (message: Accessor<AssistantMessage>, streaming: Accessor<boolean>) => {
  const view = createMemo(() => buildReplyView(message(), streaming()))
  const [sources, setSources] = createSignal<Source[]>(view().sources)

  createEffect(() => {
    const next = view().sources
    const current = sources()
    // 仅来源编号、顺序或元数据变化时更新状态，普通文本增量沿用已有数组。
    if (
      current !== next &&
      (current.length !== next.length || !current.every((source, index) => sameSource(source, next[index])))
    ) {
      setSources(next)
    }
  })

  return createMemo(() => ({ ...view(), sources: sources() }))
}