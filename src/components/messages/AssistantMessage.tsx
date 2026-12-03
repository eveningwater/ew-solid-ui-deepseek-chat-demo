import clsx from 'clsx'
import { Button, Icon, Tooltip } from 'ew-solid-ui'
import { Show } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { describeReply } from '../../services/chat/describe'
import { canContinueReply } from '../../services/chat/reply'
import { continueReply, regenerateReply } from '../../services/chat/store'
import { stopReadAloud } from '../../services/speech/readAloud'
import type { AssistantMessage as AssistantMessageType } from '../../services/chat/types'
import { Markdown } from '../markdown/Markdown'
import { SiteThumbnails } from '../search/SiteLogo'
import { toggleSearchPanel, searchPanelState } from '../search/searchPanelState'
import { openSettings } from '../settings/settingsDialogState'
import { BranchSwitcher, type MessageVersions, type SelectMessageVersion } from './BranchSwitcher'
import { CopyButton } from './CopyButton'
import { ReadAloudButton } from './ReadAloudButton'
import { ReplyArea } from './ReplyArea'
import { useReplyView } from './useReplyView'
import styles from './AssistantMessage.module.css'

const TOP_UP_URL = 'https://platform.deepseek.com/top_up'

export const AssistantMessage = (props: {
  sessionId: string
  message: AssistantMessageType
  isLast: boolean
  streaming: boolean
  busy: boolean
  versions: MessageVersions
  onSelectVersion: SelectMessageVersion
}) => {
  const t = useTranslate()
  const view = useReplyView(
    () => props.message,
    () => props.streaming
  )
  const panelEntry = () => searchPanelState().entry
  const notice = () => (props.streaming ? null : describeReply(props.message))
  // 安全拒绝：已下发的思考与正文按协议丢弃，只显示模板答复。
  const refused = () => props.message.stopReason === 'refusal'
  const answer = () => (refused() ? null : view().answer)
  const responseText = () =>
    [answer()?.text, notice()?.presentation === 'response' ? notice()!.text : null]
      .filter(Boolean)
      .join('\n\n')
  const copyText = () => responseText() || notice()?.text
  const waiting = () => props.streaming && view().steps.length === 0 && !view().answer && !props.message.thinking
  const summaryEntry = () => `${props.message.id}-summary`

  return (
    <div class={styles.message}>
      <Show when={!refused()}>
        <ReplyArea
          message={props.message}
          view={view()}
          streaming={props.streaming}
          hasResponse={!!responseText()}
        />
      </Show>
      <Show when={answer()}>
        <Markdown
          className="ds-assistant-message-main-content"
          content={answer()!.markdown}
          loading={props.streaming}
          cacheKey={props.message.id}
          disableLink={false}
          sources={view().sources}
        />
      </Show>
      <Show when={waiting()}>
        <div class={styles.waiting}>
          <span class={styles.waitingDot} />
          <span class={styles.waitingDot} />
          <span class={styles.waitingDot} />
        </div>
      </Show>
      <Show when={notice()?.presentation === 'response'}>
        <Markdown
          className="ds-assistant-message-main-content"
          content={notice()!.text}
          loading={false}
          cacheKey={`${props.message.id}-template`}
          disableLink={false}
        />
      </Show>
      <Show when={notice() && notice()!.presentation !== 'response'}>
        <div class={styles.notice}>
          <Icon name="warning" size={16} />
          <span>
            {notice()!.text}
            <Show when={notice()!.action === 'apiKey'}>
              {' '}
              <Button variant="link" class={styles.noticeAction} onClick={() => openSettings('data')}>
                {t('changeApiKey')}
              </Button>
            </Show>
            <Show when={notice()!.action === 'topUp'}>
              {' '}
              <Button
                variant="link"
                class={styles.noticeAction}
                href={TOP_UP_URL}
                target="_blank"
                rel="noreferrer"
              >
                {t('topUp')}
              </Button>
            </Show>
          </span>
        </div>
      </Show>
      <Show when={!props.streaming && !refused() && view().searchResults.length > 0}>
        <div
          class={clsx(styles.summary, panelEntry() === summaryEntry() && styles.summaryActive)}
          onClick={() => toggleSearchPanel(summaryEntry(), view().searchResults)}
        >
          <SiteThumbnails sources={view().searchResults} />
          <span>
            {t(
              view().searchResults.length === 1
                ? 'messageSearchSummary'
                : 'messageSearchSummaries',
              { count: view().searchResults.length }
            )}
          </span>
        </div>
      </Show>
      <Show when={!props.streaming}>
        <div class={styles.bottom}>
          <BranchSwitcher
            versions={props.versions}
            disabled={props.busy}
            onSelect={props.onSelectVersion}
          />
          <div class={clsx(styles.actions, props.isLast && styles.alwaysShow)}>
            <Show when={copyText()}>
              <CopyButton text={copyText()!} />
            </Show>
            <Show when={responseText() && !refused()}>
              <ReadAloudButton messageId={props.message.id} text={responseText()} />
            </Show>
            <Tooltip content={t('regenerate')} placement="bottom">
              <Button
                variant="text"
                size="sm"
                aria-label={t('regenerate')}
                disabled={props.busy || refused()}
                onClick={() => {
                  stopReadAloud()
                  regenerateReply(props.sessionId, props.message.id)
                }}
              >
                <Icon name="refresh" size={16} />
              </Button>
            </Tooltip>
          </div>
          <Show when={props.isLast && canContinueReply(props.message)}>
            <Button
              variant="default"
              size="md"
              class={styles.continueButton}
              disabled={props.busy}
              onClick={() => {
                stopReadAloud()
                continueReply(props.sessionId, props.message.id)
              }}
            >
              {t('continueGenerating')}
            </Button>
          </Show>
        </div>
      </Show>
    </div>
  )
}