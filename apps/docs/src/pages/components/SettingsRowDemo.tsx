import { useId, useState } from 'react';
import {
  AppMain, Button, Desktop, DocumentPane, FormSection, Input, InputNumber, NavItem, NavSidebar, Panel,
  SegmentedControl, Select, SettingsLayout, SettingsRow, Stack, Switch, Text, ThemePicker, WallpaperPicker,
} from '@xyzos/desk-ui';
import type { RainDensity, ThemeChoice, WallpaperName, WallpaperPickerOption } from '@xyzos/desk-ui';
import { useResolvedTheme } from '../../site/usePreferences';

const sample = new URL('../../assets/preview-lake.svg?no-inline', import.meta.url).pathname;
const coast = new URL('../../assets/preview-coast.svg?no-inline', import.meta.url).pathname;
const additionalWallpapers: WallpaperPickerOption[] = [{ id: 'coast', label: '海岸', poster: { light: coast } }];

export function EditableSettingsRowDemo() {
  const [name, setName] = useState('预览配置');
  const [mode, setMode] = useState('preview');
  return <Stack gap="sm">
    <SettingsRow label="名称" required tip="填写这份配置的显示名称">
      <Input aria-label="名称" required value={name} onChange={(event) => setName(event.currentTarget.value)}
        style={{ width: 280, maxWidth: '100%' }} />
    </SettingsRow>
    <SettingsRow label="模式">
      <Select aria-label="模式" value={mode} onChange={(event) => setMode(event.currentTarget.value)}
        style={{ width: 280, maxWidth: '100%' }}>
        <option value="preview">预览</option><option value="edit">编辑</option>
      </Select>
    </SettingsRow>
  </Stack>;
}

export function GroupedSettingsRowDemo() {
  const [enabled, setEnabled] = useState(true);
  const [seconds, setSeconds] = useState<number | null>(30);
  return (
    <FormSection label="刷新设置" columns={1} gap="none">
      <Panel flush muted>
        <SettingsRow grouped label="自动刷新" tip="开启后定期读取更新">
          <Switch aria-label="自动刷新" checked={enabled} onCheckedChange={setEnabled} />
        </SettingsRow>
        <SettingsRow grouped label="刷新间隔" tip="设置 5–300 秒之间的间隔">
          <InputNumber aria-label="刷新间隔" min={5} max={300} value={seconds} controls={false}
            disabled={!enabled} onValueChange={setSeconds} style={{ width: 100, maxWidth: '100%' }} />
          <Text tone="muted" size="sm">秒</Text>
        </SettingsRow>
      </Panel>
    </FormSection>
  );
}

export function WallpaperSettingsDemo() {
  const [wallpaper, setWallpaper] = useState<WallpaperName>('sequoia');
  const [custom, setCustom] = useState(false);
  const [additional, setAdditional] = useState<string>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scene, setScene] = useState('coast');
  const settingsId = useId();

  function selectPreset(value: WallpaperName) {
    setCustom(false);
    setAdditional(undefined);
    setWallpaper(value);
  }

  function selectImage() {
    setCustom(true);
    setAdditional(undefined);
  }

  return (
    <SettingsRow
      label="桌面壁纸"
      layout="stacked"
      actions={
        <>
          <Button icon="image-plus" onClick={selectImage}>
            使用示例图片
          </Button>
          {custom && (
            <Button icon="rotate-ccw" onClick={() => selectPreset('sequoia')}>
              恢复预设
            </Button>
          )}
        </>
      }
    >
      <WallpaperPicker
        presets={['sequoia', 'sonoma', 'aurora', 'dusk']}
        value={wallpaper}
        onChange={selectPreset}
        additional={{
          options: additionalWallpapers.map((option) => ({ ...option,
            poster: scene === 'lake' ? { light: sample } : option.poster,
            settings: { onClick: () => setSettingsOpen((open) => !open), expanded: settingsOpen,
              controls: settingsOpen ? settingsId : undefined },
          })),
          value: additional,
          onChange: (id) => {
            setCustom(false);
            setAdditional(id);
          },
        }}
        custom={{ url: custom ? sample : undefined, onClick: selectImage }}
      />
      {settingsOpen && (
        <SettingsRow id={settingsId} label="海岸设置">
          <SegmentedControl aria-label="背景场景" value={scene} onChange={setScene}
            options={[{ value: 'coast', label: '海岸' }, { value: 'lake', label: '湖景' }]} />
        </SettingsRow>
      )}
    </SettingsRow>
  );
}

export function RainWallpaperDemo() {
  const options = [
    { id: 'lake', label: '湖景', poster: { light: sample, nightTint: true } },
    { id: 'coast', label: '海岸', poster: { light: coast, nightTint: true } },
  ];
  const [selected, setSelected] = useState('lake');
  const [theme, setTheme] = useState<ThemeChoice>('light');
  const [rainEnabled, setRainEnabled] = useState(true);
  const [rainDensity, setRainDensity] = useState<RainDensity>('normal');
  const poster = options.find(({ id }) => id === selected)!.poster.light;
  return (
    <Stack gap="sm" data-theme={useResolvedTheme(theme)}>
      <Desktop
        wallpaperMedia={{ effect: 'rain', light: { poster }, dark: { poster }, nightTint: true, rainEnabled, rainDensity }}
        wallpaperMotion
        style={{ height: 180 }}
      />
      <ThemePicker variant="settings" value={theme} onChange={setTheme} />
      <SettingsRow label="动态水滴">
        <Switch aria-label="动态水滴" checked={rainEnabled} onCheckedChange={setRainEnabled} />
      </SettingsRow>
      <SettingsRow label="水滴密度">
        <SegmentedControl
          variant="settings"
          aria-label="水滴密度"
          value={rainDensity}
          onChange={setRainDensity}
          disabled={!rainEnabled}
          options={[
            { value: 'sparse', label: '稀疏' },
            { value: 'normal', label: '标准' },
            { value: 'dense', label: '密集' },
          ]}
        />
      </SettingsRow>
      <WallpaperPicker showPresets={false} additional={{ options, value: selected, onChange: setSelected }} />
    </Stack>
  );
}

export function SettingsRowDemo() {
  const [theme, setTheme] = useState<ThemeChoice>('auto');
  const [dock, setDock] = useState('system');
  const [section, setSection] = useState('appearance');
  const appearance = section === 'appearance';
  return <SettingsLayout menuTitle="系统设置" title={appearance ? '外观' : '桌面壁纸'} section={section} initialDetail>
    <NavSidebar title="系统设置" aria-label="系统设置">
      <NavItem icon="sun-moon" current={appearance} onClick={() => setSection('appearance')}>外观</NavItem>
      <NavItem icon="image" current={!appearance} onClick={() => setSection('wallpaper')}>桌面壁纸</NavItem>
    </NavSidebar>
    <AppMain data-theme={useResolvedTheme(theme)}>
      <DocumentPane>
        <div hidden={!appearance}>
          <Stack gap="sm">
            <SettingsRow label="主题模式"><ThemePicker variant="settings" value={theme} onChange={setTheme} /></SettingsRow>
            <SettingsRow label="程序坞样式">
              <SegmentedControl variant="settings" aria-label="程序坞样式" value={dock} onChange={setDock}
                options={[{ value: 'system', label: '跟随系统' }, { value: 'windows', label: 'Windows' }, { value: 'macos', label: 'macOS' }]} />
            </SettingsRow>
          </Stack>
        </div>
        <div hidden={appearance}><WallpaperSettingsDemo /></div>
      </DocumentPane>
    </AppMain>
  </SettingsLayout>;
}
