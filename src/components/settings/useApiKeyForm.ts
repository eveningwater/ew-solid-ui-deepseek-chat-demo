import { createMemo, createSignal } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { ApiError, verifyApiKey } from '../../services/api/client'
import { classifyApiError } from '../../services/api/errors'
import { setApiKey } from '../../services/settings'

/** 输入 API Key 后先用 GET /models 校验，通过才保存 */
export const useApiKeyForm = (onSaved?: () => void) => {
  const t = useTranslate()
  const [value, setValue] = createSignal('')
  const [verifying, setVerifying] = createSignal(false)
  const [failure, setFailure] = createSignal<{ cause: unknown } | null>(null)
  const error = createMemo(() => {
    const failed = failure()
    if (failed === null) {
      return null
    }
    const cause = failed.cause
    return classifyApiError(cause) === 'unauthorized'
      ? t('apiKeyInvalid')
      : classifyApiError(cause) === 'network'
        ? t('commonNetworkErrorToast')
        : t('apiKeyVerificationFailed', {
            message:
              cause instanceof ApiError && cause.localMessage
                ? t(cause.localMessage.key, cause.localMessage.params)
                : cause instanceof Error
                  ? cause.message
                  : String(cause),
          })
  })

  const submit = async () => {
    const apiKey = value().trim()
    if (!apiKey || verifying()) {
      return
    }
    setVerifying(true)
    setFailure(null)
    try {
      await verifyApiKey(apiKey)
      setApiKey(apiKey)
      setValue('')
      onSaved?.()
    } catch (e) {
      setFailure({ cause: e })
    } finally {
      setVerifying(false)
    }
  }

  return { value, setValue, verifying, error, submit }
}