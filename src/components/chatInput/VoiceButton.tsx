import { Button, Icon, Tooltip } from 'ew-solid-ui'
import { Show } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import type { VoiceInputStatus } from 'ew-solid-ui/headless'
import styles from './VoiceButton.module.css'

/**
 * 语音输入按钮。
 * 录音中为两层圆：外层半透明光圈 + 内层实心品牌色；
 * 外层先展开、内层随后放大，之后外层按固定节奏呼吸，与音量无关。
 * 按钮左侧显示「录音中 Ns」，窄屏不展示读秒。
 */
export const VoiceButton = (props: {
  status: VoiceInputStatus
  /** 非安全上下文中按钮置灰，tooltip 提示录音需要 HTTPS */
  disabled?: boolean
  /** 本次录音已录秒数，录音中显示在按钮左侧 */
  seconds: number
  onClick: () => void
}) => {
  const t = useTranslate()
  const recording = () => props.status === 'recording'
  const label = () =>
    props.disabled
      ? t('voiceInputRequiresHttps')
      : recording()
        ? t('voiceInputStop')
        : props.status === 'transcribing'
          ? t('voiceInputCancel')
          : t('voiceInput')

  return (
    <>
      <Show when={recording()}>
        <span class={styles.timer}>{t('voiceInputTimer', { seconds: props.seconds })}</span>
      </Show>
      <Tooltip content={label()}>
        <Button
          variant="plain"
          class={[styles.button, recording() && styles.recording, props.disabled && styles.disabled]
            .filter(Boolean)
            .join(' ')}
          aria-label={label()}
          aria-pressed={recording()}
          aria-disabled={props.disabled}
          onClick={() => {
            if (!props.disabled) {
              props.onClick()
            }
          }}
        >
          {recording() ? (
            <span class={styles.active}>
              <span class={styles.halo} />
              <span class={styles.core} />
              <span class={styles.outline}>
                <Icon name="mic" size={16} />
              </span>
              <span class={styles.glyph}>
                <Icon name="mic" size={16} strokeWidth={2.4} />
              </span>
            </span>
          ) : props.status === 'transcribing' ? (
            <span class={styles.loading} />
          ) : (
            <Icon name="mic" size={16} />
          )}
        </Button>
      </Tooltip>
    </>
  )
}