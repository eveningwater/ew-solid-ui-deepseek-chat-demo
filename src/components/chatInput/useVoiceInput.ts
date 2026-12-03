import { createEffect, createSignal, onCleanup } from 'solid-js'
import type { TranslationMessage } from '../../i18n/index'
import { transcribe } from '../../services/api/speech'
import { startRecording, type Recording } from '../../services/speech/recorder'
import { useSettings } from '../../services/settings'
import { showToast } from '../../utils/toast'

export type VoiceInputStatus = 'idle' | 'recording' | 'transcribing'

/**
 * 录音依赖 getUserMedia，只在安全上下文可用（HTTPS、localhost、file://）。
 * 普通 HTTP 页面上直接禁用入口，避免点击后必然失败。
 */
const AVAILABLE = typeof window === 'undefined' || window.isSecureContext

const describeRecordingError = (error: unknown): TranslationMessage => {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return { key: 'voiceInputPermissionDenied' }
    }
    if (error.name === 'NotFoundError') {
      return { key: 'voiceInputNoDevice' }
    }
  }
  return { key: 'voiceInputFailed' }
}

/**
 * 语音输入（oneshot）：点击开始录音，再次点击结束并转写，结果交给 onText 填入输入框。
 * 转写中再次点击取消。录满 120 秒自动结束。
 */
export const useVoiceInput = (onText: (text: string) => void) => {
  const [status, setStatus] = createSignal<VoiceInputStatus>('idle')
  /** 本次录音已录秒数，只在录音中递增 */
  const [seconds, setSeconds] = createSignal(0)
  let recording: Recording | null = null
  let controller: AbortController | null = null
  let operation = 0

  const cancelOperation = () => {
    operation++
    recording?.cancel()
    recording = null
    controller?.abort()
    controller = null
  }

  const cancel = () => {
    cancelOperation()
    setStatus('idle')
  }

  const finish = async () => {
    const current = recording
    if (!current) {
      // 仍在等待麦克风授权时也允许取消；迟到的录音对象会立即释放。
      cancel()
      return
    }
    const currentOperation = operation
    recording = null
    let nextController: AbortController | null = null
    try {
      let audio: Blob | null
      try {
        audio = await current.stop()
      } finally {
        current.cancel()
      }
      if (operation !== currentOperation || !audio) {
        return
      }
      nextController = new AbortController()
      controller = nextController
      setStatus('transcribing')
      const text = await transcribe(useSettings.getState().apiKey ?? '', audio, nextController.signal)
      if (nextController.signal.aborted || operation !== currentOperation) {
        return
      }
      if (text.trim()) {
        onText(text.trim())
      } else {
        showToast({ key: 'voiceInputEmpty' })
      }
    } catch {
      if (operation === currentOperation && !nextController?.signal.aborted) {
        showToast({ key: 'voiceInputFailed' })
      }
    } finally {
      if (operation === currentOperation) {
        controller = null
        setStatus('idle')
      }
    }
  }

  const toggle = async () => {
    if (!AVAILABLE) {
      return
    }
    if (status() === 'recording') {
      await finish()
      return
    }
    if (status() === 'transcribing') {
      cancel()
      return
    }
    const currentOperation = ++operation
    setStatus('recording')
    try {
      const nextRecording = await startRecording(() => {
        if (operation === currentOperation) {
          showToast({ key: 'voiceInputLimitReached' })
          void finish()
        }
      })
      if (operation !== currentOperation) {
        nextRecording.cancel()
        return
      }
      recording = nextRecording
    } catch (error) {
      if (operation === currentOperation) {
        setStatus('idle')
        showToast(describeRecordingError(error))
      }
    }
  }

  createEffect(() => {
    if (status() !== 'recording') {
      return
    }
    const startedAt = Date.now()
    setSeconds(0)
    // 半秒刷新一次，让显示的秒数与实际录音时长保持一致
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1000))
    }, 500)
    onCleanup(() => clearInterval(timer))
  })

  onCleanup(cancelOperation)

  /** 当前录音的频谱分析节点，未录音时为 null */
  const getAnalyser = () => recording?.analyser ?? null

  return { status, seconds, getAnalyser, toggle, cancel, available: AVAILABLE }
}