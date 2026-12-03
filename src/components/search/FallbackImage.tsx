import { createSignal, Show, type JSX } from 'solid-js'

/**
 * 带加载兜底的图片：loading 骨架占位 → 成功显示 → 失败展示 fallback 内容。
 * 只提供三态行为，视觉全部由调用方类名决定。
 */
export const FallbackImage = (props: {
  src: string
  fallback: JSX.Element
  className: string
  imgClassName: string
  skeletonClassName: string
  fallbackClassName: string
  style?: JSX.CSSProperties
}) => {
  const [loadResult, setLoadResult] = createSignal<'loading' | 'error' | 'loaded'>(
    props.src ? 'loading' : 'error'
  )
  return (
    <div class={props.className} style={props.style}>
      <Show when={loadResult() !== 'error'}>
        <img
          src={props.src}
          alt=""
          onLoad={() => setLoadResult('loaded')}
          onError={() => setLoadResult('error')}
          style={{ display: loadResult() === 'loaded' ? 'block' : 'none' }}
          class={props.imgClassName}
        />
      </Show>
      <Show when={loadResult() === 'error'}>
        <div class={props.fallbackClassName}>{props.fallback}</div>
      </Show>
      <Show when={loadResult() === 'loading'}>
        <div class={props.skeletonClassName} />
      </Show>
    </div>
  )
}