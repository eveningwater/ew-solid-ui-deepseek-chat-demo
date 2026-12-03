import { Welcome as WelcomeArea } from 'ew-solid-ui'
import { useIsMobile } from '../../app/viewport'
import { useTranslate } from '../../i18n/index'
import { ChatInput } from '../chatInput/ChatInput'
import { MobileHeader } from './MobileHeader'
import styles from './Welcome.module.css'

/** 新对话：问候语 + 输入框。桌面端居中；移动端输入框吸底 */
export const Welcome = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  return (
    <div class={styles.container}>
      {isMobile() ? <MobileHeader /> : null}
      <WelcomeArea
        class={styles.welcome}
        title={t('welcomeMessageChat250808')}
        extra={<ChatInput sessionId={null} />}
      />
      {isMobile() ? <div class={styles.caveat}>{t('contentCaveat')}</div> : null}
    </div>
  )
}