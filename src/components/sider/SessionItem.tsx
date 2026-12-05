import clsx from 'clsx'
import { Button, Dropdown, Icon, InputField } from 'ew-solid-ui'
import { Show, createEffect, createSignal, on } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { renameSession, selectSession } from '../../services/chat/store'
import type { SessionSummary } from '../../services/chat/types'
import { closeMobileSider } from './mobileSiderState'
import styles from './SessionItem.module.css'

export const SessionItem = (props: {
  session: SessionSummary
  active: boolean
  onDelete: () => void
}) => {
  const t = useTranslate()
  const [editing, setEditing] = createSignal(false)
  const [renameValue, setRenameValue] = createSignal('')
  let editorRef: HTMLDivElement | undefined
  const displayTitle = () => props.session.title || t('untitledChat')

  createEffect(
    on(editing, (value) => {
      if (value) {
        requestAnimationFrame(() => {
          const input = editorRef?.querySelector('input')
          input?.focus()
          input?.select()
        })
      }
    })
  )

  const finish = (title: string) => {
    setEditing(false)
    if (title.trim() && title.trim() !== displayTitle()) {
      renameSession(props.session.id, title.trim())
    }
  }

  return (
    <Show
      when={!editing()}
      fallback={
        <div ref={editorRef}>
          <InputField
            class={styles.renameField}
            controlClass={styles.fieldControl}
            inputClass={styles.renameInput}
            value={renameValue()}
            onFocus={(event) => (event.target as HTMLInputElement).select()}
            onBlur={(event) => finish((event.target as HTMLInputElement).value)}
            onInput={(value) => setRenameValue(value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.isComposing) {
                finish((event.target as HTMLInputElement).value)
              } else if (event.key === 'Escape') {
                setEditing(false)
              }
            }}
          />
        </div>
      }
    >
      <div
        class={clsx(styles.item, props.active && styles.active)}
        onClick={() => {
          selectSession(props.session.id)
          closeMobileSider()
        }}
      >
        <div class={styles.title}>{displayTitle()}</div>
        <div class={styles.action} onClick={(event) => event.stopPropagation()}>
          <Dropdown
            items={[
              {
                key: 'rename',
                label: t('sessionItemMenuRenameOption'),
                icon: <Icon name="edit" size={16} />,
              },
              {
                key: 'delete',
                label: t('delete'),
                icon: <Icon name="trash" size={16} />,
                danger: true,
              },
            ]}
            onSelect={(key) => {
              if (key === 'rename') {
                setRenameValue(displayTitle())
                setEditing(true)
              } else if (key === 'delete') {
                props.onDelete()
              }
            }}
          >
            <Button variant="plain" class={styles.actionButton} aria-label={t('more')}>
              <Icon name="more" size={16} />
            </Button>
          </Dropdown>
        </div>
      </div>
    </Show>
  )
}