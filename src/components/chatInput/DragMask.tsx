import { Icon } from 'ew-solid-ui'
import { Portal } from 'solid-js/web'
import { useTranslate } from '../../i18n/index'
import { MAX_COUNT, MAX_SIZE_MB } from '../../services/attachments'
import styles from './DragMask.module.css'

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