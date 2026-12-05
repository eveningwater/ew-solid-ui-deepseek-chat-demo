import { Button, Icon, Tooltip } from 'ew-solid-ui'
import { Show, createSignal } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { useFileView } from 'ew-solid-ui/headless'
import { uploads } from '../../services/attachments'
import { loadFile } from '../../services/chat/db'
import type { FileAttachment } from '../../services/chat/types'
import { FileCard } from '../files/FileCard'
import styles from './MessageFile.module.css'

/** 历史或失效附件的补传状态：只在还没有 serverId 时显示 */
const useUploadState = (file: () => FileAttachment) => () => {
  const target = file()
  if (target.serverId) {
    return null
  }
  const task = uploads().tasks[target.id]
  return task?.status === 'uploading' || task?.status === 'error' ? task : null
}

/**
 * 消息里的附件：
 * - 图片：纯图片显示 120×120 缩略图，与文件混排时为 64×64；上传中显示 loading 蒙层，
 *   上传失败显示品牌色描边 + 中心重试图标（可重试）或 photo-error 图标（不可重试）。
 * - 文件：显示文件卡片。
 */
export const MessageFile = (props: {
  file: FileAttachment
  /** 本条消息补传失败且可重试时提供 */
  onRetry: (() => void) | null
}) => {
  const t = useTranslate()
  const view = useFileView(() => props.file.id, {
    name: () => props.file.name,
    resolver: ({ source }) => (typeof source === 'string' ? loadFile(source) : source),
  })
  const [failedUrl, setFailedUrl] = createSignal<string | null>(null)
  const uploadState = useUploadState(() => props.file)
  const upload = () => uploadState()
  const uploading = () => upload()?.status === 'uploading'
  const failed = () => upload()?.status === 'error'
  const errorTask = () => {
    const current = upload()
    return current?.status === 'error' ? current : null
  }
  const retryable = () => errorTask()?.retryable === true
  const errorText = () => {
    const task = errorTask()
    return task ? t(task.error.key, task.error.params) : undefined
  }

  const retry = () => (retryable() ? props.onRetry : null)

  const preview = () => {
    const url = view.url()
    if (!url) {
      return null
    }
    return failedUrl() === url ? (
      <span class={styles.failedIcon} role="img" aria-label={props.file.name}>
        <Icon name="image" size={20} />
      </span>
    ) : (
      <img src={url} alt={props.file.name} onError={() => setFailedUrl(url)} />
    )
  }

  return (
    <Show
      when={view.image() && view.url() !== null}
      fallback={
        <FileCard
          name={props.file.name}
          size={props.file.size}
          status={uploading() ? 'uploading' : failed() ? 'error' : 'done'}
          error={errorText()}
          onRetry={retry() ?? undefined}
          link={view.link()}
        />
      }
    >
      <Show
        when={!uploading()}
        fallback={
          <div class={`${styles.image} ${styles.imageThumb}`} title={props.file.name}>
            {preview()}
            <div class={styles.overlay}>
              <span class={styles.spinner} />
            </div>
          </div>
        }
      >
        <Show
          when={!failed() || retryable()}
          fallback={
            <div
              class={`${styles.image} ${styles.imageThumb}`}
              title={errorText()}
              aria-label={errorText()}
            >
              {preview() ?? (
                <span class={styles.failedIcon}>
                  <Icon name="image" size={20} />
                </span>
              )}
              <Show when={errorText() && errorText() !== t('uploadFileStatusFailed')}>
                <span class={styles.reason}>{errorText()}</span>
              </Show>
            </div>
          }
        >
          <Show
            when={!failed()}
            fallback={
              <Tooltip
                content={t('uploadRetry', {
                  message: errorText() ?? t('uploadFileStatusFailed'),
                })}
              >
                <Button
                  variant="plain"
                  class={`${styles.image} ${styles.imageThumb} ${styles.retryImage}`}
                  aria-label={t('uploadRetry', {
                    message: errorText() ?? t('uploadFileStatusFailed'),
                  })}
                  onClick={() => retry()?.()}
                >
                  {preview()}
                  <div class={`${styles.overlay} ${styles.retryOverlay}`}>
                    <Icon name="refresh" size={16} />
                  </div>
                  <Show when={errorText() && errorText() !== t('uploadFileStatusFailed')}>
                    <span class={styles.reason}>{errorText()}</span>
                  </Show>
                </Button>
              </Tooltip>
            }
          >
            <Show
              when={view.link()}
              fallback={<div class={styles.image} />}
            >
              {(link) => (
                <a class={`${styles.image} ${styles.imageThumb}`} {...link()} title={props.file.name}>
                  {preview()}
                </a>
              )}
            </Show>
          </Show>
        </Show>
      </Show>
    </Show>
  )
}