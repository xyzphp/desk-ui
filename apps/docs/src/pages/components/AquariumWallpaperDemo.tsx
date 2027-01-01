import { useState } from 'react';
import { useResolvedTheme } from '../../site/usePreferences';
import {
  CheckboxGroup, Desktop, Inline, Range, SegmentedControl, SettingsRow, Stack, Switch, ThemePicker, useLocale,
  type AquariumOptions, type AquariumSpecies, type ThemeChoice,
} from '@xyzos/desk-ui';

const asset = (name: string) => new URL(`../../../../../packages/ui/src/shell/wallpapers/assets/${name}`, import.meta.url).pathname;
const light = { poster: asset('aquarium-day.webp') };
const dark = { poster: asset('aquarium-night.webp') };
const sprites = {
  blue_tang: asset('aquarium-fish-blue-tang.webp'),
  yellow_tang: asset('aquarium-fish-yellow-tang.webp'),
  clownfish: asset('aquarium-fish-clownfish.webp'),
};

export function AquariumWallpaperDemo() {
  const english = useLocale() === 'en-US';
  const labels = english
    ? { fish: 'Fish species', count: 'Fish count', size: 'Bubble size', density: 'Bubble density (including mouth bubbles)', motion: 'Motion',
        blue_tang: 'Blue tang', yellow_tang: 'Yellow tang', clownfish: 'Clownfish' }
    : { fish: '鱼的种类', count: '鱼的数量', size: '气泡大小', density: '气泡密度（含鱼嘴气泡）', motion: '动态效果',
        blue_tang: '蓝倒吊', yellow_tang: '黄倒吊', clownfish: '小丑鱼' };
  const [theme, setTheme] = useState<ThemeChoice>('light');
  const [motion, setMotion] = useState(true);
  const [options, setOptions] = useState<AquariumOptions>({
    fishSpecies: ['blue_tang', 'yellow_tang', 'clownfish'], fishCount: 18, bubbleSize: 100, bubbleDensity: 55,
  });
  return (
    <Stack gap="sm" data-theme={useResolvedTheme(theme)}>
      <Desktop wallpaperMedia={{ light, dark, effect: 'aquarium', aquarium: { ...options, sprites, vectorFish: true } }}
        wallpaperMotion={motion} style={{ height: 260 }} />
      <ThemePicker variant="settings" value={theme} onChange={setTheme} />
      <SettingsRow label={labels.motion}><Switch aria-label={labels.motion} checked={motion} onCheckedChange={setMotion} /></SettingsRow>
      <SettingsRow label={english ? 'Performance' : '性能'}>
        <SegmentedControl variant="settings" aria-label={english ? 'Performance' : '性能'} disabled={!motion}
          value={options.performanceMode ?? 'balanced'}
          options={(['eco', 'balanced', 'smooth'] as const).map((value, i) => ({ value,
            label: (english ? ['Eco', 'Balanced', 'Smooth'] : ['节能', '均衡', '流畅'])[i]!,
          }))} onChange={(performanceMode) => setOptions({ ...options, performanceMode })} />
      </SettingsRow>
      <CheckboxGroup label={labels.fish} value={options.fishSpecies}
        options={(['blue_tang', 'yellow_tang', 'clownfish'] as const).map((species) => ({
          value: species, label: labels[species], disabled: options.fishSpecies.length === 1 && options.fishSpecies.includes(species),
        }))}
        onValueChange={(fishSpecies) => setOptions({ ...options, fishSpecies: fishSpecies as AquariumSpecies[] })} />
      {([
        ['fishCount', labels.count, 1, 48], ['bubbleSize', labels.size, 50, 200], ['bubbleDensity', labels.density, 0, 100],
      ] as const).map(([field, label, min, max]) => (
        <SettingsRow key={field} label={label}>
          <Inline>
            <Range aria-label={label} min={min} max={max} value={options[field]}
              onValueChange={(value) => setOptions({ ...options, [field]: value })} />
            <output>{options[field]}{field === 'bubbleSize' ? '%' : ''}</output>
          </Inline>
        </SettingsRow>
      ))}
    </Stack>
  );
}
