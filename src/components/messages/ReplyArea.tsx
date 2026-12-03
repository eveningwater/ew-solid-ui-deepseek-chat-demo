import clsx from 'clsx'
import { Icon, Tooltip } from 'ew-solid-ui'
import { For, Show, createEffect, createSignal, onCleanup, type JSX } from 'solid-js'
import { useTranslate } from '../../i18n/index'
import type { AssistantMessage } from '../../services/chat/types'
import {
  getAreaTitle,
  isDeepSearchKind,
  isImageSearchKind,
  type FindStep,
  type OpenStep,
  type PageItem,
  type ReadLinkStep,
  type ReplyView,
  type SearchStep,
  type Source,
  type Step,
} from '../../services/chat/view'
import { Markdown } from '../markdown/Markdown'
import { SiteThumbnails } from '../search/SiteLogo'
import { toggleSearchPanel, searchPanelState } from '../search/searchPanelState'
import styles from './ReplyArea.module.css'
import './thinking.markdown.css'

/** 进行中时每秒刷新，用于思考用时与搜索词轮播 */
const useTicker = (active: () => boolean, interval: number) => {
  const [tick, setTick] = createSignal(0)
  createEffect(() => {
    if (!active()) {
      return
    }
    const timer = setInterval(() => setTick((value) => value + 1), interval)
    onCleanup(() => clearInterval(timer))
  })
  return tick
}

/**
 * 思考与工具步骤的时间线：
 * 开启深度思考时带可折叠的标题（正在思考 / 正在搜索 / 正在浏览网页 / 已思考（用时 N 秒））；
 * 未开启时只有工具步骤（如普通搜索的「已阅读 N 个网页」）。
 */
export const ReplyArea = (props: {
  message: AssistantMessage
  view: ReplyView
  streaming: boolean
  hasResponse: boolean
}) => {
  const [open, setOpen] = createSignal(true)
  const titleActive = () => props.streaming && !props.hasResponse
  useTicker(titleActive, 1000)

  const thinking = () => props.message.thinking ?? props.view.steps.some((step) => step.type === 'thinking')
  const title = () => (thinking() ? getAreaTitle(props.view, props.streaming, Date.now(), props.hasResponse) : null)
  const stopped = () => !props.streaming && !props.hasResponse

  return (
    <Show when={props.view.steps.length > 0 || (props.message.thinking && props.streaming)}>
      <div class={styles.area}>
        <Show when={title()}>
          <div class={styles.title} onClick={() => setOpen((value) => !value)}>
            <span class={clsx(styles.titleIcon, stopped() && styles.stoppedIcon)}>
              <Icon name="spark" size={16} />
            </span>
            <span class={clsx(styles.titleText, titleActive() && styles.shimmer)}>{title()}</span>
            <Icon name={open() ? 'chevron-down' : 'chevron-right'} size={14} />
          </div>
        </Show>
        <Show when={open() || !title()}>
          <div class={styles.steps}>
            <For each={props.view.steps}>
              {(step, index) => (
                <StepItem
                  step={step}
                  message={props.message}
                  sources={props.view.sources}
                  streaming={props.streaming}
                  isLast={index() === props.view.steps.length - 1}
                />
              )}
            </For>
          </div>
        </Show>
      </div>
    </Show>
  )
}

