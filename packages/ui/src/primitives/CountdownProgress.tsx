import type { ComponentProps } from 'react';
import { cx } from '../foundation/cx';
import { Progress, type DisplayTone } from './Display';

export interface CountdownProgressProps extends Omit<ComponentProps<'div'>, 'children'> {
  label: string;
  remaining: number;
  duration: number;
  valueText: string;
  progressLabel?: string;
  tone?: DisplayTone;
}

/** Controlled countdown display. The caller owns the clock and refresh operation. */
export function CountdownProgress({
  label,
  remaining,
  duration,
  valueText,
  progressLabel = label,
  tone = 'accent',
  className,
  ...rest
}: CountdownProgressProps) {
  return (
    <div {...rest} className={cx('ds-countdown-progress', className)}>
      <div className="ds-countdown-progress-head">
        <span>{label}</span>
        <time aria-live="off">{valueText}</time>
      </div>
      <Progress
        label={progressLabel}
        value={remaining}
        max={duration}
        valueText={valueText}
        tone={tone}
        showValue={false}
        size="sm"
      />
    </div>
  );
}
