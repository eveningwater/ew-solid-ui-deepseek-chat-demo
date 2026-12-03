import clsx from 'clsx'
import { Button, Icon, Modal, Select } from 'ew-solid-ui'
import { For, Show, createSignal, type JSX } from 'solid-js'
import { useIsMobile } from '../../app/viewport'
import { useTranslate, type TranslationKey, type TranslationMessage } from '../../i18n/index'
import {
  BackupError,
  clearHistory,
  exportHistory,
  importHistory,
} from '../../services/chat/backup'
import { useChatStore } from '../../services/chat/store'
import { getRegionName, provinces, regionCodes } from '../../services/location'
import {
  isChineseBrowser,
  setLocale,
  setLocation,
  setThemePreference,
  setTtsVoice,
  useSettings,
  type ThemePreference,
} from '../../services/settings'
import { showToast } from '../../utils/toast'
import { ApiKeyConfirm, ApiKeyField, useApiKeyEditor } from './ApiKeyField'
import { closeSettings, settingsDialogState, useSettingsDialog } from './settingsDialogState'
import styles from './Settings.module.css'

/**
 * 设置弹窗：分「通用设置」（主题、语言、朗读音色、位置）与「数据管理」（API Key、导入、导出、删除）。
 * 桌面端为居中弹窗、左侧导航；移动端为底部弹层、导航横排在内容上方
 */
export const SettingsDialog = () => {
  const historyImport = useHistoryImport()
  return (
    <Show when={settingsDialogState().open}>
      <SettingsContent historyImport={historyImport} />
    </Show>
  )
}

const sections: { value: 'general' | 'data'; label: TranslationKey; icon: () => JSX.Element }[] = [
  {
    value: 'general',
    label: 'settingDialogAsideGeneralOptionLabel',
    icon: () => <Icon name="settings" size={16} />,
  },
  {
    value: 'data',
    label: 'settingDialogAsideDataOptionLabel',
    icon: () => <Icon name="database" size={16} />,
  },
]

const SettingsContent = (props: { historyImport: ReturnType<typeof useHistoryImport> }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  // 打开时按调用方指定的分组选中，之后在弹窗内切换
  const [section, setSection] = createSignal(useSettingsDialog.getState().section)
  // 切换分组不丢失正在输入的 API Key
  const apiKeyEditor = useApiKeyEditor()
  const historyDelete = useHistoryDelete()
  const replacingHistory = () => useChatStore.state.importingHistory
  const historyBusy = () =>
    props.historyImport.busy() || historyDelete.busy() || replacingHistory()

  return (
    <>
      <Modal
        open
        title={t('settings')}
        class={styles.dialog}
        onClose={() => {
          if (!historyDelete.busy()) {
            props.historyImport.dismiss()
            closeSettings()
          }
        }}
      >
        <div class={styles.dialogMain}>
          <div role="tablist" class={styles.navigation}>
            <For each={sections}>
              {(item) => (
                <Button
                  variant="text"
                  role="tab"
                  aria-selected={section() === item.value}
                  class={clsx(styles.navItem, section() === item.value && styles.navItemActive)}
                  onClick={() => setSection(item.value)}
                >
                  {item.icon()}
                  {t(item.label)}
                </Button>
              )}
            </For>
          </div>
          <div role="tabpanel" class={styles.content}>
            <Show
              when={section() === 'general'}
              fallback={
                <>
                  <ApiKeyField editor={apiKeyEditor} />
                  <ImportHistory historyImport={props.historyImport} disabled={historyBusy()} />
                  <ExportHistory disabled={historyBusy()} />
                  <SettingCell
                    label={t('deleteAllSessions')}
                    status={null}
                    action={
                      <Button
                        variant="default"
                        size="md"
                        class={clsx(styles.cellButton, styles.dangerOutline)}
                        disabled={historyBusy()}
                        onClick={historyDelete.open}
                      >
                        {t('delete')}
                      </Button>
                    }
                  />
                  <Show when={isMobile()}>
                    <ApiKeyConfirm editor={apiKeyEditor} />
                  </Show>
                </>
              }
            >
              <ThemeSetting />
              <LocaleSetting />
              <TtsVoiceSetting />
              <LocationSetting />
            </Show>
          </div>
        </div>
      </Modal>
      <Show when={props.historyImport.file()}>
        <ImportConfirm historyImport={props.historyImport} />
      </Show>
      <Show when={historyDelete.opened()}>
        <DeleteAllConfirm historyDelete={historyDelete} />
      </Show>
    </>
  )
}

