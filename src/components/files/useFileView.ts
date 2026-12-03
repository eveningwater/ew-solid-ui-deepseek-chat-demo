import { createEffect, createSignal, onCleanup } from 'solid-js'
import { getFileViewType, isImage } from '../../services/attachments'
import { loadFile } from '../../services/chat/db'

const createViewUrl = (original: Blob, type: string) => {
  const blob = original.slice(0, original.size, type || 'application/octet-stream')
  if (type !== 'image/svg+xml') {
    return URL.createObjectURL(blob)
  }
  // SVG 缩略图用 data: 地址，单独打开图片时也与应用隔离。
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export type FileLink = {
  href: string
  target?: string
  rel?: string
  download?: string
}

/** 草稿传 File，已发送的附件传 IndexedDB 原件 ID。 */
export const useFileView = (source: () => File | string, name: () => string) => {
  const type = () => getFileViewType(name())
  const [state, setState] = createSignal<{ source: File | string; type: string; url: string | null }>()

  createEffect(() => {
    const current = source()
    const currentType = type()
    let active = true
    const original = typeof current === 'string' ? loadFile(current) : Promise.resolve(current)
    const pending = original
      .then((blob) => (active && blob ? createViewUrl(blob, currentType) : null))
      .catch(() => null)
    void pending.then((url) => {
      if (active) {
        setState({ source: current, type: currentType, url })
      }
    })
    onCleanup(() => {
      active = false
      void pending.then((url) => {
        if (url?.startsWith('blob:')) {
          URL.revokeObjectURL(url)
        }
      })
    })
  })

  const url = () => {
    const current = state()
    return current?.source === source() && current.type === type() ? current.url : undefined
  }
  const image = () => isImage(type())
  const link = (): FileLink | undefined => {
    const current = url()
    if (!current) {
      return undefined
    }
    const openInTab = type() === 'application/pdf' || (image() && type() !== 'image/svg+xml')
    return openInTab
      ? { href: current, target: '_blank', rel: 'noreferrer' }
      : { href: current, download: name() }
  }
  return { url, image, link, type }
}