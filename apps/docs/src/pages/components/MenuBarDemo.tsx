import { useId, useRef, useState, type ReactNode } from 'react';
import {
  Button, Calendar, Desktop, MenuBar, MenuBarApp, MenuBarClock, MenuBarIconButton, MenuBarLogo,
  MenuItem, MenuSeparator, Popover, PopoverTitle, ShowDesktopButton, ThemePicker, WorkspaceModeSwitch,
  useDesktop, useLocale, type ThemeChoice,
} from '@xyzos/desk-ui';
import { useClock } from '../../site/useClock';
import { useResolvedTheme } from '../../site/usePreferences';
import { usePreviewWidth } from './usePreviewWidth';
import avatar from '../../assets/preview-lake.svg?no-inline';

interface MenuBarDemoProps {
  windows?: boolean;
  phone?: boolean;
  align?: 'center' | 'left';
  message?: string;
  children?: ReactNode;
}

export function MenuBarDemo({ windows, phone, align, message, children }: MenuBarDemoProps) {
  const english = useLocale() === 'en-US';
  const desktop = useDesktop();
  const { ref, width } = usePreviewWidth<HTMLDivElement>();
  const compactTray = windows && Boolean(children) && width < 520;
  const clock = useClock();
  const [panel, setPanel] = useState<'system' | 'control' | 'calendar'>();
  const [theme, setTheme] = useState<ThemeChoice>();
  const resolved = useResolvedTheme(theme ?? 'auto');
  const dark = theme ? resolved === 'dark' : desktop.dark;
  const [focus, setFocus] = useState<'first' | 'last'>('first');
  const [action, setAction] = useState('');
  const [app, setApp] = useState(false);
  const [mode, setMode] = useState('desktop');
  const [modes, setModes] = useState([
    { value: 'desktop', label: english ? 'Desktop' : '桌面' },
    { value: 'admin', label: english ? 'Admin' : '后台' },
  ]);
  const logo = useRef<HTMLButtonElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const calendar = useRef<HTMLButtonElement>(null);
  const id = useId();
  const systemLabel = english ? 'System menu' : '系统菜单';
  const controlLabel = english ? 'Control Center' : '控制中心';
  const homeLabel = english ? 'Show desktop' : '显示桌面';
  const close = () => setPanel(undefined);
  const showDesktop = () => {
    setApp(false);
    setAction(homeLabel);
    setMode('desktop');
    close();
  };
  const controls = <MenuBarIconButton ref={control} icon="sliders-horizontal" label={controlLabel}
    aria-haspopup="dialog" aria-expanded={panel === 'control'}
    onClick={() => setPanel(panel === 'control' ? undefined : 'control')} />;
  const switchTheme = <MenuBarIconButton icon={dark ? 'sun' : 'moon'} label={english ? 'Switch theme' : '切换主题'}
    onClick={() => setTheme(dark ? 'light' : 'dark')} />;
  return (
    <Desktop ref={ref} data-theme={dark ? 'dark' : 'light'} cardStyle={desktop.cardStyle} data-phone={phone}
      data-phone-app={(phone && app) || undefined} dockStyle={windows ? 'windows' : 'macos'} dockAlign={align}
      wallpaper={windows ? 'sonoma' : 'sequoia'} style={{ height: 300, maxWidth: phone ? 390 : undefined }}>
      <MenuBar data-compact={phone || undefined}
        island={phone ? {
          label: systemLabel, status: controls,
          home: app ? { label: homeLabel, onSelect: showDesktop } : undefined,
        } : undefined}
        left={!phone && !windows && <>
          <MenuBarLogo ref={logo} aria-label={systemLabel} aria-haspopup="menu" aria-expanded={panel === 'system'}
            aria-controls={panel === 'system' ? id : undefined} active={panel === 'system'} avatar={avatar}
            onClick={() => { setFocus('first'); setPanel(panel === 'system' ? undefined : 'system'); }}
            onKeyDown={(event) => {
              if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
              event.preventDefault();
              setFocus(event.key === 'ArrowUp' ? 'last' : 'first');
              setPanel('system');
            }} />
          <MenuBarApp>{modes.find((item) => item.value === mode)?.label}</MenuBarApp>
        </>}
        center={!windows && !phone && <WorkspaceModeSwitch variant="overlay" ariaLabel={english ? 'Workspace' : '工作模式'}
          value={mode} options={modes} onChange={(value) => { setMode(value); setAction(''); }}
          onReorder={(ids) => setModes(ids.map((key) => modes.find((entry) => entry.value === key)!))} />}
        right={<>
          {!windows && switchTheme}
          {!phone && !compactTray && controls}
          {!phone && <MenuBarClock ref={calendar} date={compactTray ? undefined : clock.date} time={clock.time}
            aria-haspopup="dialog" aria-expanded={panel === 'calendar'}
            onClick={() => setPanel(panel === 'calendar' ? undefined : 'calendar')} />}
        </>} />
      <div style={{ position: 'absolute', inset: '30% 8%', display: 'grid', placeItems: 'center' }}>
        {phone && !app ? <Button onClick={() => { setApp(true); setAction(''); }}>
          {english ? 'Open sample app' : '打开示例应用'}
        </Button> : <span role="status">{app ? (english ? 'Sample app' : '示例应用') : message || action}</span>}
      </div>
      {children}
      {!phone && <ShowDesktopButton label={homeLabel} onActivate={showDesktop} />}
      <Popover id={id} anchor={logo} open={panel === 'system'} variant="system" initialFocus={focus}
        aria-label={systemLabel} onClose={close}>
        <MenuItem onClick={() => setAction(english ? 'About this desktop' : '关于示例桌面')}>{english ? 'About' : '关于'}</MenuItem>
        <MenuSeparator />
        <MenuItem onClick={showDesktop}>{homeLabel}</MenuItem>
      </Popover>
      <Popover anchor={control} open={panel === 'control'} variant="control" aria-label={controlLabel} onClose={close}>
        <PopoverTitle>{english ? 'Appearance' : '外观'}</PopoverTitle>
        <ThemePicker value={theme ?? (dark ? 'dark' : 'light')} onChange={setTheme} />
      </Popover>
      <Popover anchor={calendar} open={panel === 'calendar'} variant="calendar" glass
        aria-label={english ? 'Calendar' : '日历'} onClose={close}><Calendar /></Popover>
    </Desktop>
  );
}