/** 删除确认保留在设置之上；失败可重试，成功只关闭确认弹窗。 */
const DeleteAllConfirm = (props: { historyDelete: ReturnType<typeof useHistoryDelete> }) => {
  const t = useTranslate()
  return (
    <Modal
      open
      title={t('deleteAllSessionsModalTitle')}
      class={styles.deleteConfirm}
      onClose={props.historyDelete.cancel}
      footer={
        <div class={styles.deleteActions} aria-busy={props.historyDelete.busy()}>
          <Button
            variant="default"
            disabled={props.historyDelete.busy()}
            onClick={props.historyDelete.cancel}
          >
            {t('cancel')}
          </Button>
          <Button
            variant="default"
            disabled={props.historyDelete.busy()}
            onClick={() => void props.historyDelete.confirm()}
            class={styles.dangerOutline}
          >
            {t(props.historyDelete.busy() ? 'historyDeleting' : 'deleteAllSessions')}
          </Button>
        </div>
      }
    >
      {t('deleteAllSessionsModalDescription')}
    </Modal>
  )
}

const useHistoryDelete = () => {
  const [opened, setOpened] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  let deleting = false

  const confirm = async () => {
    if (deleting) {
      return
    }
    deleting = true
    setBusy(true)
    try {
      await clearHistory()
      setOpened(false)
      showToast({ key: 'historyDeleted' })
    } catch {
      showToast({ key: 'historyDeleteFailed', type: 'error' })
    } finally {
      deleting = false
      setBusy(false)
    }
  }

  return {
    opened,
    busy,
    open: () => setOpened(true),
    cancel: () => {
      if (!deleting) {
        setOpened(false)
      }
    },
    confirm,
  }
}

const LocationSetting = () => {
  const t = useTranslate()
  const locale = () => useSettings.state.locale
  const location = () => useSettings.state.location
  const province = () =>
    location()?.region === 'CN'
      ? provinces.find((item) => item.code === location()!.province)
      : undefined

  return (
    <SettingCell
      label={t('settingsLocation')}
      status={null}
      className={styles.locationCell}
      action={
        <div class={styles.locationSelectors}>
          <Show
            when={isChineseBrowser()}
            fallback={
              <Select
                class={styles.regionSelect}
                value={location()?.region ?? ''}
                placeholder={t('settingsLocationRegion')}
                options={regionCodes
                  .map((code) => ({ value: code, label: getRegionName(code, locale()) }))
                  .sort((a, b) => a.label.localeCompare(b.label, locale()))}
                onSelect={(value) => setLocation({ region: value })}
              />
            }
          >
            <Select
              class={styles.provinceSelect}
              value={province()?.code ?? ''}
              placeholder={t('settingsLocationProvince')}
              options={provinces.map((item) => ({ value: item.code, label: item.name }))}
              onSelect={(value) => {
                if (value !== province()?.code) {
                  setLocation({ region: 'CN', province: value })
                }
              }}
            />
            <Select
              class={styles.citySelect}
              value={province() ? (location()?.city ?? '') : ''}
              disabled={!province()?.cities.length}
              placeholder={t('settingsLocationCity')}
              options={province()?.cities.map((item) => ({ value: item.code, label: item.name })) ?? []}
              onSelect={(value) => {
                if (province()) {
                  setLocation({ region: 'CN', province: province()!.code, city: value })
                }
              }}
            />
          </Show>
        </div>
      }
    />
  )
}

