import { Button, Icon } from 'ew-solid-ui'
import { useTranslate } from '../../i18n/index'
import {
  describeReadAloudError,
  readAloud,
  toggleReadAloud,
} from '../../services/speech/readAloud'
import { showToast } from '../../utils/toast'
import { ReadingBars } from './ReadingBars'

/** 朗读按钮：未朗读时点击开始，加载中或朗读中点击停止；正文原样提交，由服务端过滤 markdown */
export const ReadAloudButton = (props: { messageId: string; text: string }) => {
  const t = useTranslate()
  const status = () => {
    const state = readAloud()
    return state.messageId === props.messageId ? state.status : 'idle'
  }
  return (
    <Button
      variant="text"
      size="sm"
      aria-label={status() === 'idle' ? t('ttsPlay') : t('ttsStop')}
      onClick={() =>
        toggleReadAloud(props.messageId, props.text, (error) => showToast(describeReadAloudError(error)))
      }
    >
      {status() === 'idle' ? (
        <Icon name="play" size={16} />
      ) : (
        <ReadingBars mode={status() === 'loading' ? 'loading' : 'playing'} />
      )}
    </Button>
  )
}