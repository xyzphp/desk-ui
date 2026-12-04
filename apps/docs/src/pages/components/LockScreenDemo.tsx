import { useEffect, useRef, useState } from 'react';
import { Desktop, LockScreen, SegmentedControl, Stack, Text, resolveDesktopCardStyle, useDesktop, type DesktopCardStyle } from '@xyzos/desk-ui';

export function LockScreenDemo({ requiresPassword }: { requiresPassword: boolean }) {
  const { dark } = useDesktop();
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [result, setResult] = useState('');
  const [cardStyle, setCardStyle] = useState<DesktopCardStyle>('frosted');
  const [surface, setSurface] = useState<'card' | 'fullscreen'>('card');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), attempts = useRef(0), screen = useRef<HTMLElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  return <Stack gap="lg">
    <SegmentedControl aria-label="锁屏材质" value={resolveDesktopCardStyle(cardStyle, dark === true)} onChange={setCardStyle} options={[
      { value: 'frosted', label: '毛玻璃' },
      { value: 'liquid', label: '液态玻璃', disabled: !dark },
      { value: 'clear', label: '通透玻璃', disabled: !dark },
    ]} />
    <SegmentedControl aria-label="玻璃覆盖范围" value={surface} onChange={setSurface} options={[
      { value: 'card', label: '账号卡片' }, { value: 'fullscreen', label: '全屏遮罩' },
    ]} />
    <Desktop wallpaper="forest" wallpaperMotion cardStyle={cardStyle} style={{ height: 640 }}>
      <LockScreen ref={screen} label="锁屏示例" name="示例用户" time="15:42" date="11月5日 星期四" dateTime="15:42"
        busy={busy} error={error} requiresPassword={requiresPassword} surface={surface}
        onUnlock={(event) => {
          event.currentTarget.reset(); setBusy(true); setError(''); setResult(''); attempts.current++;
          timer.current = setTimeout(() => {
            setBusy(false);
            if (requiresPassword && attempts.current === 1) setError('示例模拟验证失败，请再次尝试。');
            else setResult('已触发示例解锁回调');
          }, 700);
        }} onSignOut={() => {
          screen.current?.querySelector('form')?.reset(); setError(''); setResult('已触发示例退出回调');
        }} />
    </Desktop>
    {result && <Text tone="muted" role="status">{result}</Text>}
  </Stack>;
}
