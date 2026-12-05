import { Button, Icon, Tooltip } from 'ew-solid-ui'
import { For, Show } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { uploads, type UploadTask } from '../../services/attachments'
import type { DraftAttachment } from '../../services/chat/drafts'
import { FileCard } from '../files/FileCard'
import { useFileView } from 'ew-solid-ui/headless'
import styles from './ChatInput.module.css'

const UPLOADING: UploadTask = { status: 'uploading' }

/** 列表只随草稿附件变化更新；每张卡片独立订阅自己的上传状态。 */
export const DraftAttachments = (props: {
  items: DraftAttachment[]
  onRetry: (id: string) => void
  onRemove: (id: string) => void
}) => (
  <Show when={props.items.length > 0}>
    <div class={styles.attachments}>
      <For each={props.items}>
        {(item) => (
          <AttachmentItem
            item={item}
            onRetry={() => props.onRetry(item.id)}
            onRemove={() => props.onRemove(item.id)}
          />
        )}
      </For>
    </div>
  </Show>
)

/** 输入框里的文件：图片显示缩略图，其余显示文件卡片 */
const AttachmentItem = (props: {
  item: DraftAttachment
  onRetry: () => void
  onRemove: () => void
}) => {
  const t = useTranslate()
  const view = useFileView(() => props.item.file, {
    name: () => props.item.file.name,
  })
  const task = () => uploads().tasks[props.item.id] ?? UPLOADING
  const error = () => {
    const current = task()
    return current.status === 'error' ? t(current.error.key, current.error.params) : undefined
  }
  // 过大、格式不支持等重试无效的失败只提示原因，需删除后再发送
  const retry = () => {
    const current = task()
    return current.status === 'error' && current.retryable ? props.onRetry : undefined
  }
  const failed = () => task().status === 'error'
  const retryLabel = () =>
    t('uploadRetry', { message: error() ?? t('uploadFileStatusFailed') })
  // 「上传失败」只显示重试图标，其余原因写在图片上：可重试时在图标下方，不可重试时贴底
  const showReason = () => failed() && error() !== undefined && error() !== t('uploadFileStatusFailed')
  const preview = () => {
    const url = view.url()
    return url ? <img src={url} alt={props.item.file.name} /> : null
  }

  return (
    <Show
      when={view.image() && view.url() !== null}
      fallback={
        <FileCard
          name={props.item.file.name}
          size={props.item.file.size}
          status={task().status}
          link={view.link()}
          error={error()}
          onRetry={retry()}
          onRemove={props.onRemove}
        />
      }
    >
      <div
        class={[styles.attachment, failed() && styles.attachmentFailed].filter(Boolean).join(' ')}
        title={error() ?? props.item.file.name}
      >
        <Show when={view.link() && task().status === 'done'} fallback={preview()}>
          <a {...view.link()} title={props.item.file.name}>
            {preview()}
          </a>
        </Show>
        <Show when={task().status === 'uploading'}>
          <div class={styles.uploading} />
        </Show>
        <Show when={failed() && retry()}>
          <Tooltip content={retryLabel()}>
            <Button
              variant="plain"
              class={styles.failed}
              aria-label={retryLabel()}
              onClick={() => retry()?.()}
            >
              <Icon name="refresh" size={16} />
              <Show when={showReason()}>
                <span class={styles.failedReason}>{error()}</span>
              </Show>
            </Button>
          </Tooltip>
        </Show>
        <Show when={failed() && !retry()}>
          <div class={[styles.failed, styles.failedStatic].join(' ')} aria-label={error()}>
            <Show when={showReason()}>
              <span class={styles.failedReason}>{error()}</span>
            </Show>
          </div>
        </Show>
        <Button
          variant="plain"
          class={[styles.remove, failed() && !retry() && styles.invalidRemove]
            .filter(Boolean)
            .join(' ')}
          aria-label={t('delete')}
          onClick={props.onRemove}
        >
          <Icon name="close" size={14} />
        </Button>
      </div>
    </Show>
  )
}