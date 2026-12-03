import { Icon } from 'ew-solid-ui'
import type { Source } from '../../services/chat/view'
import { FallbackImage } from './FallbackImage'
import styles from './SiteLogo.module.css'

/** 站点图标：加载中显示骨架，没有图标或加载失败时显示链接图标 */
export const SiteLogo = (props: { url: string | null; className?: string; style?: Record<string, string> }) => (
  <FallbackImage
    src={props.url ?? ''}
    fallback={<Icon name="link" size={14} strokeWidth={1.8} />}
    className={[styles.logo, props.className].filter(Boolean).join(' ')}
    imgClassName={styles.img}
    skeletonClassName={styles.placeholder}
    fallbackClassName={`${styles.placeholder} ${styles.fallback}`}
    style={props.style}
  />
)

/** 搜索结果前 4 个站点的重叠缩略图 */
export const SiteThumbnails = (props: { sources: Source[] }) => (
  <span class={styles.group}>
    {props.sources.slice(0, 4).map((source) => (
      <SiteLogo url={source.siteIcon} className={styles.thumbnail} />
    ))}
  </span>
)