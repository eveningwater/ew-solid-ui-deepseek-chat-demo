import { toast } from 'ew-solid-ui'
import { translate, type LinkedMessage, type TranslationMessage } from '../i18n/index'

/** 把带翻译参数的提示（或已翻译的字符串）转成纯文本 toast */
export const showToast = (
  message: string | (TranslationMessage & { type?: 'error'; link?: LinkedMessage['link'] })
) => {
  if (typeof message === 'string') {
    toast.error(message)
    return
  }
  let text = translate(message.key, message.params)
  if (message.link) {
    text += ` ${translate(message.link.key)}: ${message.link.href}`
  }
  if (message.type === 'error') {
    toast.error(text)
  } else {
    toast.info(text)
  }
}