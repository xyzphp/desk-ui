import { SettingsRow } from '../layout/Nav';
import { Inline } from '../layout/Spacing';
import { Range } from '../primitives/Field';
import { SegmentedControl } from './Pickers';
import type { SpotSettings } from './softLight';

export interface SoftLightControlsProps {
  value: SpotSettings;
  onChange: (patch: Partial<SpotSettings>) => void;
  labels: Record<keyof SpotSettings | 'scattered' | 'edges' | SpotSettings['spotMotion'], string>;
  grouped?: boolean;
}

export function SoftLightControls({ value, onChange, labels, grouped }: SoftLightControlsProps) {
  return <>
    <SettingsRow grouped={grouped} label={labels.spotLayout}>
      <SegmentedControl
        variant="settings"
        aria-label={labels.spotLayout}
        options={[
          { value: 'scattered', label: labels.scattered },
          { value: 'edges', label: labels.edges },
        ] as const}
        value={value.spotLayout}
        onChange={(spotLayout) => onChange({ spotLayout })}
      />
    </SettingsRow>
    <SettingsRow grouped={grouped} label={labels.spotMotion}>
      <SegmentedControl
        variant="settings"
        aria-label={labels.spotMotion}
        options={(['still', 'slow', 'normal'] as const).map((key) => ({ value: key, label: labels[key] }))}
        value={value.spotMotion}
        onChange={(spotMotion) => onChange({ spotMotion })}
      />
    </SettingsRow>
    {(['spotCount', 'spotSize'] as const).map((field) => {
      const count = field === 'spotCount';
      const text = String(value[field]) + (count ? '' : '%');
      return (
        <SettingsRow key={field} grouped label={labels[field]}>
          <Inline wrap={false}>
            <Range
              aria-label={labels[field]}
              aria-valuetext={text}
              min={count ? 2 : 60}
              max={count ? 6 : 140}
              value={value[field]}
              onValueChange={(next) => onChange({ [field]: next })}
            />
            <output>{text}</output>
          </Inline>
        </SettingsRow>
      );
    })}
  </>;
}
