import { useImperativeHandle, useRef, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../foundation/cx';
import { Icon, type IconName } from '../foundation/Icon';
import { useElementDark } from '../foundation/useElementDark';
import { desktopGlassMaterial, resolveDesktopCardStyle, useDesktop, type DesktopCardStyle } from './Desktop';
import type { DesktopCardAction } from './DesktopCard';
import { GlassCurrent } from './GlassCurrent';
import { useDesktopCardTilt } from './useDesktopCardTilt';
import { panelRefraction, useGlassRefraction, withRefraction } from './useGlassRefraction';

export interface DesktopWidgetFrameProps extends Omit<ComponentProps<'article'>, 'title'> {
  title: string;
  icon?: IconName;
  image?: string;
  /** Compact density for 1x1 / 2x1 cells. */
  compact?: boolean;
  /** Edge-to-edge body without visible header (hover action buttons remain reachable). */
  frameless?: boolean;
  /** Shows a subtle bottom drag grip in frameless mode. */
  showDragHandle?: boolean;
  dragHandleLabel?: string;
  /** Disables edge refraction, water motion and pointer tilt. */
  disableRefraction?: boolean;
  actions?: readonly DesktopCardAction[];
  cardStyle?: DesktopCardStyle;
  tilt?: boolean;
  children?: ReactNode;
}

/** Desktop grid widget glass container reusing DesktopCard materials. */
export function DesktopWidgetFrame({
  title,
  icon,
  image,
  compact = false,
  frameless = false,
  showDragHandle = false,
  dragHandleLabel,
  disableRefraction = false,
  actions = [],
  cardStyle,
  tilt,
  className,
  children,
  ...rest
}: DesktopWidgetFrameProps) {
  const desktop = useDesktop();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(rest.ref, () => root.current!, []);
  const dark = useElementDark(root) === true;
  const preferred = cardStyle ?? desktop.cardStyle;
  const liquid = resolveDesktopCardStyle(preferred, dark) === 'liquid';
  const material = desktopGlassMaterial(preferred, dark);
  const tiltEnabled = !disableRefraction && (tilt ?? (liquid || material === 'clear'));
  useDesktopCardTilt(root, tiltEnabled);
  const refraction = useGlassRefraction(root, {
    ...panelRefraction,
    enabled: liquid && desktop.glassLens && !disableRefraction,
  });

  return (
    <article
      {...rest}
      ref={root}
      style={withRefraction(rest.style, refraction)}
      aria-label={rest['aria-label'] ?? title}
      className={cx(
        'ds-desktop-card',
        'ds-widget-frame',
        tiltEnabled && 'ds-glass-tilt',
        compact && 'is-compact',
        frameless && 'is-frameless',
        className,
      )}
      data-card-style={cardStyle ? material : undefined}
      data-card-material={material}
      data-liquid-panel={liquid || undefined}
      data-glass-still={disableRefraction || undefined}
      data-card-tilt={tiltEnabled || undefined}
    >
      {liquid && desktop.cardStyle === 'liquid' && !disableRefraction && <GlassCurrent />}
      {!frameless && (
        <header className="ds-widget-frame-head">
          <div className="ds-widget-frame-title-wrap" data-widget-drag-handle="true">
            {image ? (
              <span className="ds-widget-frame-symbol is-image">
                <img src={image} alt="" />
              </span>
            ) : (
              icon && (
                <span className="ds-widget-frame-symbol">
                  <Icon name={icon} />
                </span>
              )
            )}
            <span className="ds-widget-frame-title">{title}</span>
          </div>
          {actions.length > 0 && (
            <div className="ds-widget-frame-actions" data-widget-interactive="true">
              {actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  className="ds-widget-frame-action"
                  title={action.label}
                  aria-label={action.label}
                  disabled={action.disabled}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    action.onClick();
                  }}
                >
                  <Icon name={action.icon} />
                </button>
              ))}
            </div>
          )}
        </header>
      )}
      {frameless && showDragHandle && (
        <span
          className="ds-desktop-grip"
          data-widget-drag-handle="true"
          title={dragHandleLabel ?? title}
          aria-label={dragHandleLabel ?? title}
        />
      )}
      {frameless && actions.length > 0 && (
        <div className="ds-widget-frame-overlay-bar">
          <div className="ds-widget-frame-actions" data-widget-interactive="true">
            {actions.map((action) => (
              <button
                key={action.id}
                type="button"
                className="ds-widget-frame-action"
                title={action.label}
                aria-label={action.label}
                disabled={action.disabled}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  action.onClick();
                }}
              >
                <Icon name={action.icon} />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ds-widget-frame-body">{children}</div>
    </article>
  );
}
