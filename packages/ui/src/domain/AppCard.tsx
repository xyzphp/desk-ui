import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { cx } from '../foundation/cx';
import { isRenderable } from '../foundation/renderable';
import { safeImage } from '../foundation/safeImage';
import { usePointerSpotlight } from '../foundation/usePointerSpotlight';
import { AppIcon, type AppIconAppearance } from '../shell/AppIcon';

/** 卡片淡雅渐变方向；auto 会按页面加载生成的随机轮换顺序混合多种柔和彩色渐变。 */
export type AppCardTint = 'auto' | 'blue' | 'purple' | 'teal' | 'rose' | 'amber' | 'neutral';

/**
 * 卡片在网格中的排法：
 * - default：约 9:6 的目录卡片，标签与操作各占一行；
 * - list：图标、名称与两行简介排成一行，操作在右侧；
 * - compact：带面板底的小卡片，名称下显示 meta，简介一行，可带封面；
 * - icon：大图标、名称与操作竖排，简介改为悬停提示。
 */
export type AppCardLayout = 'default' | 'list' | 'compact' | 'icon';

const AppCardLayoutContext = createContext<AppCardLayout>('default');

const denseIconSizes = { list: 44, compact: 40, icon: 56 } as const;

type ResolvedAppCardTint = Exclude<AppCardTint, 'auto'>;

const tintPalette: readonly ResolvedAppCardTint[] = ['blue', 'purple', 'teal', 'rose', 'amber'];

function shuffleTints(source: readonly ResolvedAppCardTint[]): ResolvedAppCardTint[] {
  const next = [...source];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = next[i];
    const picked = next[j];
    if (current !== undefined && picked !== undefined) {
      next[i] = picked;
      next[j] = current;
    }
  }
  return next;
}

// 每次页面加载打乱一次调色顺序，让相同列表中各卡片随机分布背景色，同时筛选与点击时不闪烁跳色。
const sessionTints = shuffleTints(tintPalette);

function resolveAutoTint(seed: string): ResolvedAppCardTint {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  return sessionTints[(hash >>> 0) % sessionTints.length] ?? 'blue';
}

export interface AppCardProps extends Omit<ComponentProps<'article'>, 'title'> {
  /** 应用名称：卡片标题，也是打开动作的可访问名称。 */
  name: string;
  /** 一两句简介，超过两行截断。 */
  summary?: ReactNode;
  /** 图标外观，与 AppIcon 相同；没有可用图片或图形时显示名称首字。 */
  icon?: AppIconAppearance;
  /** 顶部装饰插画，提供时替代图标。 */
  illustration?: string;
  /** 16:9 封面，只在 compact 排法中显示；图片加载失败时保留占位底色。 */
  cover?: string;
  /** 淡雅浅色渐变底色方向；默认 auto（随页面随机分配柔和渐变）。 */
  tint?: AppCardTint;
  surface?: 'tinted' | 'plain';
  /** tint="auto" 时用于随机选色的稳定标识种子（例如 slug）；默认使用 name。 */
  tintSeed?: string;
  /** 顶部右侧可选辅助操作（例如更多菜单按钮），独立于整卡点击区；紧凑排法中悬停或键盘聚焦时显示，触屏常显。 */
  headerAction?: ReactNode;
  /** 分类、状态等紧凑标签，通常是 Tag；只在 default 排法中显示。 */
  tags?: ReactNode;
  /** 次要信息，例如版本号与标识：default 排在底栏左侧，list 与 compact 排在名称下方，icon 不显示。 */
  meta?: ReactNode;
  /** 底栏右侧的操作按钮，独立于整卡的打开动作。 */
  actions?: ReactNode;
  /** 仅在悬停或键盘聚焦卡片时渐显底栏操作（触屏设备常显）。 */
  revealActions?: boolean;
  /** 打开详情的地址；与 onOpen 二选一，都不提供时卡片只展示。 */
  href?: string;
  onOpen?: () => void;
  /** 标题的标题级别，按所在页面的大纲选择。 */
  headingLevel?: 2 | 3 | 4;
}

function iconAppearance(name: string, icon: AppIconAppearance | undefined): AppIconAppearance {
  const image = safeImage(icon?.image);
  if (image) return { ...icon, image };
  if (icon?.icon || icon?.glyph) return { ...icon, image: undefined };
  return { ...icon, image: undefined, glyph: Array.from(name.trim())[0] ?? '?' };
}

/** 封面加载失败时去掉图片，留下占位底色，不显示浏览器的破图标记。 */
function AppCardCover({ src }: { src: string }) {
  const [failed, setFailed] = useState('');
  return (
    <div className="ds-app-card-cover">
      {failed !== src && <img src={src} alt="" loading="lazy" draggable={false} onError={() => setFailed(src)} />}
    </div>
  );
}