const LocaleSetting = () => {
  const t = useTranslate()
  const locale = () => useSettings.state.locale
  return (
    <SettingCell
      label={t('settingsLocalePreference')}
      status={null}
      action={
        <Select
          value={locale()}
          options={[
            { value: 'zh-CN', label: t('settingsLocaleZhCN') },
            { value: 'en-US', label: t('settingsLocaleEnUS') },
          ]}
          onSelect={(value) => setLocale(value as 'zh-CN' | 'en-US')}
        />
      }
    />
  )
}

/** 朗读音色：stella（海星，女声）/ tide（暗潮，男声） */
const TtsVoiceSetting = () => {
  const t = useTranslate()
  const ttsVoice = () => useSettings.state.ttsVoice
  return (
    <SettingCell
      label={t('settingsTtsVoice')}
      status={null}
      action={
        <Select
          value={ttsVoice()}
          options={[
            { value: 'stella', label: t('settingsTtsVoiceStella') },
            { value: 'tide', label: t('settingsTtsVoiceTide') },
          ]}
          onSelect={(value) => setTtsVoice(value as 'stella' | 'tide')}
        />
      }
    />
  )
}

/** 覆盖导入的二次确认，叠在设置弹窗上 */
const ImportConfirm = (props: { historyImport: ReturnType<typeof useHistoryImport> }) => {
  const t = useTranslate()
  return (
    <Modal
      open
      title={t('historyImportConfirmTitle')}
      class={styles.importConfirm}
      onClose={props.historyImport.cancel}
      footer={
        <>
          <Button variant="default" size="md" onClick={props.historyImport.cancel}>
            {t('cancel')}
          </Button>
          <Button variant="default" size="md" class={styles.dangerOutline} onClick={() => void props.historyImport.confirm()}>
            {t('historyImportConfirm')}
          </Button>
        </>
      }
    >
      <div class={styles.importConfirmText}>{t('historyImportConfirmDescription')}</div>
    </Modal>
  )
}

const themeOptions: { value: ThemePreference; label: TranslationKey; icon: () => JSX.Element }[] = [
  {
    value: 'light',
    label: 'avatarMenuSettingsDialogThemeSelectLightOption',
    icon: () => <Icon name="sun" size={16} />,
  },
  {
    value: 'dark',
    label: 'avatarMenuSettingsDialogThemeSelectDarkOption',
    icon: () => <Icon name="moon" size={16} />,
  },
  {
    value: 'system',
    label: 'avatarMenuSettingsDialogThemeSelectSystemOption',
    icon: () => <Icon name="contrast" size={16} />,
  },
]

/**
 * 主题项：标题下方浅色 / 深色 / 跟随系统三个选块。
 * 与下方语言选项连续排列。
 */
const ThemeSetting = () => {
  const t = useTranslate()
  const themePreference = () => useSettings.state.themePreference
  return (
    <div class={styles.theme}>
      {t('avatarMenuSettingsDialogThemeItemLabel')}
      <div class={styles.themeOptions} role="radiogroup" aria-label={t('avatarMenuSettingsDialogThemeItemLabel')}>
        <For each={themeOptions}>
          {(option) => (
            <Button
              variant="plain"
              role="radio"
              aria-checked={themePreference() === option.value}
              class={clsx(
                styles.themeOption,
                themePreference() === option.value && styles.themeOptionSelected
              )}
              onClick={() => setThemePreference(option.value)}
            >
              {option.icon()}
              <span>{t(option.label)}</span>
            </Button>
          )}
        </For>
      </div>
    </div>
  )
}

/** `reason` 为失败原因的文案 key，展示时按当前语言翻译后填入 `message` 参数。 */
type Status = (TranslationMessage & { error?: boolean; reason?: TranslationKey }) | null

/** 导出失败附带原因：预期的错误用对应文案作原因，其他错误用错误信息。 */
const errorStatus = (key: TranslationKey, error: unknown): Status => ({
  key,
  ...(error instanceof BackupError
    ? { reason: error.key }
    : { params: { message: error instanceof Error ? error.message : String(error) } }),
  error: true,
})

