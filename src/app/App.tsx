import { Button } from 'ew-solid-ui'
import { Show, createEffect, onCleanup, onMount } from 'solid-js'
import { useTranslate } from '../i18n/index'
import { onUploadNotice } from '../services/attachments'
import {
  bindChatPersistence,
  initChat,
  retrySaveSessions,
  selectSession,
  useChatStore,
} from '../services/chat/store'
import { stopReadAloud } from '../services/speech/readAloud'
import { showToast } from '../utils/toast'
import { SearchPanel } from '../components/search/SearchPanel'
import { closeSearchPanel } from '../components/search/searchPanelState'
import { MobileHeader } from '../components/session/MobileHeader'
import { SessionView } from '../components/session/SessionView'
import { Welcome } from '../components/session/Welcome'
import { ensureApiKey } from '../components/settings/settingsDialogState'
import { SettingsDialog } from '../components/settings/SettingsDialog'
import { CollapsedSider } from '../components/sider/CollapsedSider'
import { closeMobileSider } from '../components/sider/mobileSiderState'
import { MobileSider, Sider } from '../components/sider/Sider'
import { useSettings } from '../services/settings'
import { useIsMobile, useMobileViewport, usePreventPageScroll } from './viewport'
import styles from './App.module.css'

export const App = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const locale = () => useSettings.state.locale
  // 移动端侧边栏以独立抽屉管理开合状态
  const siderCollapsed = () => useSettings.state.siderCollapsed && !isMobile()
  const ready = () => useChatStore.state.ready
  const initError = () => useChatStore.state.initError
  const saveError = () => Object.values(useChatStore.state.sessionSaveErrors).some(Boolean)
  const session = () => {
    const state = useChatStore.state
    return state.activeId !== null && Object.hasOwn(state.sessionCache, state.activeId)
      ? state.sessionCache[state.activeId]
      : undefined
  }
  const sessionLoadError = () => {
    const state = useChatStore.state
    return state.activeId === null ? false : state.sessionLoadErrors[state.activeId] === true
  }
  const frameRef = useMobileViewport(isMobile)
  const streaming = () => {
    const state = useChatStore.state
    return state.activeId === null ? false : Object.hasOwn(state.streaming, state.activeId)
  }
  const activeId = () => useChatStore.state.activeId

  usePreventPageScroll(isMobile)

  createEffect(() => {
    document.documentElement.lang = locale()
  })

  onMount(() => {
    // 文件数、存储空间达到上限时，附件上只显示「上传失败」，原因用 toast 说明
    const dispose = onUploadNotice((notice) => showToast(notice))
    onCleanup(dispose)
    bindChatPersistence()
    void initChat()
    // 首次打开先在设置里输入 API Key
    ensureApiKey()
  })

  // 搜索结果面板只属于当前会话
  createEffect(() => {
    activeId()
    closeSearchPanel()
  })
  // 切换会话时停止朗读
  createEffect(() => {
    activeId()
    stopReadAloud()
  })
  // 移动端选中会话、切换布局后收起抽屉
  createEffect(() => {
    activeId()
    isMobile()
    closeMobileSider()
  })

  return (
    <>
      <div ref={frameRef} class={styles.frame}>
        <Show when={isMobile()} fallback={<Show when={!siderCollapsed()}><Sider /></Show>}>
          <MobileSider />
        </Show>
        <main class={styles.main}>
          <Show when={saveError()}>
            <div class={styles.saveError} role="alert">
              <span>{t('sessionSaveFailed')}</span>
              <Button
                variant="default"
                size="md"
                disabled={useChatStore.state.importingHistory}
                onClick={retrySaveSessions}
              >
                {t('retry')}
              </Button>
            </div>
          </Show>
          <div class={styles.content}>
            <Show when={siderCollapsed()}>
              <CollapsedSider />
            </Show>
            <Show
              when={ready() && (activeId() === null || session())}
              fallback={
                <div class={styles.loadingView}>
                  <Show when={isMobile()}>
                    <MobileHeader />
                  </Show>
                  <div class={styles.loadingState} role="status" aria-live="polite">
                    <span>
                      {!ready()
                        ? initError()
                          ? t('sessionListLoadFailed')
                          : t('sessionLoading')
                        : sessionLoadError()
                          ? t('sessionLoadFailed')
                          : t('sessionLoading')}
                    </span>
                    <Show when={!ready() ? initError() : sessionLoadError()}>
                      <Button
                        variant="default"
                        size="md"
                        onClick={() => {
                          if (!ready()) {
                            void initChat()
                          } else {
                            const id = activeId()
                            if (id !== null) {
                              selectSession(id)
                            }
                          }
                        }}
                      >
                        {t('retry')}
                      </Button>
                    </Show>
                  </div>
                </div>
              }
            >
              <Show when={session()} fallback={<Welcome />}>
                {(current) => (
                  <SessionView session={current()} streaming={streaming()} siderCollapsed={siderCollapsed()} />
                )}
              </Show>
            </Show>
          </div>
        </main>
        <SearchPanel />
      </div>
      <SettingsDialog />
    </>
  )
}