const StepItem = (props: {
  step: Step
  message: AssistantMessage
  sources: Source[]
  streaming: boolean
  isLast: boolean
}) => {
  switch (props.step.type) {
    case 'thinking': {
      const step = props.step
      const lastBlock = step.blocks.at(-1)
      const thinking = () =>
        props.streaming && lastBlock?.startedAt !== undefined && lastBlock.endedAt === undefined
      return (
        <ContentItem isLast={props.isLast} active={thinking()}>
          <Markdown
            content={step.blocks.map((block) => block.thinking).join('')}
            loading={thinking()}
            cacheKey={`${props.message.id}-${step.key}`}
            disableLink
          />
        </ContentItem>
      )
    }
    case 'text': {
      const step = props.step
      return (
        <ContentItem isLast={props.isLast} active={false}>
          <Markdown
            content={step.markdown}
            loading={props.streaming && props.isLast}
            cacheKey={`${props.message.id}-${step.key}`}
            disableLink={false}
            sources={props.sources}
          />
        </ContentItem>
      )
    }
    case 'search':
      return (
        <SearchRow
          step={props.step}
          message={props.message}
          streaming={props.streaming}
          isLast={props.isLast}
        />
      )
    case 'open':
      return <OpenRow step={props.step} sources={props.sources} isLast={props.isLast} />
    case 'find':
      return <FindRow step={props.step} isLast={props.isLast} />
    case 'read_link':
      return <ReadLinkRow step={props.step} isLast={props.isLast} />
    default:
      return null
  }
}

/** 思考或过程性文字：左侧圆点 + 竖线，小号 markdown */
const ContentItem = (props: { children: JSX.Element; active: boolean; isLast: boolean }) => (
  <div class={clsx(styles.content, 'ds-think-content', props.isLast && styles.lastItem)}>
    <span class={styles.dot}>
      <span class={clsx(styles.dotInner, !props.active && styles.inactive)} />
    </span>
    {props.children}
  </div>
)

/** 搜索：普通搜索为「已阅读 N 个网页」，边想边搜为「搜索到 N 个网页」，点击打开搜索结果 */
const SearchRow = (props: {
  step: SearchStep
  message: AssistantMessage
  streaming: boolean
  isLast: boolean
}) => {
  const t = useTranslate()
  const entry = () => searchPanelState().entry
  const wip = () => props.step.status === 'wip'
  const tick = useTicker(() => wip() && props.step.queries.length > 1, 2000)
  const count = () => props.step.results.length
  const clickable = () => !wip() && count() > 0
  const panelEntry = () => `${props.message.id}-search-${props.step.key}`
  const failed = () => props.step.status === 'failed'
  const interrupted = () => failed() && !props.streaming && props.message.status === 'stopped'

  return (
    <div
      class={clsx(
        styles.row,
        !props.isLast && styles.withLine,
        clickable() && styles.clickable,
        entry() === panelEntry() && styles.active
      )}
      onClick={clickable() ? () => toggleSearchPanel(panelEntry(), props.step.results) : undefined}
    >
      <span class={styles.rowIcon}>
        <Icon name={failed() ? 'warning' : 'search'} size={16} />
      </span>
      <Show when={wip()}>
        <Show
          when={props.step.queries.length > 0}
          fallback={
            <span>{t(isImageSearchKind(props.step.kind) ? 'imageSearching' : 'messageSearching')}</span>
          }
        >
          <span class={styles.prefix}>{t('toolSearchIntro')}</span>
          <span class={styles.query}>{props.step.queries[tick() % props.step.queries.length]}</span>
        </Show>
      </Show>
      <Show when={!wip()}>
        <Show when={interrupted()}>
          <span>{t('searchStopped')}</span>
        </Show>
        <Show when={!interrupted()}>
          <Show when={failed()}>
            <span>{t('toolSearchFail')}</span>
          </Show>
          <Show when={!failed()}>
            <Show
              when={count() > 0}
              fallback={
                <span>
                  {t(isDeepSearchKind(props.step.kind) ? 'toolSearchNoResult' : 'messageSearchNoResult')}
                </span>
              }
            >
              <span class={styles.summary}>
                {t(
                  isDeepSearchKind(props.step.kind)
                    ? count() === 1
                      ? 'toolSearch1Result'
                      : 'toolSearchResults'
                    : count() === 1
                      ? 'messageSearchResult'
                      : 'messageSearchResults',
                  { count: count() }
                )}
              </span>
              <SiteThumbnails sources={props.step.results} />
            </Show>
          </Show>
        </Show>
      </Show>
    </div>
  )
}

