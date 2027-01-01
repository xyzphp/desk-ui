import { useState } from 'react';
import { Desktop, Stack, Switch, WallpaperPicker, useLocale, type WallpaperName } from '@xyzos/desk-ui';

export function WallpaperDemo() {
  const english = useLocale() === 'en-US';
  const [wallpaper, setWallpaper] = useState<WallpaperName>('sequoia');
  const [busy, setBusy] = useState(false);
  const [motion, setMotion] = useState(false);
  return (
    <Stack gap="sm">
      <Desktop wallpaper={wallpaper} wallpaperMotion={motion} style={{ height: 180 }} />
      <WallpaperPicker value={wallpaper} onChange={setWallpaper} disabled={busy} />
      <Switch checked={motion} onCheckedChange={setMotion}>
        {english ? 'Live wallpaper' : '动态壁纸'}
      </Switch>
      <Switch checked={busy} onCheckedChange={setBusy}>
        {english ? 'Simulate saving' : '模拟壁纸保存中'}
      </Switch>
    </Stack>
  );
}
