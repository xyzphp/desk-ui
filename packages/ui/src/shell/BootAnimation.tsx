import type { ComponentProps } from 'react';
import { useLabels } from '../foundation/ConfigProvider';
import { cx } from '../foundation/cx';
import type { LabelOverrides } from '../foundation/locale';

export const bootAnimations = ['windows', 'orbital', 'aurora', 'prism', 'ripple', 'cube', 'cube3'] as const;
export type BootAnimationName = (typeof bootAnimations)[number];

export interface BootAnimationPickerLabels {
  label: string;
  windows: string;
  orbital: string;
  aurora: string;
  prism: string;
  ripple: string;
  cube: string;
  cube3: string;
}

const cubeFaces = ['front', 'back', 'right', 'left', 'top', 'bottom'] as const;
const cube2Layers = ['top', 'bottom'] as const;
const cube3Layers = ['top', 'mid', 'bottom'] as const;

export interface BootAnimationMarkProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** 动画样式；缺省为极光流体（aurora）。 */
  variant?: BootAnimationName;
  /** md 用于全屏启动页，sm 用于设置页缩略预览卡片。 */
  size?: 'sm' | 'md';
}

/** 启动页核心加载图形：纯 CSS 结构，切换阶段时不重挂、不依赖图片。 */
export function BootAnimationMark({ variant = 'aurora', size = 'md', className, ...rest }: BootAnimationMarkProps) {
  return (
    <div
      {...rest}
      className={cx('ds-boot-mark', size === 'sm' && 'ds-boot-mark--sm', className)}
      data-boot-animation={variant}
      aria-hidden="true"
    >
      {variant === 'cube' ? (
        <span className="ds-cube-scene">
          {cube2Layers.map((layer) => (
            <span key={layer} className={`ds-cube-layer ds-cube-layer--${layer}`}>
              {cubeFaces.map((face) => (
                <i key={face} className={`ds-cube-face ds-cube-face--${face}`} />
              ))}
            </span>
          ))}
        </span>
      ) : variant === 'cube3' ? (
        <span className="ds-cube3-scene">
          {cube3Layers.map((layer) => (
            <span key={layer} className={`ds-cube3-layer ds-cube3-layer--${layer}`}>
              {cubeFaces.map((face) => (
                <i key={face} className={`ds-cube3-face ds-cube3-face--${face}`} />
              ))}
            </span>
          ))}
        </span>
      ) : (
        <>
          <i />
          <i />
          <i />
          <i />
        </>
      )}
    </div>
  );
}

export interface BootAnimationPickerProps {
  value: BootAnimationName;
  onChange: (value: BootAnimationName) => void;
  presets?: readonly BootAnimationName[];
  disabled?: boolean;
  labels?: LabelOverrides<BootAnimationPickerLabels>;
  className?: string;
}

/** 启动加载动画缩略选择器：在跟随当前浅 / 深色主题与强调色的卡片网格中实时预览并选择特效。 */
export function BootAnimationPicker({
  value,
  onChange,
  presets = bootAnimations,
  disabled,
  labels: overrides,
  className,
}: BootAnimationPickerProps) {
  const labels = useLabels('bootAnimationPicker', overrides);
  return (
    <div className={cx('ds-boot-picker', className)} role="group" aria-label={labels.label}>
      {presets.map((name) => (
        <button
          key={name}
          type="button"
          className="ds-boot-picker-option"
          aria-pressed={name === value}
          disabled={disabled}
          onClick={() => onChange(name)}
        >
          <span className="ds-boot-picker-stage ds-boot-surface" aria-hidden="true">
            <BootAnimationMark variant={name} size="sm" />
            <span className="ds-boot-picker-track">
              <span className="ds-boot-picker-fill" />
            </span>
          </span>
          <span className="ds-boot-picker-label">{labels[name]}</span>
        </button>
      ))}
    </div>
  );
}
