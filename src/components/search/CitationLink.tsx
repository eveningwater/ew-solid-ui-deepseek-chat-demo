import { Popover } from 'ew-solid-ui'
import type { Source } from '../../services/chat/view'
import { SourceCard } from './SourceCard'
import styles from './HoverCard.module.css'

/**
 * 正文里 [citation:N] 的数字角标：悬停预览来源，点击新标签打开。
 * 角标使用带 link 角色的 span，可嵌入链接文字。样式由 .ds-markdown-cite 提供。
 */
export const CitationLink = (props: { source: Source }) => {
  const open = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    window.open(props.source.url, '_blank', 'noopener,noreferrer')
  }
  return (
    <Popover
      content={
        <div class={styles.card}>
          <SourceCard source={props.source} />
        </div>
      }
      trigger="hover"
      placement="bottom"
      showArrow={false}
      class={styles.popover}
    >
      <span class="ds-markdown-cite" role="link" onClick={open}>
        {props.source.index}
      </span>
    </Popover>
  )
}