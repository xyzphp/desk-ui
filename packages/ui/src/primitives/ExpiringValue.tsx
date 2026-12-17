import { useRef, type ComponentProps } from 'react';
import { cx } from '../foundation/cx';
import { useLabels } from '../foundation/ConfigProvider';
import { useControllable } from '../foundation/useControllable';
import { Button, IconButton } from './Button';
import { CountdownProgress } from './CountdownProgress';
import { useValueReel } from './RollingNumber';
import { useCopyFeedback, type CopyHandler } from './useCopyFeedback';

export interface ExpiringValueLabels {
  nextUpdate: string;
  updating: string;
  copy: (label: string) => string;
  show: string;
  hide: string;
}

export interface ExpiringValueProps extends Omit<ComponentProps<'div'>, 'children' | 'onCopy' | 'hidden'> {
  label: string;
  value: string;
  displayValue?: string;
  remainingMs: number;
  durationMs: number;
  hidden?: boolean;
  defaultHidden?: boolean;
  revealable?: boolean;
  onHiddenChange?: (hidden: boolean) => void;
  onCopy: CopyHandler;
  labels?: Partial<ExpiringValueLabels>;
}

/** Copyable temporary value with a controlled expiry indicator. */
export function ExpiringValue({
  label,
  value,
  displayValue = value,
  remainingMs,
  durationMs,
  hidden,
  defaultHidden = false,
  revealable = false,
  onHiddenChange,
  onCopy,
  labels: overrides,
  className,
  ...rest
}: ExpiringValueProps) {
  const labels = useLabels('expiringValue', overrides);
  const copyLabels = useLabels('copyButton');
  const [concealed, setConcealed] = useControllable(hidden, defaultHidden, onHiddenChange);
  const remaining = Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : 0;
  const seconds = Math.ceil(remaining / 1000);
  const { state, copy } = useCopyFeedback(value, onCopy);
  const disabled = !seconds || state === 'pending';
  const feedback = state === 'copied' ? copyLabels.copied : state === 'error' ? copyLabels.failed : '';
  const countdown = seconds
    ? `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
    : labels.updating;
  const displayed = !seconds ? labels.updating : concealed ? displayValue.replace(/\S/g, '•') : displayValue;
  const digitsRef = useRef<HTMLSpanElement>(null);
  useValueReel(digitsRef, displayed, { blur: !concealed && seconds > 0, duration: 220 });
  return (
    <div {...rest} className={cx('ds-expiring-value', className)}>
      <div className="ds-expiring-value-digits">
        <Button
          variant="quiet"
          size="sm"
          disabled={disabled}
          aria-label={labels.copy(label)}
          onClick={() => void copy()}
        >
          <span ref={digitsRef} className="ds-expiring-value-text">
            {displayed}
          </span>
        </Button>
        <div className="ds-expiring-value-actions">
          <IconButton
            variant="quiet"
            icon={state === 'copied' ? 'check' : 'copy'}
            disabled={disabled}
            label={feedback || labels.copy(label)}
            onClick={() => void copy()}
          />
          {revealable && (
            <IconButton
              variant="quiet"
              icon={concealed ? 'eye' : 'eye-off'}
              label={concealed ? labels.show : labels.hide}
              pressed={concealed}
              onClick={() => setConcealed(!concealed)}
            />
          )}
        </div>
      </div>
      <CountdownProgress
        label={feedback || labels.nextUpdate}
        progressLabel={`${label} ${labels.nextUpdate}`}
        remaining={remaining}
        duration={durationMs}
        valueText={countdown}
        tone={seconds > 0 && seconds <= 5 ? 'warning' : 'accent'}
      />
      <span className="ds-visually-hidden" role={state === 'error' ? 'alert' : 'status'}>
        {feedback}
      </span>
    </div>
  );
}
