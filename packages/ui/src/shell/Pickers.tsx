import { useLayoutEffect, useRef, useState, type ComponentProps, type DragEvent } from 'react';
import { PhoneChoice, usePhoneChoices } from '../layout/SettingsLayout';
import { cx } from '../foundation/cx';
import { useLabels } from '../foundation/ConfigProvider';
import { Icon, type IconName } from '../foundation/Icon';
import { useSlidingIndicator } from '../foundation/useSlidingIndicator';
import { insertionIndex, reorderIds } from '../layout/sortableModel';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { wallpaperImage, wallpaperPosterStyle, wallpapers, type WallpaperName, type WallpaperPoster } from './Desktop';

// 图片壁纸缩略图上的深色渐变，让叠加的文字在亮图上也可读。
const IMAGE_SHADE =
  'linear-gradient(180deg, color-mix(in srgb, var(--ds-glass-ink) 2%, transparent), ' +
  'color-mix(in srgb, var(--ds-glass-ink) 48%, transparent))';

export interface SegmentedContextAction {
  label: string;
  icon?: IconName;
  disabled?: boolean;
  onClick: () => void;
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  description?: string;
  disabled?: boolean;
  contextAction?: SegmentedContextAction;
}

function escapeAttrValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  /** 首次挂载时的起始值；跨视图重新挂载控件时，让滑块从上一个选项无缝滑入当前值。 */
  initialValue?: T;
  onChange: (value: T) => void;
  /** 提供时允许拖动或用 Ctrl+Shift+方向键调整顺序，选中值由调用方独立控制。 */
  onReorder?: (values: readonly T[]) => void;
  'aria-label': string;
  className?: string;
  disabled?: boolean;
  variant?: 'default' | 'settings' | 'overlay' | 'navigation' | 'panes';
  /** 只显示图标，名称改为无障碍名称与悬停提示；每个选项都要提供 icon。 */
  iconOnly?: boolean;
}

