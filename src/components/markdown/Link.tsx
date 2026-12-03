import type { JSX } from 'solid-js'

const sanitizeUrl = (url: string) => {
  if (url && !url.match(/^[a-zA-Z]+:\/\//) && !url.startsWith('mailto:')) {
    url = `https://${url}`
  }

  try {
    const parsedUrl = new URL(url)
    if (['http:', 'https:', 'mailto:'].includes(parsedUrl.protocol)) {
      return parsedUrl.toString()
    }
    return undefined
  } catch {
    return undefined
  }
}

export const Link = (props: { href: string; title?: string; children: JSX.Element }) => {
  if (props.href.startsWith('#') || props.href.startsWith('mailto:')) {
    return <>{props.children}</>
  }
  return (
    <a href={sanitizeUrl(props.href)} title={props.title} target="_blank" rel="noreferrer">
      {props.children}
    </a>
  )
}

/** Markdown 图片显示为指向图片地址的链接 */
export const ImageAsLink = (props: { src: string; alt?: string; title?: string }) => {
  const url = sanitizeUrl(props.src)
  return (
    <a href={url} title={props.title ?? props.alt ?? ''} target="_blank" rel="noreferrer">
      {url}
    </a>
  )
}