import clsx from 'clsx'
import { Button, Icon, Modal, Tooltip } from 'ew-solid-ui'
import { For, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { groupSessions } from '../../services/chat/sessionGroups'
import { newChat, removeSession, useChatStore } from '../../services/chat/store'
import type { SessionSummary } from '../../services/chat/types'
import { setSiderCollapsed } from '../../services/settings'
import { openSettings } from '../settings/settingsDialogState'
import { closeMobileSider, mobileSiderState } from './mobileSiderState'
import { SessionItem } from './SessionItem'
import styles from './Sider.module.css'
import { showToast } from '../../utils/toast'

/** 展开的侧边栏：名称与收起按钮、开启新对话、按时间分组的会话列表、底部设置；移动端放在抽屉里，收起按钮关闭抽屉 */
export const Sider = (props: { mobile?: boolean }) => {
  const t = useTranslate()
  const sessions = () => useChatStore.state.sessions
  const activeId = () => useChatStore.state.activeId
  const [now, setNow] = createSignal(Date.now())
  const groups = createMemo(() => groupSessions(sessions(), now(), t))
  const [deleting, setDeleting] = createSignal<SessionSummary | null>(null)
  const [deletePending, setDeletePending] = createSignal(false)

  onMount(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      clearTimeout(timer)
      const time = Date.now()
      setNow(time)
      const midnight = new Date(time).setHours(24, 0, 0, 0)
      timer = setTimeout(refresh, midnight - time)
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }
    refresh()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', refresh)
    onCleanup(() => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', refresh)
    })
  })

  return (
    <div class={clsx(styles.sider, props.mobile && styles.mobile)}>
      <div class={styles.top}>
        <div class={styles.appName}>{t('appName')}</div>
        <Tooltip content={t('collapseSiderbarButton')} placement="bottom">
          <Button
            variant="plain"
            class={styles.iconButton}
            aria-label={t('collapseSiderbarButton')}
            onClick={() => (props.mobile ? closeMobileSider() : setSiderCollapsed(true))}
          >
            <Icon name="menu" size={16} />
          </Button>
        </Tooltip>
      </div>
      <Button
        variant="plain"
        class={styles.newChat}
        onClick={() => {
          newChat()
          closeMobileSider()
        }}
      >
        <span class={styles.newChatIcon}>
          <Icon name="plus" size={16} />
        </span>
        {t('newChat')}
      </Button>
      <div class={styles.listWrap}>
        <div class={styles.list}>
          <For each={groups()}>
            {(group) => (
              <div class={styles.section}>
                <div class={styles.sectionHeader}>{group.label}</div>
                <For each={group.sessions}>
                  {(session) => (
                    <SessionItem
                      session={session}
                      active={session.id === activeId()}
                      onDelete={() => setDeleting(session)}
                    />
                  )}
                </For>
              </div>
            )}
          </For>
        </div>
      </div>
      <div class={styles.bottom}>
        <Button
          variant="plain"
          class={styles.settings}
          href="https://github.com/eveningwater/ew-solid-ui-deepseek-chat-demo"
          target="_blank"
          rel="noreferrer noopener"
        >
          <span class={styles.settingsIcon}>
            <Icon name="github" size={16} />
          </span>
          <span class={styles.settingsLabel}>{t('githubRepository')}</span>
        </Button>
        <Button
          variant="plain"
          class={styles.settings}
          onClick={() => openSettings('general')}
        >
          <span class={styles.settingsIcon}>
            <Icon name="settings" size={16} />
          </span>
          <span class={styles.settingsLabel}>{t('settings')}</span>
        </Button>
      </div>
      <Modal
        open={deleting() !== null}
        title={t('deleteSessionModalContentTitle')}
        onClose={() => {
          if (!deletePending()) {
            setDeleting(null)
          }
        }}
        footer={
          <>
            <Button variant="default" size="md" disabled={deletePending()} onClick={() => setDeleting(null)}>
              {t('cancel')}
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={deletePending()}
              onClick={async () => {
                const target = deleting()
                if (!target) {
                  return
                }
                setDeletePending(true)
                try {
                  if (await removeSession(target.id)) {
                    setDeleting(null)
                  } else {
                    showToast({ key: 'sessionDeleteFailed', type: 'error' })
                  }
                } finally {
                  setDeletePending(false)
                }
              }}
            >
              {t('delete')}
            </Button>
          </>
        }
      >
        {t('deleteSessionWithFilesDescription')}
      </Modal>
    </div>
  )
}

/** 移动端抽屉：浮在页面上方，点空白区域关闭。 */
export const MobileSider = () => (
  <Show when={mobileSiderState().open}>
    <>
      <div class={styles.drawerMask} onClick={closeMobileSider} />
      <div class={styles.drawer}>
        <Sider mobile />
      </div>
    </>
  </Show>
)