/** 分段控件（跟随系统 / Windows / macOS）。选项是切换按钮，当前项 aria-pressed。 */
export function SegmentedControl<T extends string>({
  options,
  value,
  initialValue,
  onChange,
  onReorder,
  className,
  variant,
  disabled,
  iconOnly = false,
  ...rest
}: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ source: T; target?: T; after?: boolean }>();
  const [menu, setMenu] = useState<{ value: T; x: number; y: number }>();
  const menuOption = menu && !disabled ? options.find((item) => item.value === menu.value && !item.disabled) : undefined;
  const action = menuOption?.contextAction;
  const sortable = !!onReorder && !disabled && options.length > 1;
  const order = options.map((item) => item.value);
  const orderKey = order.join('\0');
  const keyboardSource = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    const button = keyboardSource.current;
    if (!button) return;
    keyboardSource.current = null;
    if (button.ownerDocument.activeElement === button.ownerDocument.body) button.focus();
  }, [orderKey]);
  const move = (source: T, to: number) => {
    const locked = new Set(options.filter((item) => item.disabled).map((item) => item.value));
    return reorderIds(order, source, to, locked);
  };
  const handleDrag = (event: DragEvent<HTMLDivElement>) => {
    if (!drag || !sortable || !event.dataTransfer.types.includes('application/x-ds-segment')) return;
    event.preventDefault();
    event.stopPropagation();
    // 在按钮间隙或控件的上下内边距松手时，吸附到最近的按钮。
    let button = (event.target as Element).closest<HTMLButtonElement>('button[data-segment-value]');
    if (!button) {
      let nearest = Infinity;
      for (const candidate of event.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-segment-value]')) {
        const rect = candidate.getBoundingClientRect();
        const horizontal = Math.max(rect.left - event.clientX, event.clientX - rect.right, 0);
        const vertical = Math.max(rect.top - event.clientY, event.clientY - rect.bottom, 0);
        const distance = Math.hypot(horizontal, vertical);
        if (distance < nearest) {
          nearest = distance;
          button = candidate;
        }
      }
    }
    const target = order.find((id) => id === button?.dataset.segmentValue);
    if (!button || target === undefined) return;
    const rect = button.getBoundingClientRect();
    const after = event.clientX >= rect.left + rect.width / 2;
    const next = move(drag.source, insertionIndex(order, drag.source, target, after));
    if (event.type === 'drop') {
      setDrag(undefined);
      if (next !== order) onReorder(next);
      return;
    }
    event.dataTransfer.dropEffect = next === order ? 'none' : 'move';
    const marker = next === order ? undefined : target;
    if (marker !== drag.target || after !== drag.after) setDrag({ source: drag.source, target: marker, after });
  };
  const initialSelector =
    initialValue !== undefined && initialValue !== value
      ? `button[data-segment-value="${escapeAttrValue(initialValue)}"]`
      : undefined;
  const { indicatorRef, hasIndicator } = useSlidingIndicator(groupRef, {
    selector: 'button[aria-pressed="true"]',
    initialSelector,
    axis: 'both',
    deps: [value, orderKey, variant],
  });
  const choices = usePhoneChoices();
  useLayoutEffect(() => {
    const group = groupRef.current;
    if (variant !== 'panes' || !group) return;
    const reveal = () => {
      const active = group.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
      if (!active || group.scrollWidth <= group.clientWidth) return;
      const item = active.getBoundingClientRect();
      const bounds = group.getBoundingClientRect();
      if (item.left < bounds.left) group.scrollLeft += item.left - bounds.left;
      else if (item.right > bounds.right) group.scrollLeft += item.right - bounds.right;
    };
    reveal();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(reveal);
    observer.observe(group);
    return () => observer.disconnect();
  }, [variant, value, orderKey]);
  if (choices && variant === 'settings' && !iconOnly && !onReorder && !options.some((option) => option.contextAction)) {
    return <PhoneChoice page={choices} title={rest['aria-label']} options={options} disabled={disabled} value={value} onChange={onChange} />;
  }
  const control = (
    <div
      ref={groupRef}
      className={cx(
        'ds-segmented',
        variant && variant !== 'default' && `ds-segmented--${variant}`,
        iconOnly && 'ds-segmented--icons',
        hasIndicator && 'has-indicator',
        className,
      )}
      role="group"
      aria-label={rest['aria-label']}
      onDragOver={handleDrag}
      onDrop={handleDrag}
      onDragLeave={(event) => {
        if (drag?.target !== undefined && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDrag({ source: drag.source });
        }
      }}
    >
      <span ref={indicatorRef} className="ds-segmented-indicator" aria-hidden="true" />
      {options.map((option, index) => (
        <button
          key={option.value}
          type="button"
          data-segment-value={option.value}
          draggable={sortable && !option.disabled ? true : undefined}
          data-dragging={drag?.source === option.value || undefined}
          data-insert={drag?.target === option.value ? (drag.after ? 'after' : 'before') : undefined}
          disabled={disabled || option.disabled}
          aria-label={option.description ?? (iconOnly ? option.label : undefined)}
          title={option.description ?? (iconOnly ? option.label : undefined)}
          aria-pressed={option.value === value}
          aria-keyshortcuts={sortable ? 'Control+Shift+ArrowLeft Control+Shift+ArrowRight' : undefined}
          onDragStart={(event) => {
            if (!sortable || option.disabled) return;
            event.stopPropagation();
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('application/x-ds-segment', 'move');
            setDrag({ source: option.value });
          }}
          onDragEnd={() => setDrag(undefined)}
          onContextMenu={(event) => {
            if (!option.contextAction || disabled || option.disabled) return;
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.focus({ preventScroll: true });
            setMenu({ value: option.value, x: event.clientX, y: event.clientY });
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.altKey || event.metaKey) return;
            if (option.contextAction && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
              event.preventDefault();
              event.stopPropagation();
              const rect = event.currentTarget.getBoundingClientRect();
              setMenu({ value: option.value, x: rect.left, y: rect.bottom });
              return;
            }
            if (!sortable || !event.ctrlKey || !event.shiftKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
            event.preventDefault();
            event.stopPropagation();
            const next = move(option.value, index + (event.key === 'ArrowLeft' ? -1 : 1));
            if (next !== order) {
              keyboardSource.current = event.currentTarget;
              onReorder(next);
            }
          }}
          onClick={() => onChange(option.value)}
        >
          {option.icon && <Icon name={option.icon} size={16} />}
          {!(iconOnly && option.icon) && option.label}
        </button>
      ))}
    </div>
  );
  return (
    <>
      {control}
      {menu && menuOption && action && (
        <ContextMenu x={menu.x} y={menu.y} aria-label={menuOption.label} onClose={() => setMenu(undefined)}>
          <ContextMenuItem
            icon={action.icon}
            disabled={action.disabled}
            onClick={() => {
              setMenu(undefined);
              action.onClick();
            }}
          >
            {action.label}
          </ContextMenuItem>
        </ContextMenu>
      )}
    </>
  );
}

