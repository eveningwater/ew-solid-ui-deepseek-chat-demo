import { createEffect, createMemo, Show } from 'solid-js'
import { Markdown as EwMarkdown, type MarkdownComponents } from 'ew-solid-ui'
import type { Source } from '../../services/chat/view'
import { preprocessMarkdown } from '../../services/markdown/preprocess'
import { CitationLink } from '../search/CitationLink'
import { useScrollToBottom } from '../messages/scrollContext'
import { CodeBlock } from './CodeBlock'
import { ImageAsLink, Link } from './Link'
import { InlineMath, MathBlock } from './MathFormula'
import { useThrottleMarkdownRender } from './useThrottleMarkdownRender'
import './markdown.css'
import './highlight.css'

/** 引用角标：正文里的 [citation:N] 预处理成 [N]，由 Markdown 的 citation 钩子渲染 */
const CitationMarker = (props: { index: number; sources?: Source[] }) => {
  const source = createMemo(() => props.sources?.find((item) => item.index === props.index))
  return <Show when={source()}>{(value) => <CitationLink source={value()} />}</Show>
}

/**
 * 渲染链路：节流 → 引用/<br> 预处理 → ew-solid-ui Markdown（marked 词法）→ components 覆盖。
 * 公式由组件库解析（mathInline / mathBlock），代码块、表格、列表等其余节点也全部交给组件库。
 */
export const Markdown = (props: {
  content: string
  loading: boolean
  cacheKey: string
  className?: string
  disableLink: boolean
  sources?: Source[]
}) => {
  const scrollToBottom = useScrollToBottom()
  const throttled = useThrottleMarkdownRender(
    () => props.content,
    () => props.loading
  )
  const content = createMemo(() => preprocessMarkdown(throttled()))

  const components: MarkdownComponents = {
    paragraph: (node) => <p class="ds-markdown-paragraph">{node.children}</p>,
    list: (node) =>
      node.ordered ? (
        <ol start={node.start}>{node.children}</ol>
      ) : (
        <ul>{node.children}</ul>
      ),
    listItem: (node) => (
      <li class={node.task ? 'ds-markdown-task-list-item' : undefined}>
        <Show when={node.task}>
          <span class="ds-markdown-task-checkbox">{node.checked ? '☑  ' : '□  '}</span>
        </Show>
        {node.children}
      </li>
    ),
    code: (node) => (
      <CodeBlock
        code={node.code}
        infostring={node.lang || 'text'}
        loading={props.loading ?? false}
      />
    ),
    inlineCode: (node) => <code>{node.code}</code>,
    mathInline: (node) => <InlineMath value={node.value} />,
    mathBlock: (node) => <MathBlock value={node.value} />,
    citation: (node) => <CitationMarker index={node.index} sources={props.sources} />,
    link: (node) => {
      if (props.disableLink) {
        return <>{node.children}</>
      }
      return (
        <Link href={node.href} title={node.title}>
          {node.children}
        </Link>
      )
    },
    image: (node) => <ImageAsLink src={node.src} alt={node.alt} title={node.title} />,
    del: (node) => <del>{node.children}</del>,
  }

  // 内容更新后请求滚动到底部
  createEffect(() => {
    content()
    scrollToBottom()
  })

  return (
    <Show when={content()}>
      <EwMarkdown
        content={content()}
        breaks
        class={['ds-markdown', props.className].filter(Boolean).join(' ')}
        components={components}
      />
    </Show>
  )
}