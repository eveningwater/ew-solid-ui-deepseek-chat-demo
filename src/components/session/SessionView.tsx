import clsx from 'clsx'
import { useIsMobile } from '../../app/viewport'
import { useTranslate } from '../../i18n/index'
import type { Session } from '../../services/chat/types'
import { ChatInput } from '../chatInput/ChatInput'
import { MessageList } from '../messages/MessageList'
import { MobileHeader } from './MobileHeader'
import styles from './SessionView.module.css'

/** 会话页：标题栏（移动端为顶栏）+ 消息列表，输入框吸底 */
export const SessionView = (props: {
  session: Session
  streaming: boolean
  siderCollapsed: boolean
}) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const title = () => props.session.title || t('untitledChat')
  return (
    <div class={styles.view}>
      {isMobile() ? (
        <MobileHeader title={title()} />
      ) : (
        <div class={styles.header}>
          <div class={clsx(styles.title, props.siderCollapsed && styles.withCollapsedSider)}>
            {title()}
          </div>
        </div>
      )}
      <MessageList
        session={props.session}
        streaming={props.streaming}
        footer={
          <div class={styles.inputContainer}>
            <ChatInput sessionId={props.session.id} />
            <div class={styles.caveat}>{t('contentCaveat')}</div>
          </div>
        }
      />
    </div>
  )
}