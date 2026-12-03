import { Icon } from 'ew-solid-ui'
import { createSignal, onCleanup, onMount } from 'solid-js'
import { Portal } from 'solid-js/web'
import { useTranslate } from '../../i18n/index'
import { MAX_COUNT, MAX_SIZE_MB } from '../../services/attachments'
import styles from './DragMask.module.css'

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false

/**
 * 拖拽上传：页面任意位置拖入文件即显示全屏遮罩，松手后交给 onDrop。
 */
export const useFileDrop = (onDrop: (files: File[]) => void) => {
  const [dragging, setDragging] = createSignal(false)
  let dropHandler = onDrop

  onMount(() => {
    // dragenter / dragleave 会在子元素间反复触发，用计数判断是否真正离开页面
    let depth = 0
    const enter = (event: DragEvent) => {
      if (hasFiles(event)) {
        depth++
        setDragging(true)
      }
    }
    const leave = (event: DragEvent) => {
      if (hasFiles(event) && --depth <= 0) {
        depth = 0
        setDragging(false)
      }
    }
    const over = (event: DragEvent) => {
      if (hasFiles(event)) {
        event.preventDefault()
      }
    }
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) {
        return
      }
      event.preventDefault()
      depth = 0
      setDragging(false)
      dropHandler(Array.from(event.dataTransfer?.files ?? []))
    }
    document.addEventListener('dragenter', enter)
    document.addEventListener('dragleave', leave)
    document.addEventListener('dragover', over)
    document.addEventListener('drop', drop)
    onCleanup(() => {
      document.removeEventListener('dragenter', enter)
      document.removeEventListener('dragleave', leave)
      document.removeEventListener('dragover', over)
      document.removeEventListener('drop', drop)
    })
  })

  return {
    dragging,
    setHandler: (handler: (files: File[]) => void) => {
      dropHandler = handler
    },
  }
}

/** 拖拽遮罩，挂到 body 上盖住整个页面 */
export const DragMask = () => (
  <Portal>
    <DragMaskContent />
  </Portal>
)

const DragMaskContent = () => {
  const t = useTranslate()
  return (
    <div class={styles.mask}>
      <div class={styles.wrap}>
        <Icon name="upload-picture" />
        <div class={styles.title}>{t('dragFileToUpload')}</div>
        <div class={styles.desc}>
          {t('dragFileDesc', { count: MAX_COUNT, size: MAX_SIZE_MB })}
        </div>
      </div>
    </div>
  )
}
