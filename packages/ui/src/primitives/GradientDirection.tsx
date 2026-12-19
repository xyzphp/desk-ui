import { useId, useState } from 'react';
import { SegmentedControl } from '../shell/Pickers';

export const gradientAnchors = {
  topLeft: [0, 0],
  top: [50, 0],
  topRight: [100, 0],
  right: [100, 50],
  bottomRight: [100, 100],
  bottom: [50, 100],
  bottomLeft: [0, 100],
  left: [0, 50],
} as const;
export type GradientAnchor = keyof typeof gradientAnchors;
export type GradientLine = readonly [GradientAnchor, GradientAnchor];

export interface GradientDirectionProps {
  value: GradientLine;
  onChange: (line: GradientLine) => void;
  background: string;
  labels: { direction: string; start: string; end: string; points: Record<GradientAnchor, string> };
}

export function GradientDirection({ value, onChange, background, labels }: GradientDirectionProps) {
  const [active, setActive] = useState<'start' | 'end'>('start');
  const marker = useId();
  const [start, end] = value;
  const [x, y] = gradientAnchors[start];
  const [u, v] = gradientAnchors[end];
  const select = (point: GradientAnchor) => {
    const other = active === 'start' ? end : start;
    if (other === point) onChange([end, start]);
    else onChange(active === 'start' ? [point, end] : [start, point]);
    setActive(active === 'start' ? 'end' : 'start');
  };
  return (
    <div className="ds-gradient-direction" role="group" aria-label={labels.direction}>
      <div className="ds-gradient-map" style={{ background }}>
        <div className="ds-gradient-track">
          <svg aria-hidden="true" width="100%" height="100%">
            <defs>
              <marker
                id={marker}
                markerWidth="10"
                markerHeight="10"
                refX="5"
                refY="5"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M0 0 L10 5 L0 10 Z" fill="currentColor" />
              </marker>
            </defs>
            <line
              x1={x + '%'}
              y1={y + '%'}
              x2={(x + u) / 2 + '%'}
              y2={(y + v) / 2 + '%'}
              stroke="currentColor"
              strokeWidth="2"
              markerEnd={'url(#' + marker + ')'}
            />
            <line
              x1={(x + u) / 2 + '%'}
              y1={(y + v) / 2 + '%'}
              x2={u + '%'}
              y2={v + '%'}
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
          {(Object.keys(gradientAnchors) as GradientAnchor[]).map((point) => {
            const [left, top] = gradientAnchors[point];
            const label = labels[active] + ' · ' + labels.points[point];
            return (
              <button
                key={point}
                type="button"
                className="ds-gradient-anchor"
                title={label}
                aria-label={label}
                style={{ left: left + '%', top: top + '%' }}
                aria-pressed={point === (active === 'start' ? start : end)}
                data-endpoint={point === start ? 'start' : point === end ? 'end' : undefined}
                onClick={() => select(point)}
              />
            );
          })}
        </div>
      </div>
      <SegmentedControl
        variant="settings"
        aria-label={labels.direction}
        value={active}
        onChange={setActive}
        options={
          [
            { value: 'start', label: labels.start + ' · ' + labels.points[start] },
            { value: 'end', label: labels.end + ' · ' + labels.points[end] },
          ] as const
        }
      />
    </div>
  );
}
