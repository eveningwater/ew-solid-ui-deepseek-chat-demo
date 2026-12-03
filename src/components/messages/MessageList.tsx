import { createEffect, For, on, onCleanup, onMount, type JSX } from 'solid-js'
import { useIsMobile } from '../../app/viewport'
import {
  buildMessageVersions,
  getVisibleMessages,
  type MessageVersions,
} from '../../services/chat/branches'
import { selectMessageVersion } from '../../services/chat/store'
import type { Message, Session } from '../../services/chat/types'
import { closeSearchPanel } from '../search/searchPanelState'
import { AssistantMessage } from './AssistantMessage'
import { ScrollToBottomContext } from './scrollContext'
import { UserMessage } from './UserMessage'

/**
 * 会话共用可重试的附件上传失败入口，覆盖当前提问与历史消息中的附件。
 * 点击后按失败的回答重新补传附件并请求。
 */
const getUploadRetryId = (messages: Message[], streaming: boolean) => {
  const last = messages.at(-1)
  return !streaming &&
    last?.role === 'assistant' &&
    last.status === 'error' &&
    last.error?.kind === 'upload' &&
    last.error.retryable
    ? last.id
    : null
}
import styles from './MessageList.module.css'

/** 距底部小于该值时视为在底部，流式内容增长时跟随 */
const STICKY_THRESHOLD = 40
const EMPTY_VERSIONS: MessageVersions = { ids: [], index: -1 }

export const MessageList = (props: {
  session: Session
  streaming: boolean
  footer: JSX.Element
}) => {
  const isMobile = useIsMobile()
  let containerRef: HTMLDivElement | undefined
  let scrollContentRef: HTMLDivElement | undefined
  let contentRef: HTMLDivElement | undefined
  let sticky = true
  let scrollTop = 0
  let restoreScroll: { messageId: string; top: number } | null = null

  const messages = () => getVisibleMessages(props.session)
  const scrollElement = () => (isMobile() ? scrollContentRef : containerRef)

  let previousVersions = buildMessageVersions(props.session, new Map())
  const versions = () => {
    const next = buildMessageVersions(props.session, previousVersions)
    previousVersions = next
    return next
  }

  const scrollToBottom = () => {
    const element = scrollElement()
    if (element && sticky) {
      element.scrollTop = element.scrollHeight
      scrollTop = element.scrollTop
    }
  }

  const selectVersion = (messageId: string, anchorTop: number) => {
    if (props.streaming) {
      return
    }
    restoreScroll = { messageId, top: anchorTop }
    sticky = false
    closeSearchPanel()
    selectMessageVersion(props.session.id, messageId)
  }

  onMount(() => {
    sticky = true
    scrollToBottom()
  })

  // 内容、键盘和输入框高度变化时，继续遵循当前跟随状态。
  createEffect(
    on([isMobile], () => {
      const content = contentRef
      const scroll = scrollElement()
      if (!content || !scroll) {
        return
      }
      const observer = new ResizeObserver(scrollToBottom)
      observer.observe(content)
      observer.observe(scroll)
      onCleanup(() => observer.disconnect())
    })
  )

  // 切换版本后将选择器留在原位置，避免回答长短变化导致操作区跳出视口。
  createEffect(() => {
    const sessionId = props.session.id
    const lastMessageId = messages().at(-1)?.id
    void sessionId
    void lastMessageId
    const anchor = restoreScroll
    const scroll = scrollElement()
    if (anchor && scroll) {
      const switcher = scroll.querySelector<HTMLElement>(
        `[data-message-version="${CSS.escape(anchor.messageId)}"]`
      )
      if (switcher) {
        scroll.scrollTop += switcher.getBoundingClientRect().top - anchor.top
      }
      restoreScroll = null
      return
    }
    sticky = true
    scrollToBottom()
  })

  createEffect(() => {
    const sessionId = props.session.id
    const lastMessageId = messages().at(-1)?.id
    void sessionId
    void lastMessageId
    closeSearchPanel()
  })

  // 跨移动端断点时切换滚动层，并保持输入框及当前阅读位置。
  createEffect(
    on([isMobile], () => {
      const element = scrollElement()
      if (!element) {
        return
      }
      if (sticky) {
        scrollToBottom()
      } else {
        element.scrollTop = scrollTop
      }
      const onScroll = () => {
        const nearBottom =
          element.scrollHeight - element.scrollTop - element.clientHeight < STICKY_THRESHOLD
        // 仅在用户向上滚动时停止跟随底部，布局或内容增高时保持跟随状态。
        if (nearBottom) {
          sticky = true
        } else if (element.scrollTop < scrollTop) {
          sticky = false
        }
        scrollTop = element.scrollTop
      }
      element.addEventListener('scroll', onScroll, { passive: true })
      onCleanup(() => element.removeEventListener('scroll', onScroll))
    })
  )

  const lastIndex = () => messages().length - 1
  const uploadRetryId = () => getUploadRetryId(messages(), props.streaming)

  return (
    <ScrollToBottomContext.Provider value={scrollToBottom}>
      <div ref={containerRef} class={styles.container}>
        <div ref={scrollContentRef} class={styles.scroll}>
          <div ref={contentRef} class={styles.column}>
            <For each={messages()}>
              {(message, index) => (
                <>{message.role === 'user' ? (
                  <UserMessage
                    sessionId={props.session.id}
                    message={message}
                    retryUploadId={uploadRetryId()}
                    isFirst={index() === 0}
                    isLast={index() === lastIndex() || index() === lastIndex() - 1}
                    busy={props.streaming}
                    versions={versions().get(message.id) ?? EMPTY_VERSIONS}
                    onSelectVersion={selectVersion}
                  />
                ) : (
                  <AssistantMessage
                    sessionId={props.session.id}
                    message={message}
                    isLast={index() === lastIndex()}
                    streaming={props.streaming && index() === lastIndex()}
                    busy={props.streaming}
                    versions={versions().get(message.id) ?? EMPTY_VERSIONS}
                    onSelectVersion={selectVersion}
                  />
                )}</>
              )}
            </For>
          </div>
        </div>
        {props.footer}
      </div>
    </ScrollToBottomContext.Provider>
  )
}