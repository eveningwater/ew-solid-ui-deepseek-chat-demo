import { Button, Icon } from 'ew-solid-ui'
import { useTranslate } from '../../i18n/index'
import { newChat } from '../../services/chat/store'
import { openMobileSider } from '../sider/mobileSiderState'
import styles from './MobileHeader.module.css'

/** 移动端顶栏：左侧菜单打开侧边栏；会话页再显示标题与开启新对话 */
export const MobileHeader = (props: { title?: string }) => {
  const t = useTranslate()
  return (
    <div class={styles.header}>
      <Button
        variant="plain"
        class={styles.headerButton}
        aria-label={t('expandSiderbarButton')}
        onClick={openMobileSider}
      >
        <Icon name="menu" size={20} />
      </Button>
      {props.title === undefined ? null : (
        <>
          <div class={styles.title}>{props.title}</div>
          <Button
            variant="plain"
            class={styles.headerButton}
            aria-label={t('newChat')}
            onClick={newChat}
          >
            <Icon name="plus" size={20} />
          </Button>
        </>
      )}
    </div>
  )
}