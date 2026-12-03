import { createMemoryStore } from 'ew-solid-ui/headless'

/** 移动端侧边栏抽屉：顶栏菜单按钮打开，点遮罩、切换会话或开启新对话后关闭 */
export const useMobileSider = createMemoryStore({ open: false })

export const mobileSiderState = () => useMobileSider.state

export const openMobileSider = () => useMobileSider.setState({ open: true })

export const closeMobileSider = () => useMobileSider.setState({ open: false })