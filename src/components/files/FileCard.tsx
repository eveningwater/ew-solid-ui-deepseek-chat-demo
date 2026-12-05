import { Button, Icon } from 'ew-solid-ui'
import { Show } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { formatSize, getExtension } from '../../services/attachments'
import type { FileViewLink } from 'ew-solid-ui/headless'
import { FileIcon } from './FileIcon'
import styles from './FileCard.module.css'

/**
 * 文档文件卡片：图标 + 文件名 + 「扩展名 大小」或状态文案。
 * 输入框内失败时描边和说明标红；可重试时显示刷新图标，不可重试时常显红色删除按钮。
 * 消息里的不可重试文件保留普通边框和状态说明。
 */
export const FileCard = (props: {
  name: string
  size: number
  status?: 'uploading' | 'done' | 'error'
  error?: string
  onRetry?: () => void
  onRemove?: () => void
  link?: FileViewLink
}) => {
  const t = useTranslate()
  const status = () => props.status ?? 'done'
  const ext = () => getExtension(props.name)
  const description = () => {
    if (status() === 'uploading') {
      return t('uploadFileStatusUploading')
    }
    if (status() === 'error') {
      return props.error ?? t('uploadFileStatusFailed')
    }
    return [ext(), formatSize(props.size)].filter(Boolean).join(' ')
  }
  const onClick = () => (status() === 'error' ? props.onRetry : undefined)
  const fileLink = () => (status() === 'done' ? props.link : undefined)

  return (
    <div
      class={[
        styles.card,
        props.onRemove && styles.editable,
        status() === 'error' && (props.onRemove || props.onRetry) && styles.failed,
        (onClick() || fileLink()) && styles.clickable,
      ]
        .filter(Boolean)
        .join(' ')}
      title={
        status() === 'error'
          ? props.onRetry
            ? t('uploadRetry', { message: description() })
            : description()
          : props.name
      }
      onClick={() => onClick()?.()}
    >
      <div class={[styles.icon, status() === 'error' && props.onRetry && styles.retry].filter(Boolean).join(' ')}>
        <Show when={status() === 'uploading'} fallback={
          <Show when={status() === 'error' && props.onRetry} fallback={<FileIcon ext={ext()} />}>
            <Icon name="refresh" size={16} />
          </Show>
        }>
          <span class={styles.spinner} />
        </Show>
      </div>
      <div class={styles.content}>
        <div class={styles.caption}>{props.name}</div>
        <div class={styles.subCaption}>{description()}</div>
      </div>
      {fileLink() ? <a {...fileLink()} aria-label={props.name} /> : null}
      {props.onRemove ? (
        <Button
          variant="plain"
          class={[styles.remove, status() === 'error' && !props.onRetry && styles.invalidRemove]
            .filter(Boolean)
            .join(' ')}
          aria-label={t('delete')}
          onClick={(event) => {
            event.stopPropagation()
            props.onRemove?.()
          }}
        >
          <Icon name="close" size={14} />
        </Button>
      ) : null}
    </div>
  )
}