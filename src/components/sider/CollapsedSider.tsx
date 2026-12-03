import { Button, Icon, Tooltip } from 'ew-solid-ui'
import { useTranslate } from '../../i18n/index'
import { setSiderCollapsed } from '../../services/settings'
import { newChat } from '../../services/chat/store'
import styles from './Sider.module.css'

/** 收起后左上角的按钮组 */
export const CollapsedSider = () => {
  const t = useTranslate()
  return (
    <div class={styles.collapsed}>
      <div class={styles.collapsedGroup}>
        <Tooltip content={t('expandSiderbarButton')}>
          <Button
            variant="plain"
            class={styles.iconButton}
            aria-label={t('expandSiderbarButton')}
            onClick={() => setSiderCollapsed(false)}
          >
            <Icon name="menu" size={16} />
          </Button>
        </Tooltip>
        <Tooltip content={t('newChat')}>
          <Button variant="plain" class={styles.iconButton} aria-label={t('newChat')} onClick={newChat}>
            <Icon name="plus" size={16} />
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}