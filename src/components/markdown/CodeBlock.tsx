import { createEffect, createMemo, createSignal, onCleanup, Show } from 'solid-js'
import Prism from 'prismjs'
import { Button, Icon } from 'ew-solid-ui'
import { useCopy } from 'ew-solid-ui/headless'
import { useTranslate } from '../../i18n/index'
import {
  getHighlightLang,
  isHighlightLoaded,
  loadHighlight,
} from '../../services/markdown/highlight'
import { showToast } from '../../utils/toast'
import { MermaidDiagram } from './MermaidDiagram'
import styles from './CodeBlock.module.css'

/** 代码块标题栏：左侧语言名，右侧复制 */
const CodeInfoRow = (props: {
  code: string
  infostring: string
  showDiagram: boolean
  onToggleDiagram?: () => void
}) => {
  const t = useTranslate()
  const { copied, copy } = useCopy()
  return (
    <div class={styles.container}>
      {props.onToggleDiagram ? (
        <div class="md-code-block-switch" aria-label={t('mermaidSwitchLabel')}>
          <Button
            variant="plain"
            class={styles.button}
            aria-pressed={props.showDiagram}
            onClick={() => !props.showDiagram && props.onToggleDiagram?.()}
          >
            {t('mermaidDiagram')}
          </Button>
          <Button
            variant="plain"
            class={styles.button}
            aria-pressed={!props.showDiagram}
            onClick={() => props.showDiagram && props.onToggleDiagram?.()}
          >
            {t('mermaidCode')}
          </Button>
        </div>
      ) : (
        <span class={styles.name}>{props.infostring}</span>
      )}
      <Button
        variant="plain"
        class={styles.button}
        onClick={async () => {
          if (!(await copy(props.code))) {
            showToast({ key: 'copyFailed' })
          }
        }}
      >
        <Icon name={copied() ? 'check' : 'copy'} size="sm" strokeWidth={1.8} />
        <span>{t(copied() ? 'copied' : 'copy')}</span>
      </Button>
    </div>
  )
}

/** 代码块：语言包按需加载，不支持或尚未加载的语言按纯文本显示 */
export const CodeBlock = (props: { code: string; infostring: string; loading?: boolean }) => {
  const isMermaid = () => props.infostring.toLowerCase() === 'mermaid'
  const [showDiagram, setShowDiagram] = createSignal(true)
  const [version, setVersion] = createSignal(0)
  const lang = createMemo(() => getHighlightLang(props.infostring))
  const loaded = createMemo(() => {
    const name = lang()
    return name !== null && isHighlightLoaded(name)
  })

  createEffect(() => {
    version()
    const name = lang()
    if (name === null || loaded()) {
      return
    }
    let unmounted = false
    loadHighlight(name).then(() => {
      if (!unmounted) {
        setVersion((value) => value + 1)
      }
    })
    onCleanup(() => {
      unmounted = true
    })
  })

  const renderedHtml = createMemo(() => {
    version()
    const name = lang() !== null && loaded() ? lang()! : 'plaintext'
    return Prism.highlight(props.code, Prism.languages[name], name)
  })

  return (
    <div class="md-code-block">
      <div class="md-code-block-banner">
        <CodeInfoRow
          code={props.code}
          infostring={props.infostring}
          showDiagram={showDiagram()}
          onToggleDiagram={isMermaid() ? () => setShowDiagram((show) => !show) : undefined}
        />
      </div>
      <Show
        when={isMermaid() && showDiagram()}
        fallback={<pre innerHTML={renderedHtml()} />}
      >
        <MermaidDiagram code={props.code} loading={props.loading ?? false} />
      </Show>
    </div>
  )
}