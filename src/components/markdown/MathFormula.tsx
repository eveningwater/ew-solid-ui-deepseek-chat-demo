import { createMemo, createSignal, type Accessor } from 'solid-js'
import { ensureKatex, type Katex } from '../../services/markdown/katex'

/** renderToString 外层包裹的标签，组件自己渲染外层，这里切掉 */
const KATEX_WRAPPER = {
  inline: ['<span class="katex">', '</span>'],
  display: ['<span class="katex-display"><span class="katex">', '</span></span>'],
} as const

type MathHtmlResult = {
  html: string
  renderMode: 'katex' | 'fallback'
}

const noop = () => {}

/** KaTeX 渲染公式；出错时保留上次成功的结果（流式中公式未写完），没有则展示原文 */
const useMathHtml = (input: Accessor<string>, isInline: boolean) => {
  const initial = ensureKatex()
  const [katex, setKatex] = createSignal<Katex | null>(initial instanceof Promise ? null : initial)
  if (initial instanceof Promise) {
    initial.then(setKatex, noop)
  }

  let previous: MathHtmlResult | null = null
  return createMemo((): MathHtmlResult => {
    const value = input()
    const instance = katex()
    if (!instance) {
      return { html: value, renderMode: 'fallback' }
    }
    try {
      const [prefix, suffix] = KATEX_WRAPPER[isInline ? 'inline' : 'display']
      const html = instance
        .renderToString(value, { throwOnError: true, strict: false, displayMode: !isInline })
        .slice(prefix.length, -suffix.length)
      const result = { html, renderMode: 'katex' } as const
      previous = result
      return result
    } catch {
      return previous ?? { html: value, renderMode: 'fallback' }
    }
  })
}

export const MathBlock = (props: { value: string }) => {
  const result = useMathHtml(() => props.value, false)
  return (
    <>
      {result().renderMode === 'fallback' ? (
        <p class="ds-markdown-paragraph">{result().html}</p>
      ) : (
        <span class="katex-display ds-markdown-math">
          <span class="katex" innerHTML={result().html} />
        </span>
      )}
    </>
  )
}

export const InlineMath = (props: { value: string }) => {
  const result = useMathHtml(() => props.value, true)
  return (
    <>
      {result().renderMode === 'fallback' ? (
        <>{result().html}</>
      ) : (
        <span class="katex" innerHTML={result().html} />
      )}
    </>
  )
}