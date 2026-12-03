import { Button, Icon } from 'ew-solid-ui'
import { useCopy } from 'ew-solid-ui/headless'
import { useTranslate } from '../../i18n/index'
import { showToast } from '../../utils/toast'

/** 复制成功后图标换成对勾 1 秒，期间再次点击不重复复制 */
export const CopyButton = (props: { text: string }) => {
  const t = useTranslate()
  const { copied, copy } = useCopy({ duration: 1000 })

  return (
    <Button
      variant="text"
      size="sm"
      aria-label={t('copy')}
      onClick={async () => {
        if (copied()) {
          return
        }
        if (!(await copy(props.text))) {
          showToast({ key: 'copyFailed' })
        }
      }}
    >
      <Icon name={copied() ? 'check' : 'copy'} size={16} />
    </Button>
  )
}