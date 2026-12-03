import { Button, Icon } from 'ew-solid-ui'
import { For, Show } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import { closeSearchPanel, searchPanelState } from './searchPanelState'
import { SourceCard } from './SourceCard'
import styles from './SearchPanel.module.css'

/** 右侧「搜索结果」面板 */
export const SearchPanel = () => {
  const t = useTranslate()
  return (
    <Show when={searchPanelState().entry}>
      <aside class={styles.panel}>
        <div class={styles.header}>
          <div role="heading" class={styles.title}>
            {t('searchResult')}
          </div>
          <Button
            variant="plain"
            class={styles.closeButton}
            aria-label={t('close')}
            onClick={closeSearchPanel}
          >
            <Icon name="close" size={16} />
          </Button>
        </div>
        <div class={styles.content}>
          <For each={searchPanelState().sources}>
            {(source) => <SourceCard source={source} className={styles.item} />}
          </For>
        </div>
      </aside>
    </Show>
  )
}