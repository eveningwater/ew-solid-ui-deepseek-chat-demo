import clsx from 'clsx'
import { Button, Icon, TextareaField, Tooltip } from 'ew-solid-ui'
import { Show, createEffect, onCleanup, onMount } from 'solid-js'
import { useIsMobile } from '../../app/viewport'
import { useTranslate, type TranslationMessage } from '../../i18n/index'
import { transcribe } from '../../services/api/speech'
import { ACCEPT, onUploadNotice, uploads } from '../../services/attachments'
import {
  addDraftFiles,
  draftMap,
  EMPTY_DRAFT,
  getDraft,
  prepareDraftMessage,
  removeDraftAttachment,
  retryDraftAttachment,
  setDraftText,
} from '../../services/chat/drafts'
import { sendMessage, stopReply, useChatStore } from '../../services/chat/store'
import { setSearch, setThinking, useSettings } from '../../services/settings'
import { stopReadAloud } from '../../services/speech/readAloud'
import { startRecording } from '../../services/speech/recorder'
import { showToast } from '../../utils/toast'
import { ensureApiKey } from '../settings/settingsDialogState'
import {
  useFileDrop,
  useVoiceInput,
  type VoiceInputErrorReason,
} from 'ew-solid-ui/headless'
import { DraftAttachments } from './DraftAttachments'
import { DragMask } from './DragMask'
import { Spectrum } from './Spectrum'
import { VoiceButton } from './VoiceButton'
import styles from './ChatInput.module.css'

/** 语音失败的提示文案：按原因区分权限、设备、空结果与通用失败 */
const describeVoiceError = (reason: VoiceInputErrorReason): TranslationMessage => {
  if (reason === 'permission') {
    return { key: 'voiceInputPermissionDenied' }
  }
  if (reason === 'device') {
    return { key: 'voiceInputNoDevice' }
  }
  if (reason === 'empty' || reason === 'no-audio') {
    return { key: 'voiceInputEmpty' }
  }
  if (reason === 'insecure') {
    return { key: 'voiceInputRequiresHttps' }
  }
  return { key: 'voiceInputFailed' }
}

/** 输入框：自适应高度的文本框 + 文件 + 深度思考与智能搜索开关 + 语音输入 + 发送 / 停止 */
export const ChatInput = (props: { sessionId: string | null }) => (
  <Show
    when={props.sessionId}
    keyed
    fallback={<Input sessionId={null} />}
  >
    {(sessionId) => <Input sessionId={sessionId} />}
  </Show>
)

