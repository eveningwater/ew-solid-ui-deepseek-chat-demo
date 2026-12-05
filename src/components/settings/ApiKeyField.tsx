import { Button, Icon, PasswordField } from 'ew-solid-ui'
import { Show, createEffect, createSignal } from 'solid-js'
import { useIsMobile } from '../../app/viewport'
import { useTranslate } from '../../i18n/index'
import { useSettings } from '../../services/settings'
import { useApiKeyForm } from './useApiKeyForm'
import styles from './Settings.module.css'

/** API Key 的编辑状态：输入框与移动端底部的「确定」按钮共用 */
export const useApiKeyEditor = () => {
  const apiKey = () => useSettings.state.apiKey
  const [editing, setEditing] = createSignal(false)
  const form = useApiKeyForm(() => setEditing(false))
  return {
    apiKey,
    editing,
    setEditing,
    form,
    showInput: () => !apiKey() || editing(),
  }
}

type ApiKeyEditor = ReturnType<typeof useApiKeyEditor>

/** API Key：保存后只显示掩码，点编辑按钮才能重新输入 */
export const ApiKeyField = (props: { editor: ApiKeyEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  let fieldRef: HTMLDivElement | undefined

  createEffect(() => {
    if (props.editor.showInput() && (!isMobile() || props.editor.editing())) {
      requestAnimationFrame(() => fieldRef?.querySelector('input')?.focus())
    }
  })

  return (
    <div class={styles.cell}>
      <div class={styles.apiKey}>
        <div class={styles.label}>{t('apiKeyStart')}</div>
        <Show
          when={!(props.editor.apiKey() && !props.editor.editing())}
          fallback={
            <div class={styles.apiKeySaved}>
              <span class={styles.apiKeyMask}>{'*'.repeat(props.editor.apiKey()!.length)}</span>
              <Button
                variant="text"
                size="sm"
                aria-label={t('apiKeyEdit')}
                onClick={() => props.editor.setEditing(true)}
              >
                <Icon name="edit" size={16} />
              </Button>
            </div>
          }
        >
          <div ref={fieldRef} class={styles.apiKeyInput}>
            <PasswordField
              controlClass={styles.fieldControl}
              value={props.editor.form.value()}
              placeholder={t('apiKeyPlaceholder')}
              autocomplete="off"
              showToggle={false}
              full
              onInput={(value) => props.editor.form.setValue(value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.isComposing) {
                  void props.editor.form.submit()
                }
              }}
              onBlur={() => {
                // 修改时没输入就离开，回到已保存的状态
                if (props.editor.apiKey() && !props.editor.form.value().trim()) {
                  props.editor.setEditing(false)
                }
              }}
              suffix={
                <Show when={!isMobile() && props.editor.form.value().trim()}>
                  <span class={styles.divider} />
                  <Button
                    variant="link"
                    size="sm"
                    disabled={props.editor.form.verifying()}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => void props.editor.form.submit()}
                  >
                    {props.editor.form.verifying() ? t('apiKeyVerifying') : t('confirm')}
                  </Button>
                </Show>
              }
            />
          </div>
        </Show>
        <Show when={props.editor.showInput() && props.editor.form.error()}>
          <div class={styles.error}>{props.editor.form.error()}</div>
        </Show>
      </div>
    </div>
  )
}

/** 移动端：输入 API Key 时在选项下方显示整行「确定」 */
export const ApiKeyConfirm = (props: { editor: ApiKeyEditor }) => {
  const t = useTranslate()
  return (
    <Show when={props.editor.showInput() && props.editor.form.value().trim()}>
      <Button
        variant="primary"
        block
        class={styles.mobileConfirm}
        disabled={props.editor.form.verifying()}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => void props.editor.form.submit()}
      >
        {props.editor.form.verifying() ? t('apiKeyVerifying') : t('confirm')}
      </Button>
    </Show>
  )
}