const SettingCell = (props: {
  label: string
  description?: string
  status: Status
  action: JSX.Element
  className?: string
}) => {
  const t = useTranslate()
  return (
    <div class={clsx(styles.cell, styles.row, props.className)}>
      <div class={styles.text}>
        <div class={styles.label}>{props.label}</div>
        <Show when={props.status || props.description}>
          <div class={clsx(styles.description, props.status?.error && styles.error)}>
            {props.status
              ? t(props.status.key, props.status.reason ? { message: t(props.status.reason) } : props.status.params)
              : props.description}
          </div>
        </Show>
      </div>
      {props.action}
    </div>
  )
}

/** 选文件后先提示覆盖；确认后才检查文件并执行导入，任何错误都提示导入失败。 */
const useHistoryImport = () => {
  const [file, setFile] = createSignal<File | null>(null)
  const [progress, setProgress] = createSignal<{ processed: number; total?: number } | null>(null)
  const [status, setStatus] = createSignal<Status>(null)
  let importing = false

  const confirm = async () => {
    const selected = file()
    if (!selected || importing) {
      return
    }
    importing = true
    setFile(null)
    setProgress({ processed: 0 })
    setStatus(null)
    try {
      const count = await importHistory(selected, (processed, total) =>
        setProgress({ processed, total })
      )
      setStatus({ key: count === 1 ? 'historyImportedOne' : 'historyImported', params: { count } })
    } catch {
      setStatus({ key: 'historyImportFailed', error: true })
    } finally {
      importing = false
      setProgress(null)
    }
  }

  return {
    file,
    busy: () => progress() !== null,
    progress,
    status,
    select: (next: File) => setFile(next),
    cancel: () => setFile(null),
    dismiss: () => {
      setFile(null)
      setStatus(null)
    },
    confirm,
  }
}

/** 导入 = 覆盖：用选中文件替换本地全部会话与附件。 */
const ImportHistory = (props: {
  historyImport: ReturnType<typeof useHistoryImport>
  disabled: boolean
}) => {
  const t = useTranslate()
  let inputRef: HTMLInputElement | undefined
  const progress = () => props.historyImport.progress()

  return (
    <SettingCell
      className={progress() ? styles.importing : undefined}
      label={t('historyImport')}
      description={t('historyImportDescription')}
      status={props.historyImport.status()}
      action={
        <>
          <Button
            variant="default"
            size="md"
            class={clsx(styles.cellButton, styles.uploadButton)}
            aria-busy={props.historyImport.busy()}
            aria-label={props.historyImport.busy() ? t('historyImport') : undefined}
            disabled={props.disabled}
            onClick={() => inputRef?.click()}
          >
            <Show when={progress()} fallback={<>{t('upload')}</>}>
              <Icon name="loading" size={16} spin />
            </Show>
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            hidden
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) {
                props.historyImport.select(file)
              }
            }}
          />
          <Show when={progress()?.total !== undefined}>
            <div class={styles.importProgress}>
              <div
                class={styles.importTrack}
                role="progressbar"
                aria-label={t('historyImport')}
                aria-valuemin={0}
                aria-valuemax={progress()!.total}
                aria-valuenow={progress()!.processed}
              >
                <span
                  style={{
                    width: `${progress()!.total ? (progress()!.processed / progress()!.total!) * 100 : 0}%`,
                  }}
                />
              </div>
              <span>
                {progress()!.processed} / {progress()!.total}
              </span>
            </div>
          </Show>
        </>
      }
    />
  )
}

/** 将全部会话及图片导出为 ZIP 文件并下载 */
const ExportHistory = (props: { disabled: boolean }) => {
  const t = useTranslate()
  const empty = () => useChatStore.state.sessions.length === 0
  const [busy, setBusy] = createSignal(false)
  const [status, setStatus] = createSignal<Status>(null)

  const onExport = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const { name, blob } = await exportHistory()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) {
      setStatus(errorStatus('historyExportFailed', error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingCell
      label={t('exportAllLabel')}
      description={t('historyExportDescription')}
      status={status()}
      action={
        <Button
          variant="default"
          size="md"
          class={styles.cellButton}
          disabled={props.disabled || busy() || empty()}
          onClick={() => void onExport()}
        >
          <Icon name="download" size={16} />
          {t('exportAllDownload')}
        </Button>
      }
    />
  )
}