const Input = (props: { sessionId: string | null }) => {
  const t = useTranslate()
  const draft = () => draftMap().get(props.sessionId) ?? EMPTY_DRAFT
  const text = () => draft().text
  const attachments = () => draft().attachments
  const setText = (value: string) => setDraftText(props.sessionId, value)
  const draftReady = () => prepareDraftMessage(draft(), uploads().tasks) !== null
  const streaming = () => props.sessionId !== null && Object.hasOwn(useChatStore.state.streaming, props.sessionId)
  const thinking = () => useSettings.state.thinking
  const importingHistory = () => useChatStore.state.importingHistory
  const isMobile = useIsMobile()
  const search = () => useSettings.state.search
  let fileInputRef: HTMLInputElement | undefined
  let textareaEl: HTMLTextAreaElement | undefined
  let togglesRef: HTMLDivElement | undefined

  const textarea = () => textareaEl

  createEffect(() => {
    // 语言变化后重新测量
    t('thinkingSwitch')
    const toggles = togglesRef
    if (!toggles) {
      return
    }

    const updateLabels = () => {
      toggles.classList.remove(styles.collapsedToggles)
      toggles.classList.toggle(styles.collapsedToggles, toggles.scrollWidth > toggles.clientWidth)
    }

    updateLabels()
    const observer = new ResizeObserver(updateLabels)
    observer.observe(toggles)
    onCleanup(() => observer.disconnect())
  })

  const acceptFiles = (files: File[]) => {
    if (files.length === 0 || useChatStore.getState().importingHistory || !ensureApiKey()) {
      return
    }
    const error = addDraftFiles(props.sessionId, files, useSettings.getState().apiKey ?? '')
    if (error) {
      showToast(error)
    }
  }
  const retryFile = (id: string) => {
    if (!useChatStore.getState().importingHistory && ensureApiKey()) {
      retryDraftAttachment(props.sessionId, id, useSettings.getState().apiKey ?? '')
    }
  }
  const removeFile = (id: string) => {
    if (!useChatStore.getState().importingHistory) {
      removeDraftAttachment(props.sessionId, id)
    }
  }
  const drop = useFileDrop({ onDrop: acceptFiles })
  drop.setHandler(acceptFiles)

  /** 转写结果插入到光标处，并把光标移到插入内容之后 */
  const voice = useVoiceInput({
    recorder: () => startRecording(() => {}),
    transcribe: (audio, { signal }) =>
      transcribe(useSettings.getState().apiKey ?? '', audio, signal),
    onText: (transcript) => {
      const element = textarea()
      const current = getDraft(props.sessionId).text
      const start = element?.selectionStart ?? current.length
      const end = element?.selectionEnd ?? current.length
      setText(current.slice(0, start) + transcript + current.slice(end))
      requestAnimationFrame(() => {
        if (!element) {
          return
        }
        element.focus({ preventScroll: true })
        element.setSelectionRange(start + transcript.length, start + transcript.length)
      })
    },
    onLimit: () => showToast({ key: 'voiceInputLimitReached' }),
    onError: (error) => showToast(describeVoiceError(error.reason)),
  })

  const cancelVoice = voice.cancel

  // 库组件的 textarea 不直接暴露 ref，这里通过输入框容器取原生元素，
  // 处理桌面端自动聚焦、Safari 首次点击聚焦和粘贴文件。
  onMount(() => {
    const element = textarea()
    if (!element) {
      return
    }
    if (!isMobile()) {
      requestAnimationFrame(() => element.focus({ preventScroll: true }))
    }
    const onMouseDown = (event: MouseEvent) => {
      if (
        isMobile() &&
        event.button === 0 &&
        document.activeElement !== event.currentTarget
      ) {
        event.preventDefault()
        ;(event.currentTarget as HTMLTextAreaElement).focus({ preventScroll: true })
      }
    }
    const onPaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? [])
      if (files.length > 0) {
        event.preventDefault()
        acceptFiles(files)
      }
    }
    element.addEventListener('mousedown', onMouseDown)
    element.addEventListener('paste', onPaste)
    onCleanup(() => {
      element.removeEventListener('mousedown', onMouseDown)
      element.removeEventListener('paste', onPaste)
    })
  })

  // 欢迎页导入后会话 ID 不变，不能依赖卸载取消语音；订阅开始事件也覆盖快速完成的导入。
  onMount(() => {
    let previousImporting = useChatStore.getState().importingHistory
    const dispose = useChatStore.subscribe((state) => {
      if (state.importingHistory && !previousImporting) {
        cancelVoice()
      }
      previousImporting = state.importingHistory
    })
    onCleanup(dispose)
  })

  // 移动端录音时用频谱替代输入框内容
  const recording = () => voice.status() === 'recording'

  // 排队、上传中或上传失败的附件都留在输入框，全部上传成功后才能发送
  const canSend = () =>
    !importingHistory() && !streaming() && voice.status() === 'idle' && draftReady()

  const send = () => {
    if (
      useChatStore.getState().importingHistory ||
      voice.status() !== 'idle' ||
      !prepareDraftMessage(getDraft(props.sessionId), uploads().tasks)
    ) {
      return
    }
    // 文本与上传完成态由提交动作读取最新快照，不使用上一次渲染的草稿。
    if (!ensureApiKey() || !sendMessage(props.sessionId)) {
      return
    }
    stopReadAloud()
    if (isMobile()) {
      textarea()?.blur()
    } else {
      textarea()?.focus()
    }
  }

  return (
    <div
      class={clsx(styles.wrapper, props.sessionId === null ? styles.home : styles.session)}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          textarea()?.focus({ preventScroll: true })
        }
      }}
    >
      <DraftAttachments items={attachments()} onRetry={retryFile} onRemove={removeFile} />
      <div class={styles.textareaWrapper}>
        <TextareaField
          ref={(el) => (textareaEl = el)}
          class={styles.textareaField}
          controlClass={styles.fieldControl}
          inputClass={clsx(
            styles.textarea,
            recording() && isMobile() && styles.textareaHidden
          )}
          placeholder={t('chatInputPlaceholderChat')}
          rows={isMobile() ? 1 : 2}
          minRows={isMobile() ? 1 : 2}
          maxRows={12}
          disabled={importingHistory()}
          value={text()}
          onInput={(value) => setText(value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
              event.preventDefault()
              send()
            }
          }}
        />
        <Show when={recording() && isMobile()}>
          <Spectrum getAnalyser={voice.getAnalyser} />
        </Show>
      </div>
      <div class={styles.functionRow}>
        {/* 深度思考 / 智能搜索开关，tooltip 在按钮上方 */}
        <div ref={togglesRef} class={styles.toggles}>
          <Tooltip content={t('deactivatedThinkTooltip')}>
            <Button
              variant="plain"
              class={clsx(styles.toggle, thinking() && styles.selected)}
              aria-label={t('thinkingSwitch')}
              aria-pressed={thinking()}
              onClick={() => setThinking(!thinking())}
            >
              <Icon name="spark" size={14} />
              <span class={styles.toggleLabel}>{t('thinkingSwitch')}</span>
            </Button>
          </Tooltip>
          <Tooltip content={t('deactivatedSearchTooltip')}>
            <Button
              variant="plain"
              class={clsx(styles.toggle, search() && styles.selected)}
              aria-label={t('search')}
              aria-pressed={search()}
              onClick={() => setSearch(!search())}
            >
              <Icon name="globe" size={14} />
              <span class={styles.toggleLabel}>{t('search')}</span>
            </Button>
          </Tooltip>
        </div>
        <div class={styles.right}>
          <VoiceButton
            status={voice.status()}
            disabled={!voice.available}
            seconds={voice.seconds()}
            onClick={() => {
              if (
                voice.status() !== 'idle' ||
                (!useChatStore.getState().importingHistory && ensureApiKey())
              ) {
                void voice.toggle()
              }
            }}
          />
          <Tooltip content={t('uploadFile')}>
            <Button
              variant="plain"
              class={styles.attachButton}
              aria-label={t('uploadFile')}
              disabled={importingHistory()}
              onClick={() => ensureApiKey() && fileInputRef?.click()}
            >
              <Icon name="attach" size={16} />
            </Button>
          </Tooltip>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            accept={ACCEPT}
            onChange={(event) => {
              acceptFiles(Array.from(event.currentTarget.files ?? []))
              event.currentTarget.value = ''
            }}
          />
          <Show
            when={streaming() && props.sessionId}
            fallback={
              <Button
                variant="primary"
                size="sm"
                class={clsx(styles.sendButton, !canSend() && styles.disabled)}
                aria-label={t('send')}
                aria-disabled={!canSend()}
                onClick={send}
              >
                <Icon name="send" size={16} />
              </Button>
            }
          >
            <Button
              variant="primary"
              size="sm"
              class={styles.sendButton}
              aria-label={t('chatInputStopButtonTooltip')}
              onClick={() => {
                stopReadAloud()
                if (props.sessionId) {
                  stopReply(props.sessionId)
                }
              }}
            >
              <Icon name="stop" size={16} />
            </Button>
          </Show>
        </div>
      </div>
      <Show when={drop.dragging()}>
        <DragMask />
      </Show>
    </div>
  )
}