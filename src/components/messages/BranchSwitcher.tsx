import { Button, Icon } from 'ew-solid-ui'
import { Show } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import type { MessageVersions } from '../../services/chat/branches'
import styles from './BranchSwitcher.module.css'

export type { MessageVersions } from '../../services/chat/branches'
export type SelectMessageVersion = (messageId: string, anchorTop: number) => void

export const BranchSwitcher = (props: {
  versions: MessageVersions
  disabled: boolean
  onSelect: SelectMessageVersion
}) => {
  const t = useTranslate()
  let anchorRef: HTMLDivElement | undefined

  const select = (messageId: string) => {
    if (anchorRef) {
      props.onSelect(messageId, anchorRef.getBoundingClientRect().top)
    }
  }

  return (
    <Show when={props.versions.ids.length > 1}>
      <div
        ref={anchorRef}
        class={styles.switcher}
        aria-label={t('messageVersions')}
        data-message-version={props.versions.ids[props.versions.index]}
      >
        <Button
          variant="text"
          size="sm"
          class={styles.previous}
          aria-label={t('previousVersion')}
          disabled={props.disabled || props.versions.index <= 0}
          onClick={() => select(props.versions.ids[props.versions.index - 1])}
        >
          <Icon name="chevron-right" size={14} />
        </Button>
        <span class={styles.count}>
          {props.versions.index + 1} / {props.versions.ids.length}
        </span>
        <Button
          variant="text"
          size="sm"
          aria-label={t('nextVersion')}
          disabled={props.disabled || props.versions.index >= props.versions.ids.length - 1}
          onClick={() => select(props.versions.ids[props.versions.index + 1])}
        >
          <Icon name="chevron-right" size={14} />
        </Button>
      </div>
    </Show>
  )
}