import { useImperativeHandle, useRef, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../foundation/cx';
import { Icon, type IconName } from '../foundation/Icon';
import { useElementDark } from '../foundation/useElementDark';
import { desktopGlassMaterial, resolveDesktopCardStyle, useDesktop, type DesktopCardStyle } from './Desktop';
import type { DesktopCardAction } from './DesktopCard';
import { useDesktopCardTilt } from './useDesktopCardTilt';
import { useGlassRefraction, withRefraction } from './useGlassRefraction';

export interface DesktopWidgetFrameProps extends Omit<ComponentProps<'article'>, 'title'> {
  title: string;
  icon?: IconName;
  image?: string;
  /** Compact density for 1x1 / 2x1 cells. */
  compact?: boolean;
  /** Edge-to-edge body without visible header (hover action buttons remain reachable). */
  frameless?: boolean;
  /** Shows a subtle top drag pill in frameless mode. */
  showDragHandle?: boolean;
  dragHandleLabel?: string;
  /** Disables SVG refraction & 3D tilt (useful when hosting sandboxed iframes). */
  disableRefraction?: boolean;
  actions?: readonly DesktopCardAction[];
  cardStyle?: DesktopCardStyle;
  tilt?: boolean;
  children?: ReactNode;
}

/** Desktop grid widget glass container reusing DesktopCard materials and refraction. */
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
  const refractive = !disableRefraction && resolveDesktopCardStyle(preferred, dark) === 'refractive';
  const material = desktopGlassMaterial(preferred, dark);
  const tiltEnabled = !disableRefraction && (tilt ?? (refractive || material === 'liquid' || material === 'clear'));
  useDesktopCardTilt(root, tiltEnabled);
  const refraction = useGlassRefraction(root, {
    enabled: refractive,
    pointer: true,
    materialKey: `widget|${material}`,
  });

  return (
    <article
      {...rest}
      ref={root}
      aria-label={rest['aria-label'] ?? title}
      style={withRefraction(rest.style, refraction)}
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
      data-card-refraction-fallback={refractive && !refraction.active && !refraction.reduced ? 'true' : undefined}
      data-card-tilt={tiltEnabled || undefined}
    >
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
      {frameless && (showDragHandle || actions.length > 0) && (
        <div className="ds-widget-frame-overlay-bar">
          {showDragHandle && (
            <span
              className="ds-widget-frame-drag-pill"
              data-widget-drag-handle="true"
              title={dragHandleLabel ?? title}
              aria-label={dragHandleLabel ?? title}
            >
              <Icon name="grip-horizontal" />
            </span>
          )}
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
        </div>
      )}
      <div className="ds-widget-frame-body">{children}</div>
    </article>
  );
}