export type ThemeChoice = 'auto' | 'light' | 'dark';

const themeOptions: ThemeChoice[] = ['auto', 'light', 'dark'];

export interface ThemePickerProps {
  value: ThemeChoice;
  onChange: (value: ThemeChoice) => void;
  variant?: 'cards' | 'settings';
}

/** 外观选择卡片（自动 / 浅色 / 深色），带色块预览。 */
export function ThemePicker({ value, onChange, variant = 'cards' }: ThemePickerProps) {
  const labels = useLabels('themePicker');
  if (variant === 'settings') {
    const choices: ThemeChoice[] = ['light', 'dark', 'auto'];
    return (
      <SegmentedControl
        variant="settings"
        aria-label={labels.label}
        value={value}
        onChange={onChange}
        options={choices.map((choice) => ({ value: choice, label: labels[choice] }))}
      />
    );
  }
  return (
    <div className="ds-theme-picker">
      {themeOptions.map((option) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>
          <span className={cx('ds-swatch', `ds-swatch--${option}`)} />
          {labels[option]}
        </button>
      ))}
    </div>
  );
}

export interface AccentPickerProps {
  colors: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  variant?: 'default' | 'settings';
}

/** 强调色圆点选择。 */
export function AccentPicker({ colors, value, onChange, variant }: AccentPickerProps) {
  const labels = useLabels('accentPicker');
  return (
    <div
      className={cx('ds-accent-picker', variant === 'settings' && 'ds-accent-picker--settings')}
      role="group"
      aria-label={labels.label}
    >
      {colors.map((color) => (
        <button
          key={color.value}
          type="button"
          style={{ background: color.value }}
          aria-label={color.label}
          title={color.label}
          aria-pressed={color.value === value}
          onClick={() => onChange(color.value)}
        />
      ))}
    </div>
  );
}

export interface WallpaperPickerOption {
  id: string;
  label: string;
  poster: WallpaperPoster;
  settings?: {
    onClick: NonNullable<ComponentProps<'button'>['onClick']>;
    expanded?: boolean;
    controls?: string;
  };
}

export type WallpaperPickerProps = {
  value?: WallpaperName;
  disabled?: boolean;
  presets?: readonly WallpaperName[];
  custom?: { url?: string; selected?: boolean; onClick: () => void };
  additional?: {
    options: readonly WallpaperPickerOption[];
    value?: string;
    onChange: (id: string) => void;
  };
} & (
  | { showPresets?: true; onChange: (value: WallpaperName) => void }
  | { showPresets: false; onChange?: never }
);