/** 工具行外壳：左侧图标，右侧可换行的内容 */
const ToolRow = (props: { icon: JSX.Element; children: JSX.Element; isLast: boolean }) => (
  <div class={clsx(styles.tool, !props.isLast && styles.withLine)}>
    <span class={clsx(styles.rowIcon, styles.toolIcon)}>{props.icon}</span>
    <div class={styles.toolBody}>{props.children}</div>
  </div>
)

const PageLink = (props: { page: PageItem; failedTip?: string }) => (
  <span
    class={clsx(
      styles.page,
      props.page.status === 'failed' || !props.page.url ? styles.pageFailed : styles.pageDone
    )}
  >
    <Show
      when={props.page.status === 'failed'}
      fallback={
        <a class={styles.pageText} href={props.page.url} target="_blank" rel="noreferrer">
          {props.page.title}
        </a>
      }
    >
      <Tooltip content={props.failedTip}>
        <span class={styles.pageText}>{props.page.title}</span>
      </Tooltip>
    </Show>
    <span class={styles.pageIcon}>
      <Icon name="arrow-right" size={14} />
    </span>
  </span>
)

/** 边想边搜打开的网页：「浏览 N 个页面」+ 最多 5 个页面 */
const OpenRow = (props: { step: OpenStep; sources: Source[]; isLast: boolean }) => {
  const t = useTranslate()
  const allFailed = () => props.step.pages.every((page) => page.status === 'failed')
  const count = () => props.step.pages.length
  const panelEntry = () => `open-${props.step.pages[0]?.id}`
  return (
    <ToolRow
      icon={<Icon name={allFailed() ? 'warning' : 'globe'} size={16} />}
      isLast={props.isLast}
    >
      <Show
        when={!allFailed()}
        fallback={t('toolOpenFail')}
      >
        <span class={styles.intro}>
          {t(count() === 1 ? 'toolOpenOneIntro' : 'toolOpensIntro', { count: count() })}
        </span>
        <For each={props.step.pages.slice(0, 5)}>
          {(page) => <PageLink page={page} failedTip={t('toolOpenFailTooltip')} />}
        </For>
        <Show when={count() > 5}>
          <span
            class={styles.chip}
            onClick={() =>
              toggleSearchPanel(
                panelEntry(),
                props.sources.filter((source) =>
                  props.step.pages.some((page) => page.url === source.url)
                )
              )
            }
          >
            {t('toolOpenViewAll')}
          </span>
        </Show>
      </Show>
    </ToolRow>
  )
}

/** 边想边搜的页内查找：「查找关键词」+ 关键词标签 */
const FindRow = (props: { step: FindStep; isLast: boolean }) => {
  const t = useTranslate()
  const allFailed = () => props.step.patterns.every((item) => item.status === 'failed')
  return (
    <ToolRow
      icon={<Icon name={allFailed() ? 'warning' : 'globe'} size={16} />}
      isLast={props.isLast}
    >
      <Show when={!allFailed()} fallback={t('toolFindFail')}>
        <span class={styles.intro}>{t('toolFindIntro')}</span>
        <For each={props.step.patterns}>
          {(item) => (
            <Tooltip content={item.status === 'failed' ? t('toolFindFailTooltip') : undefined}>
              <span class={clsx(styles.chip, item.status === 'failed' && styles.chipFailed)}>
                <Show when={item.status !== 'wip'}>
                  <span class={styles.chipIcon}>
                    <Icon name={item.status === 'failed' ? 'close' : 'check'} size={14} />
                  </span>
                </Show>
                <span class={styles.chipText}>{item.pattern}</span>
              </span>
            </Tooltip>
          )}
        </For>
      </Show>
    </ToolRow>
  )
}

/** 阅读用户消息中的链接：视图只保留仍在读取的链接。 */
const ReadLinkRow = (props: { step: ReadLinkStep; isLast: boolean }) => {
  const t = useTranslate()
  return (
    <ToolRow icon={<Icon name="link" size={16} />} isLast={props.isLast}>
      <span class={clsx(styles.intro, styles.shimmer)}>{t('readingLink')}</span>
      <For each={props.step.links}>{(link) => <PageLink page={link} />}</For>
    </ToolRow>
  )
}