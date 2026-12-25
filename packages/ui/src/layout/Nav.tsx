import { useId, useRef, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../foundation/cx';
import { Icon, type IconName } from '../foundation/Icon';
import { isRenderable } from '../foundation/renderable';
import { useSlidingIndicator } from '../foundation/useSlidingIndicator';
import type { WorkspaceSurface } from '../foundation/Workspace';
import { HelpTip } from '../primitives/Feedback';

/** 应用窗口内的"左侧导航 + 右侧内容"外框，对应系统设置的 .ui.settings-app。 */
export function AppLayout({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('ds-app', 'ds-scrollable', className)} {...rest} />;
}

export interface AppMainProps extends ComponentProps<'div'> {
  /** 内容区背景表面：default 为标准面板底色，ambient 为带顶部柔和微光的浅雾工作台画布。 */
  surface?: WorkspaceSurface;
}

/** 右侧内容列，提供容器查询上下文。 */
export function AppMain({ surface = 'default', className, ...rest }: AppMainProps) {
  return <div className={cx('ds-app-main', surface === 'ambient' && 'ds-app-main--ambient', className)} {...rest} />;
}

export interface SettingsRowProps extends Omit<ComponentProps<'div'>, 'role' | 'aria-labelledby'> {
  label: string;
  /** 标签旁的问号悬停提示，用于收起长段说明以保持设置行紧凑。 */
  tip?: string;
  /** 显示必填标记；内部输入的 required 或 aria-required 由使用方提供。 */
  required?: boolean;
  /** 与相邻设置行共用外层 Panel 的边框和底色。 */
  grouped?: boolean;
  layout?: 'inline' | 'stacked';
  /** 堆叠布局中与标签同一行的操作。 */
  actions?: ReactNode;
}

/** 系统设置的独立选项面板，来源于 apps.css 的 .row。 */
export function SettingsRow({
  label,
  tip,
  required = false,
  grouped = false,
  layout = 'inline',
  actions,
  children,
  className,
  ...rest
}: SettingsRowProps) {
  const id = useId();
  const stacked = layout === 'stacked';
  const title = <span id={id}>{label}{required && <span aria-hidden="true"> *</span>}</span>;
  return (
    <div {...rest} className={cx('ds-settings-row', grouped && 'ds-settings-row--grouped', className)}
      data-layout={layout} role="group" aria-labelledby={id}>
      <div className="ds-settings-row-head">
        {tip ? (
          <div className="ds-settings-row-label">
            {title}
            <HelpTip text={tip} />
          </div>
        ) : (
          title
        )}
        <div className="ds-settings-row-actions">{stacked ? actions : children}</div>
      </div>
      {stacked && children}
    </div>
  );
}

export interface NavSidebarProps extends Omit<ComponentProps<'nav'>, 'title'> {
  /** 外层语义；侧栏内部还有分组 nav 时使用 aside。 */
  as?: 'nav' | 'aside';
  title?: ReactNode;
  /** 固定在侧栏底部的区域（如设置入口），主体内容改为内部滚动。 */
  footer?: ReactNode;
}

/** 应用左侧导航栏：标题、分组标签、导航项与平滑滑动的当前项指示滑块。 */
export function NavSidebar({
  as: Element = 'nav',
  title,
  className,
  children,
  footer,
  ref,
  ...rest
}: NavSidebarProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const { indicatorRef, hasIndicator } = useSlidingIndicator(footer != null ? bodyRef : navRef, {
    selector: '.ds-nav-item[aria-current="page"]',
    axis: 'both',
    deps: [children, footer != null],
  });

  const assignNavRef = (node: HTMLElement | null) => {
    navRef.current = node;
    if (typeof ref === 'function') ref(node as never);
    else if (ref && 'current' in ref) ref.current = node as never;
  };

  const indicatorEl = <span ref={indicatorRef} className="ds-nav-indicator" aria-hidden="true" />;

  return (
    <Element
      ref={assignNavRef as never}
      className={cx('ds-nav', footer != null && 'has-footer', hasIndicator && 'has-indicator', className)}
      {...rest}
    >
      {title && <h5 className="ds-nav-title">{title}</h5>}
      {footer != null ? (
        <>
          <div ref={bodyRef} className="ds-nav-body">
            {indicatorEl}
            {children}
          </div>
          <div className="ds-nav-footer">{footer}</div>
        </>
      ) : (
        <>
          {indicatorEl}
          {children}
        </>
      )}
    </Element>
  );
}

export function NavGroupLabel({ className, ...rest }: ComponentProps<'h5'>) {
  return <h5 className={cx('ds-nav-label', className)} {...rest} />;
}

export interface NavItemProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon?: IconName;
  /** 当前页，渲染为 aria-current="page"。 */
  current?: boolean;
  /** 右侧的数量或状态，通常是 <Badge />；名称由 Badge 的 label 提供。 */
  badge?: ReactNode;
  children: ReactNode;
}

/** 导航项：左侧小图标块 + 文字，当前项为浅色强调背景。 */
export function NavItem({ icon, current, badge, className, children, type = 'button', ...rest }: NavItemProps) {
  return (
    <button type={type} aria-current={current ? 'page' : undefined} className={cx('ds-nav-item', className)} {...rest}>
      {icon && (
        <span className="ds-nav-glyph" data-glyph={icon}>
          <Icon name={icon} />
        </span>
      )}
      {children}
      {isRenderable(badge) && <span className="ds-nav-item-badge">{badge}</span>}
    </button>
  );
}
