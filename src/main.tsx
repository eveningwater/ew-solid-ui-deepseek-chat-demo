import { render } from 'solid-js/web'
import { Toasts } from 'ew-solid-ui'
// 样式先于业务组件加载，组件内的 CSS Module 才能覆盖组件库默认样式
import 'ew-solid-ui/styles.css'
import './app/theme.css'
import './app/global.css'
import { App } from './app/App'
import { setupTheme } from './app/theme'
import { ensureKatex } from './services/markdown/katex'

ensureKatex()
setupTheme()

render(
  () => (
    <>
      <App />
      <Toasts />
    </>
  ),
  document.getElementById('root') as HTMLElement
)