/** 应用目录卡片：默认是约 9:6 的渐变卡片，也可由 AppCardGrid 的 layout 统一换成列表、小卡片或图标；整卡点击打开详情。 */
export function AppCard({
  name,
  summary,
  icon,
  illustration,
  cover,
  tint = 'auto',
  surface = 'tinted',
  tintSeed,
  headerAction,
  tags,
  meta,
  actions,
  revealActions = false,
  href,
  onOpen,
  headingLevel = 3,
  className,
  ...rest
}: AppCardProps) {
  const layout = useContext(AppCardLayoutContext);
  const titleId = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(rest.ref, () => root.current!, []);
  const Heading = `h${headingLevel}` as const;
  const interactive = href !== undefined || onOpen !== undefined;
  usePointerSpotlight(root, interactive);
  const artwork = safeImage(illustration);
  const resolvedTint = tint === 'auto' ? resolveAutoTint(tintSeed ?? name) : tint;
  // 紧凑排法会截断名称和简介，悬停提示补上被截掉的内容。
  const hint =
    layout === 'default'
      ? icon?.cornerMark?.label
      : layout === 'icon' && typeof summary === 'string' && summary
        ? summary
        : name;
  const open =
    href !== undefined ? (
      <a title={hint} className="ds-app-card-open" href={href} aria-labelledby={titleId} />
    ) : onOpen ? (
      <button type="button" title={hint} className="ds-app-card-open" onClick={onOpen} aria-labelledby={titleId} />
    ) : null;
  const more = isRenderable(headerAction) && <div className="ds-app-card-head-action">{headerAction}</div>;
  if (layout !== 'default') {
    const coverImage = layout === 'compact' ? safeImage(cover) : undefined;
    const text = isRenderable(summary) && layout !== 'icon' && <p className="ds-app-card-summary">{summary}</p>;
    return (
      <article
        {...rest}
        ref={root}
        aria-labelledby={titleId}
        data-layout={layout}
        className={cx('ds-app-card', interactive && 'is-interactive', className)}
      >
        {open}
        {coverImage && <AppCardCover src={coverImage} />}
        <div className="ds-app-card-head">
          <AppIcon className="ds-app-card-icon" {...iconAppearance(name, icon)} size={denseIconSizes[layout]} />
          <div className="ds-app-card-heading">
            <Heading id={titleId} className="ds-app-card-title">
              {name}
            </Heading>
            {isRenderable(meta) && layout !== 'icon' && <span className="ds-app-card-meta">{meta}</span>}
            {layout === 'list' && text}
          </div>
          {isRenderable(actions) && <div className="ds-app-card-side">{actions}</div>}
        </div>
        {layout === 'compact' && text}
        {more}
      </article>
    );
  }
  return (
    <article
      {...rest}
      ref={root}
      aria-labelledby={titleId}
      data-tint={surface === 'plain' ? undefined : resolvedTint}
      data-surface={surface}
      data-reveal-actions={revealActions ? '' : undefined}
      className={cx('ds-app-card', interactive && 'is-interactive', className)}
    >
      {open}
      {artwork && <img className="ds-app-card-art" src={artwork} alt="" draggable={false} />}
      <div className="ds-app-card-head">
        {!artwork && <AppIcon className="ds-app-card-icon" {...iconAppearance(name, icon)} size={44} />}
        <div className="ds-app-card-heading">
          <Heading id={titleId} className="ds-app-card-title">
            {name}
          </Heading>
          {isRenderable(summary) && <p className="ds-app-card-summary">{summary}</p>}
        </div>
        {more}
      </div>
      {isRenderable(tags) && <div className="ds-app-card-tags">{tags}</div>}
      {(isRenderable(meta) || isRenderable(actions)) && (
        <div className="ds-app-card-foot">
          {isRenderable(meta) && <span className="ds-app-card-meta">{meta}</span>}
          {isRenderable(actions) && <div className="ds-app-card-actions">{actions}</div>}
        </div>
      )}
    </article>
  );
}

export interface AppCardGridProps extends ComponentProps<'ul'> {
  /** 所有卡片的排法，见 AppCardLayout。 */
  layout?: AppCardLayout;
}

/** 等宽卡片的自适应网格，保留列表语义；结果较少时卡片保持列宽，不拉伸到整行。 */
export function AppCardGrid({ layout = 'default', className, children, ...rest }: AppCardGridProps) {
  return (
    <AppCardLayoutContext value={layout}>
      <ul
        role="list"
        {...rest}
        data-layout={layout === 'default' ? undefined : layout}
        className={cx('ds-app-card-grid', className)}
      >
        {Children.map(children, (child) => (isValidElement(child) ? <li>{child}</li> : null))}
      </ul>
    </AppCardLayoutContext>
  );
}
