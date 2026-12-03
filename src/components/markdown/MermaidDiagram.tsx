import { createEffect, createSignal, onCleanup } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { useTheme } from '../../app/theme'
import { renderMermaid } from '../../services/markdown/mermaid'

/** 流式绘制最新内容、保留上次有效图；回答结束后才显示渲染错误。 */
export const MermaidDiagram = (props: { code: string; loading: boolean }) => {
  const t = useTranslate()
  const dark = () => useTheme() === 'dark'
  const [result, setResult] = createSignal<{ svg: string; failedCode: string | null }>({
    svg: '',
    failedCode: null,
  })

  createEffect(() => {
    const code = props.code
    const loading = props.loading
    // 订阅深色主题
    dark()
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let previousCode: string | undefined
    let displayedCode: string | undefined

    const draw = async (input: string) => {
      if (input === displayedCode || cancelled) {
        return
      }
      const svg = await renderMermaid(input, dark(), () => cancelled)
      if (svg && !cancelled) {
        displayedCode = input
        setResult({ svg, failedCode: null })
      }
    }

    const renderLatest = async () => {
      const input = props.code
      if (input !== previousCode) {
        previousCode = input
        try {
          await draw(input)
        } catch {
          if (!cancelled) {
            if (loading) {
              // 流式片段的末行可能包含未完成的节点，仅绘制前面的完整行。
              const text = input.trimEnd()
              const lineEnd = Math.max(text.lastIndexOf('\n'), text.lastIndexOf('\r'))
              const prefix = text.slice(0, Math.max(0, lineEnd))
              // 已显示的内容覆盖当前前缀时保持图形。
              if (prefix && !displayedCode?.startsWith(prefix)) {
                try {
                  await draw(prefix)
                } catch {
                  // 前缀也可能尚未构成完整语法，保留已有图。
                }
              }
            } else {
              setResult({ svg: '', failedCode: input })
            }
          }
        }
      }
      // 当前帧结束后绘制最新片段，连续输入合并为一次绘制。
      if (!cancelled && props.loading) {
        timer = setTimeout(renderLatest, 100)
      }
    }

    // 结束流式后立即绘制一次完整内容。
    if (!loading) {
      previousCode = undefined
    }
    void renderLatest()
    onCleanup(() => {
      cancelled = true
      clearTimeout(timer)
    })
  })

  return (
    <>
      {!props.code.trim() || !result().svg ? (
        <div class="md-mermaid-status" role="status">
          {!props.loading && !props.code.trim()
            ? t('mermaidEmpty')
            : !props.loading && result().failedCode === props.code
              ? t('mermaidRenderFail')
              : t('mermaidLoading')}
        </div>
      ) : (
        <div class="md-mermaid-diagram" innerHTML={result().svg} />
      )}
    </>
  )
}