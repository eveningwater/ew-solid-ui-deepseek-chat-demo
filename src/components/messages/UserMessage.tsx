import { Button, Icon, TextareaField } from 'ew-solid-ui'
import { Show, createEffect, createSignal, on } from 'solid-js'
import { useIsMobile } from '../../app/viewport'
import { useTranslate } from '../../i18n/index'
import { getFileViewType, isImage } from '../../services/attachments'
import { editMessage, retryUpload } from '../../services/chat/store'
import { stopReadAloud } from '../../services/speech/readAloud'
import type { UserMessage as UserMessageType } from '../../services/chat/types'
import { ensureApiKey } from '../settings/settingsDialogState'
import {
  BranchSwitcher,
  type MessageVersions,
  type SelectMessageVersion,
} from './BranchSwitcher'
import { MessageFile } from './MessageFile'
import { CopyButton } from './CopyButton'
import styles from './UserMessage.module.css'

export const UserMessage = (props: {
  sessionId: string
  message: UserMessageType
  /** 回答因补传附件失败可重试时为该回答 id */
  retryUploadId: string | null
  isFirst: boolean
  isLast: boolean
  busy: boolean
  versions: MessageVersions
  onSelectVersion: SelectMessageVersion
}) => {
  const t = useTranslate()
  const [editing, setEditing] = createSignal(false)
  const [draft, setDraft] = createSignal(props.message.content)
  const isMobile = useIsMobile()
  let editorEl: HTMLTextAreaElement | undefined

  const canSend = () => !props.busy && (draft().trim() !== '' || props.message.files.length > 0)

  createEffect(
    on(editing, (value) => {
      if (value) {
        requestAnimationFrame(() => editorEl?.focus())
      }
    })
  )

  const sendEdit = () => {
    if (canSend() && ensureApiKey() && editMessage(props.sessionId, props.message.id, draft().trim())) {
      stopReadAloud()
      setEditing(false)
    }
  }

  return (
    <div class={[styles.container, props.isFirst && styles.isFirst].filter(Boolean).join(' ')}>
      <Show when={props.message.files.length > 0}>
        <div
          class={[
            styles.files,
            props.message.files.some((file) => !isImage(getFileViewType(file.name))) &&
              styles.filesWithDocuments,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {props.message.files.map((file) => (
            <MessageFile
              file={file}
              onRetry={
                props.retryUploadId
                  ? () => retryUpload(props.sessionId, props.retryUploadId!)
                  : null
              }
            />
          ))}
        </div>
      </Show>
      <Show
        when={!editing()}
        fallback={
          <div class={styles.editor}>
            <TextareaField
              ref={(el) => (editorEl = el)}
              class={styles.textareaField}
              controlClass={styles.fieldControl}
              inputClass={styles.textarea}
              aria-label={t('editMessage')}
              rows={1}
              maxRows={8}
              autoResize
              value={draft()}
              disabled={props.busy}
              onInput={(value) => setDraft(value)}
              onKeyDown={(event) => {
                if (event.isComposing) {
                  return
                }
                if (event.key === 'Escape') {
                  setEditing(false)
                } else if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !isMobile()) {
                  event.preventDefault()
                  sendEdit()
                }
              }}
            />
            <div class={styles.editorActions}>
              <Button size="md" variant="default" onClick={() => setEditing(false)}>
                {t('cancel')}
              </Button>
              <Button size="md" variant="primary" disabled={!canSend()} onClick={sendEdit}>
                {t('send')}
              </Button>
            </div>
          </div>
        }
      >
        <>
          <Show when={props.message.content}>
            <div class={styles.bubble}>{props.message.content}</div>
          </Show>
          <div class={styles.bottom}>
            <div class={[styles.actions, props.isLast && styles.alwaysShow].filter(Boolean).join(' ')}>
              <Show when={props.message.content}>
                <CopyButton text={props.message.content} />
              </Show>
              <Button
                variant="text"
                size="sm"
                aria-label={t('editMessage')}
                disabled={props.busy}
                onClick={() => {
                  setDraft(props.message.content)
                  setEditing(true)
                }}
              >
                <Icon name="edit" size={16} />
              </Button>
            </div>
            <BranchSwitcher
              versions={props.versions}
              disabled={props.busy}
              onSelect={props.onSelectVersion}
            />
          </div>
        </>
      </Show>
    </div>
  )
}