/** 壁纸缩略图选择。 */
export function WallpaperPicker({ value, disabled, presets = wallpapers, onChange, custom, additional, showPresets = true }: WallpaperPickerProps) {
  const labels = useLabels('wallpaperPicker');
  const image = wallpaperImage(custom?.url);
  const additionalSelected = additional?.options.some((option) => option.id === additional.value);
  const customSelected = !additionalSelected && !!image && custom?.selected !== false;
  return (
    <div
      className={cx(
        'ds-wallpaper-picker',
        (custom || additional?.options.some((option) => option.settings)) && 'ds-wallpaper-picker--settings',
        !showPresets && 'ds-wallpaper-picker--collection',
      )}
      role="group"
      aria-label={labels.label}
    >
      {showPresets && presets.map((name) => (
        <button
          key={name}
          type="button"
          className={`ds-wallpaper-option ds-wp-${name}`}
          aria-label={labels[name]}
          title={labels[name]}
          aria-pressed={!additionalSelected && !customSelected && name === value}
          disabled={disabled}
          onClick={() => onChange?.(name)}
        >
          <span>{labels[name]}</span>
        </button>
      ))}
      {additional?.options.map(({ id, label, poster, settings }) => (
        <div key={`additional:${id}`} className="ds-wallpaper-tile">
          <button
            type="button"
            className="ds-wallpaper-option ds-wallpaper-poster"
            aria-label={label}
            title={label}
            aria-pressed={id === additional.value}
            disabled={disabled}
            onClick={() => additional.onChange(id)}
            style={wallpaperPosterStyle(poster)}
          >
            <span>{label}</span>
          </button>
          {settings && (
            <button
              type="button"
              className="ds-wallpaper-settings"
              aria-label={labels.settings(label)}
              title={labels.settings(label)}
              aria-expanded={settings.expanded}
              aria-controls={settings.controls}
              disabled={disabled}
              onClick={settings.onClick}
            >
              <Icon name="settings-2" />
            </button>
          )}
        </div>
      ))}
      {custom && (
        <button
          type="button"
          className="ds-wallpaper-custom"
          aria-pressed={customSelected}
          aria-label={image ? labels.useCustom : labels.addCustom}
          disabled={disabled}
          onClick={custom.onClick}
          style={
            image
              ? { backgroundImage: `${IMAGE_SHADE}, ${image}` }
              : undefined
          }
        >
          <Icon name={customSelected ? 'check' : image ? 'image' : 'plus'} />
          <span>{labels.custom}</span>
        </button>
      )}
    </div>
  );
}

export interface CalendarProps extends ComponentProps<'div'> {
  /** 高亮"今天"的日期，缺省为当前日期。 */
  today?: Date;
}

/** 月历：上下月切换、周标题、今日高亮、相邻月份淡化。 */
export function Calendar({ today = new Date(), className, ...rest }: CalendarProps) {
  const labels = useLabels('calendar');
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const offset = cursor.getDay();
  const days = Array.from({ length: 42 }, (_, i) => new Date(year, month, i - offset + 1));
  const move = (step: number) => setCursor(new Date(year, month + step, 1));
  return (
    <div className={className} {...rest}>
      <div className="ds-calendar-head">
        <button type="button" aria-label={labels.previous} onClick={() => move(-1)}>
          <Icon name="chevron-left" />
        </button>
        <span>{labels.title(year, month + 1)}</span>
        <button type="button" aria-label={labels.next} onClick={() => move(1)}>
          <Icon name="chevron-right" />
        </button>
      </div>
      <div className="ds-calendar-grid">
        {labels.weekdays.map((d, index) => (
          <div key={index} className="ds-calendar-weekday">
            {d}
          </div>
        ))}
        {days.map((d) => (
          <div
            key={d.toISOString()}
            className={cx(
              'ds-calendar-day',
              d.getMonth() !== month && 'is-muted',
              d.toDateString() === today.toDateString() && 'is-today',
            )}
          >
            {d.getDate()}
          </div>
        ))}
      </div>
    </div>
  );
}

/** 加载指示。 */
export function Spinner({ label, className }: { label?: string; className?: string }) {
  const labels = useLabels('spinner');
  return <span className={cx('ds-spinner', className)} role="status" aria-label={label ?? labels.loading} />;
}
