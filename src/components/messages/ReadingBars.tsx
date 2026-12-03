import { For, createSignal, onCleanup, onMount, type JSX } from 'solid-js'

import styles from './ReadingBars.module.css'

/** 条宽 2、间距 2，总宽 14 在 16 视口内居中 */
const BAR_XS = [1, 5, 9, 13]

/** 相邻条相位滞后 0.25 周期（0.4s），波从左往右传；begin 相对常驻时间容器解析，差值定错峰 */
const WAVE_BEGINS = ['0s', '-1.2s', '-0.8s', '-0.4s']

/** reduced-motion 的静态帧（换算到 4–14 档） */
const STATIC_PLAYING_HEIGHTS = [7, 14, 4, 10]

/** ease-in-out 的 cubic-bezier */
const EASE_IN_OUT = '0.42 0 0.58 1'

/** loading 扫光蒙层逐条一份高斯 keyframes（峰对齐条的几何位置），见 module.css */
const SWEEP_CLASSES = [styles.sweep1, styles.sweep2, styles.sweep3, styles.sweep4]

export const ReadingBars = (props: { mode: 'loading' | 'playing' }): JSX.Element => {
  const reducedMotion = usePrefersReducedMotion()
  const playing = () => props.mode === 'playing'
  let svgRef: SVGSVGElement | undefined

  onMount(() => {
    // 显式启动 SMIL 时间轴，支持容器初始处于暂停状态的 WebKit。
    svgRef?.unpauseAnimations()
  })

  return (
    <svg
      ref={svgRef}
      class={[styles.bars, playing() ? styles.playing : styles.loading].join(' ')}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <For each={BAR_XS}>
        {(x, index) => {
          const height = () => (playing() ? (reducedMotion() ? STATIC_PLAYING_HEIGHTS[index()] : 14) : 4)
          const y = () => (16 - height()) / 2
          return (
            <>
              <rect class={styles.bar} x={x} y={y()} width={2} height={height()} rx={1}>
                {playing() && !reducedMotion() ? (
                  <>
                    <animate
                      attributeName="height"
                      values="14;4;14"
                      keyTimes="0;0.5;1"
                      calcMode="spline"
                      keySplines={`${EASE_IN_OUT};${EASE_IN_OUT}`}
                      dur="1.6s"
                      begin={WAVE_BEGINS[index()]}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="y"
                      values="1;6;1"
                      keyTimes="0;0.5;1"
                      calcMode="spline"
                      keySplines={`${EASE_IN_OUT};${EASE_IN_OUT}`}
                      dur="1.6s"
                      begin={WAVE_BEGINS[index()]}
                      repeatCount="indefinite"
                    />
                  </>
                ) : null}
              </rect>
              {!playing() ? (
                <rect
                  class={[styles.sweep, SWEEP_CLASSES[index()]].join(' ')}
                  x={x}
                  y={y()}
                  width={2}
                  height={height()}
                  rx={1}
                />
              ) : null}
            </>
          )
        }}
      </For>
    </svg>
  )
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

const usePrefersReducedMotion = () => {
  const queryList = window.matchMedia(REDUCED_MOTION_QUERY)
  const [reduced, setReduced] = createSignal(queryList.matches)
  const listener = (event: MediaQueryListEvent) => setReduced(event.matches)
  // addListener 支持 iOS 12 的 MediaQueryList。
  queryList.addListener(listener)
  onCleanup(() => queryList.removeListener(listener))
  return reduced
}