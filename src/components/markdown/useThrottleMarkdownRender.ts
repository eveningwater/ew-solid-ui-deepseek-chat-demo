import { createEffect, createMemo, createSignal, type Accessor } from 'solid-js'

/** 两次更新的最长间隔 */
const MAX_WAIT = 2000
/** 上次渲染耗时的倍数，过了这段时间才允许下次更新 */
const TIME_CONSUMING_RATE = 2

/**
 * 流式过程中按渲染耗时节流 Markdown 内容的更新：
 * 更新输出时记录开始时间，提交后按耗时 × TIME_CONSUMING_RATE（不超过 MAX_WAIT）
 * 算出下次允许更新的时间点；新内容在到期时更新，连续输入合并为最新内容。
 * 关闭节流时直接返回最新内容。
 */
export const useThrottleMarkdownRender = (content: Accessor<string>, enable: Accessor<boolean>) => {
  // 首次渲染从挂载时开始计时
  const start = { current: performance.now() }
  const updatableAt = { current: 0 }
  const [output, setOutput] = createSignal(content())

  createEffect(() => {
    // 输出变化后重新计算下次可更新时间
    output()
    const now = performance.now()
    updatableAt.current = now + Math.min(MAX_WAIT, (now - start.current) * TIME_CONSUMING_RATE)
  })

  createEffect(() => {
    if (!enable()) {
      return
    }
    const next = content()
    const update = () => {
      start.current = performance.now()
      setOutput(next)
    }
    const delay = updatableAt.current - performance.now()
    if (delay <= 0) {
      update()
      return
    }
    const timer = setTimeout(update, delay)
    return () => clearTimeout(timer)
  })

  return createMemo(() => (enable() ? output() : content()))
}