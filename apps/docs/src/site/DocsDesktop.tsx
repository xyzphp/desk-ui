import { PhoneInbox } from './PhoneInbox';
import { softLightMotion, usePhoneDesktop } from '@xyzos/desk-ui';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  syncGroupGrid,
  syncGroupPages,
  AccentPicker,
  AlertDialog,
  ConfirmDialog,
  AppIcon,
  Calendar,
  ContextMenu,
  ContextMenuDivider,
  ContextMenuItem,
  ContextMenuSubmenu,
  Desktop,
  DesktopArea,
  Dock,
  DockItem,
  DockSeparator,
  Icon,
  IconButton,
  LanguageSwitcher,
  MenuBar,
  MenuBarApp,
  MenuBarClock,
  MenuBarIconButton,
  MenuBarLogo,
  MenuItem,
  MenuSeparator,
  Popover,
  PopoverTitle,
  SegmentedControl,
  StartMenu,
  ThemePicker,
  WallpaperPicker,
  Window,
  WindowPageTabs,
  WindowUpdateAction,
  WorkspaceTransitionVeil,
  appGradients,
  isDynamicWallpaper,
  useLabels,
  useMessages,
  wallpapers,
  type ModeCapsuleRect,
  type StartMenuAction,
  type StartMenuItem,
  type WallpaperName,
  ShowDesktopButton,
} from '@xyzos/desk-ui';
import { docsMessages } from './locale';
import { docText } from '../blocks/docText';
import { categories, defaultPageId, findCategory, findPage, pages, pagesOf } from '../registry';
import { AppearanceWindow } from './AppearanceWindow';
import {
  APPEARANCE_APP_ID,
  appearanceAppSpec,
  buildAccentPicker,
  dockItemPixels,
  dockSizeVariables,
  dockVisibilityPatch,
  dockVisibilityValue,
  iconSizes,
  prepareLocalWallpaper,
  contentBackground,
  resolveChrome,
  type ChromeStyle,
  type DockVisibilityMode,
} from './appearance';
import { CategoryWindow } from './CategoryWindow';
import { DocsBootSplash } from './DocsBootSplash';
import { usePageMenu } from './usePageMenu';
import { DesktopCategoryIcons } from './DesktopCategoryIcons';
import { DocsAdmin } from './DocsAdmin';
import { useLanguage } from './LocaleProvider';
import { glassOptions, usePreferences } from './usePreferences';
import { useWindows } from './useWindows';
import { WorkspaceBar, WorkspaceModeSwitch } from './WorkspaceSwitch';

type PopoverName = 'logo' | 'control' | 'calendar' | 'notifications' | null;

function useClock() {
  const t = useMessages(docsMessages).docs.clock;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  return {
    date: t.date(now.getMonth() + 1, now.getDate(), t.weekdays[now.getDay()]!),
    time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  };
}

/** Route hash format: #/<page-id>. */
const routeOf = () => window.location.hash.replace(/^#\/?/, '');

function resolveModeCapsuleRect(): ModeCapsuleRect | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLElement>('.docs-root .ds-mode-switch');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

/**
 * Component docs browser desktop built from @xyzos/desk-ui shell components.
 * Each component category and the Appearance Settings app open as shared windows/tabs.
 */
export function DocsDesktop() {
  const [prefs, setPrefs, { dark: darkNow, reset: resetPrefs }] = usePreferences();
  const language = useLanguage();
  const docs = useMessages(docsMessages).docs;
  const menu = docs.menu;
  const wallpaperLabels = useLabels('wallpaperPicker');
  const manager = useWindows();
  const clock = useClock();
  const [popover, setPopover] = useState<PopoverName>(null);
  const [selectedIcons, setSelectedIcons] = useState<string[]>([]);
  const pageMenu = usePageMenu();
  const { context, setContext } = pageMenu;
  const [aboutOpen, setAboutOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [windowUpdate, setWindowUpdate] = useState<'available' | 'busy' | 'installed' | 'idle' | 'current'>('available');
  const [startOpen, setStartOpen] = useState(false);
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  const [wallpaperError, setWallpaperError] = useState('');
  const [bootPreviewToken, setBootPreviewToken] = useState(0);
  const [initialBoot, setInitialBoot] = useState(true);
  const [capsuleOrigin, setCapsuleOrigin] = useState<{ to: string; rect: ModeCapsuleRect } | null>(null);
  const phone = usePhoneDesktop();
  const pad = !phone && prefs.desktopMode === 'pad';
  const tabletDock = phone || pad;
  const workareaRef = useRef<HTMLDivElement>(null);
  const dockStyle = tabletDock ? 'macos' : resolveChrome(prefs.dock);
  const admin = prefs.workspaceMode === 'admin';
  const platform = resolveChrome(prefs.titlebar);
  const canHideDock = dockStyle === 'macos';
  const phoneApp = phone && (prefs.workspaceMode !== 'desktop' || !!manager.active);
  const dockHidden = (canHideDock && prefs.dockHidden) || phoneApp;
  const hasMaximizedWindow =
    canHideDock &&
    prefs.workspaceMode === 'desktop' &&
    manager.windows.some((win) => win.maximized && !win.minimized && !win.fullscreen);
  const dockAutoHide = canHideDock && !dockHidden && !tabletDock && (prefs.dockAutoHide || hasMaximizedWindow);
  const reserveHiddenDock = dockHidden || dockAutoHide || (canHideDock && prefs.workspaceMode !== 'desktop');

  const appearanceApp = appearanceAppSpec(menu.appearanceSettings);
  const currentLocale = language.current;
  const windowModes = useMemo(() => {
    const ids = new Set(prefs.navigationPins);
    for (const win of manager.windows) {
      if (win.fullscreen) ids.add(win.id);
    }
    return [...ids].flatMap((id) => {
      if (id === APPEARANCE_APP_ID) return [{ id, value: `window:${id}` as const, label: appearanceApp.label }];
      const category = findCategory(id);
      if (!category) return [];
      return [{ id, value: `window:${id}` as const, label: docText(category.name, currentLocale) }];
    });
  }, [appearanceApp.label, currentLocale, manager.windows, prefs.navigationPins]);
  const windowMode = windowModes.find((item) => item.value === prefs.workspaceMode);
  const activeWindow = manager.windows.find((w) => w.id === (windowMode?.id ?? manager.activeId));
  const fullscreenWindow = manager.windows.find(
    (w) => w.fullscreen && `window:${w.id}` === prefs.workspaceMode,
  );
  const activeCategory = activeWindow ? findCategory(activeWindow.id) : undefined;
  // 用桌面系统分类演示一次更新，模拟数据随文档站刷新重置。
  const shellOpen = manager.windows.some((win) => win.id === 'shell');
  useEffect(() => {
    if (windowUpdate !== 'busy') return;
    const timer = window.setTimeout(() => setWindowUpdate(shellOpen ? 'installed' : 'idle'), 800);
    return () => window.clearTimeout(timer);
  }, [shellOpen, windowUpdate]);
  const updateAction = (id?: string, inMenu = false) => {
    if (id !== 'shell') return null;
    const state = windowUpdate === 'installed' || windowUpdate === 'current' ? 'idle' : windowUpdate;
    return (
      <WindowUpdateAction
        menu={inMenu}
        state={state}
        label={state === 'available' ? menu.updateAvailable : state === 'busy' ? menu.updating : menu.checkUpdates}
        onClick={() => {
          setPopover(null);
          setWindowUpdate(state === 'available' ? 'busy' : 'current');
        }}
      />
    );
  };
  const activeAppTitle =
    activeWindow?.id === APPEARANCE_APP_ID
      ? appearanceApp.label
      : activeCategory
        ? docText(activeCategory.name, language.current)
        : menu.desktop;

  const baseModeOptions = [
    { value: 'desktop', label: menu.desktop },
    ...windowModes.map(({ value, label }) => ({ value, label })),
    { value: 'admin', label: menu.admin },
  ];
  const orderedModeOptions = prefs.modeOrder.length
    ? (() => {
        const remaining = new Map(baseModeOptions.map((item) => [item.value, item]));
        const sorted: typeof baseModeOptions = [];
        for (const id of prefs.modeOrder) {
          const item = remaining.get(id);
          if (item) {
            sorted.push(item);
            remaining.delete(id);
          }
        }
        const beforeAdmin = sorted.at(-1)?.value === 'admin' ? sorted.length - 1 : sorted.length;
        sorted.splice(beforeAdmin, 0, ...remaining.values());
        return sorted;
      })()
    : baseModeOptions;
  const toggleNavigationPin = (id: string) => {
    const pins = prefs.navigationPins;
    const removing = pins.includes(id);
    setPrefs({
      navigationPins: removing ? pins.filter((value) => value !== id) : [...pins, id],
      ...(removing && !fullscreenWindow && prefs.workspaceMode === `window:${id}` ? { workspaceMode: 'desktop' } : null),
    });
  };
  const modeOptions = orderedModeOptions.map((mode) => {
    if (!mode.value.startsWith('window:')) return mode;
    const id = mode.value.slice('window:'.length);
    if (!prefs.navigationPins.includes(id)) return mode;
    return {
      ...mode,
      contextAction: { icon: 'pin' as const, label: menu.unpin, onClick: () => toggleNavigationPin(id) },
    };
  });
  const setFullscreen = (id: string, enabled: boolean) => {
    manager.setFullscreen(id, enabled);
    setPrefs({ workspaceMode: enabled ? (`window:${id}` as const) : 'desktop' });
  };

  useEffect(() => {
    if (!prefs.workspaceMode.startsWith('window:')) return;
    if (!windowMode || !manager.windows.some((win) => win.id === windowMode.id && !win.minimized)) {
      setPrefs({ workspaceMode: 'desktop' });
    }
  }, [manager.windows, prefs.workspaceMode, setPrefs, windowMode]);

  const openWindow = manager.open;
  const openPage = useCallback(
    (pageId: string) => {
      const page = findPage(pageId);
      if (page) openWindow(page.category, page.id);
    },
    [openWindow],
  );

  const openApp = useCallback(
    (appId: string) => {
      if (appId === APPEARANCE_APP_ID) {
        openWindow(APPEARANCE_APP_ID, APPEARANCE_APP_ID);
        return;
      }
      const existing = manager.windows.find((w) => w.id === appId);
      manager.open(appId, existing?.pageId ?? pagesOf(appId)[0]?.id ?? defaultPageId);
    },
    [manager, openWindow],
  );

  const modeOrderValues = orderedModeOptions.map((option) => option.value);
  const [modeMotion, setModeMotion] = useState<{
    prev: string;
    dir?: 'forward' | 'backward';
    slide?: 'forward' | 'backward';
    kind?: 'to-admin' | 'from-admin';
    fromMode?: string;
    id: number;
    veilSidebarWidth?: string;
    veilHeaderHeight?: string;
  }>({ prev: prefs.workspaceMode, id: 0 });
  if (modeMotion.prev !== prefs.workspaceMode) {
    const from = modeOrderValues.indexOf(modeMotion.prev);
    const to = modeOrderValues.indexOf(prefs.workspaceMode);
    const dir = from >= 0 && to >= 0 && from !== to ? (to > from ? 'forward' : 'backward') : undefined;
    const kind = prefs.workspaceMode === 'admin' ? 'to-admin' : modeMotion.prev === 'admin' ? 'from-admin' : undefined;
    const switchingSpace =
      Boolean(fullscreenWindow) ||
      manager.windows.some((win) => win.fullscreen && `window:${win.id}` === modeMotion.prev);
    const sidebarWidth =
      prefs.adminSidebar === 'rail'
        ? '76px'
        : prefs.adminSidebarCollapsed
          ? '56px'
          : prefs.adminSidebarDensity === 'compact'
            ? '184px'
            : '208px';
    setModeMotion({
      prev: prefs.workspaceMode,
      dir: kind || switchingSpace ? undefined : dir,
      slide: switchingSpace && !kind ? dir : undefined,
      kind,
      fromMode: kind ? modeMotion.prev : undefined,
      id: modeMotion.id + 1,
      veilSidebarWidth: kind === 'from-admin' ? sidebarWidth : undefined,
      veilHeaderHeight: kind === 'from-admin' ? (prefs.adminTabs ? '86px' : '48px') : undefined,
    });
  }
  useEffect(() => {
    const area = workareaRef.current;
    if (
      !area ||
      !modeMotion.slide ||
      !area.animate ||
      window.matchMedia?.('(prefers-reduced-motion: reduce), (forced-colors: active)').matches
    )
      return;
    const offset = modeMotion.slide === 'forward' ? '12%' : '-12%';
    const animation = area.animate(
      [
        { transform: `translate3d(${offset}, 0, 0)`, opacity: 0.4 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ],
      { duration: 580, easing: 'cubic-bezier(0.34, 1.35, 0.64, 1)' },
    );
    return () => animation.cancel();
  }, [modeMotion.slide, prefs.workspaceMode]);
  useEffect(() => {
    if (!modeMotion.kind) return;
    const timer = window.setTimeout(() => {
      setModeMotion((current) =>
        current.id === modeMotion.id ? { prev: current.prev, dir: current.dir, id: current.id } : current,
      );
      setCapsuleOrigin(null);
    }, 620);
    return () => window.clearTimeout(timer);
  }, [modeMotion.id, modeMotion.kind]);

  const changeMode = (mode: string) => {
    if ((mode === 'admin') !== (prefs.workspaceMode === 'admin')) {
      const rect = resolveModeCapsuleRect();
      setCapsuleOrigin(rect ? { to: mode, rect } : null);
    } else {
      setCapsuleOrigin(null);
    }
    setPopover(null);
    const pin = windowModes.find((item) => item.value === mode);
    if (pin) {
      openApp(pin.id);
      setPrefs({ workspaceMode: pin.value });
      return;
    }
    setPrefs({ workspaceMode: mode === 'admin' ? 'admin' : 'desktop' });
  };
  const reorderModes = (order: readonly string[]) => setPrefs({ modeOrder: [...order] });
  const wallpaperInput = useRef<HTMLInputElement>(null);
  const wallpaperPickSeq = useRef(0);
  const desktopRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLButtonElement>(null);
  const controlRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLButtonElement>(null);
  const notificationsRef = useRef<HTMLButtonElement>(null);
  const dockRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pullOrigin = useRef<{ x: number; y: number } | null>(null);
  const suppressTap = useRef(false);

  const previewBootAnimation = useCallback(() => {
    setBootPreviewToken((current) => current + 1);
  }, []);

  const openAppearance = useCallback(() => {
    setPopover(null);
    setContext(null);
    setStartOpen(false);
    openWindow(APPEARANCE_APP_ID, APPEARANCE_APP_ID);
  }, [openWindow, setContext]);

  // Follow initial URL hash and hashchange events to reveal the target page window.
  useEffect(() => {
    openPage(findPage(routeOf()) ? routeOf() : defaultPageId);
    const onHash = () => {
      if (findPage(routeOf())) openPage(routeOf());
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [openPage]);

  const selectPage = (windowId: string, pageId: string) => {
    manager.setPage(windowId, pageId);
    window.history.replaceState(null, '', `#/${pageId}`);
  };

  const togglePopover = (name: Exclude<PopoverName, null>) => setPopover((current) => (current === name ? null : name));

  const selectWallpaper = useCallback(
    (wallpaper: WallpaperName) => {
      wallpaperPickSeq.current += 1;
      setWallpaperBusy(false);
      setWallpaperError('');
      setPrefs({
        wallpaper,
        customWallpaper: '',
        customWallpaperName: '',
        ...(isDynamicWallpaper(wallpaper) ? { wallpaperMotion: true } : null),
      });
    },
    [setPrefs],
  );

  const chooseWallpaper = useCallback(() => {
    if (!wallpaperBusy) wallpaperInput.current?.click();
  }, [wallpaperBusy]);

  const handleWallpaperFile = async (file: File) => {
    const seq = ++wallpaperPickSeq.current;
    setWallpaperBusy(true);
    setWallpaperError('');
    try {
      const prepared = await prepareLocalWallpaper(file, docs.appearance.wallpaperErrors);
      if (seq !== wallpaperPickSeq.current) return;
      setPrefs({
        customWallpaper: prepared.dataUrl,
        customWallpaperName: prepared.name,
      });
    } catch (error) {
      if (seq !== wallpaperPickSeq.current) return;
      setWallpaperError(error instanceof Error ? error.message : docs.appearance.wallpaperErrors.unavailable);
    } finally {
      if (seq === wallpaperPickSeq.current) setWallpaperBusy(false);
    }
  };

  const onDesktopContext = (event: MouseEvent) => {
    if (event.defaultPrevented || (event.target as Element).closest('.ds-window, [role="menu"]')) return;
    event.preventDefault();
    pageMenu.open(event.clientX, event.clientY);
    setPopover(null);
  };

  const accentPickerProps = buildAccentPicker(docs.accents, prefs, setPrefs);

  const chromeOptions: { value: ChromeStyle; label: string }[] = [
    { value: 'system', label: docs.themes.system },
    { value: 'windows', label: 'Windows' },
    { value: 'macos', label: 'macOS' },
  ];
  const dockAlignOptions: { value: 'center' | 'left'; label: string }[] = [
    { value: 'center', label: docs.dockAlign.center },
    { value: 'left', label: docs.dockAlign.left },
  ];
  const dockVisibilityOptions: { value: DockVisibilityMode; label: string }[] = [
    { value: 'always', label: docs.appearance.dockVisibilityModes.always },
    { value: 'auto', label: docs.appearance.dockVisibilityModes.auto },
    { value: 'hidden', label: docs.appearance.dockVisibilityModes.hidden },
  ];
  const cardStyleOptions = glassOptions(docs.cardStylesShort);

  const startItems: StartMenuItem[] = [
    ...categories.map((category) => ({
      id: category.id,
      label: docText(category.name, language.current),
      icon: <AppIcon icon={category.icon} color={category.color} shadow="tinted" />,
      keywords: pages
        .filter((page) => page.category === category.id)
        .map((page) => docText(page.title, language.current))
        .join(' '),
    })),
    {
      id: appearanceApp.id,
      label: appearanceApp.label,
      icon: <AppIcon icon={appearanceApp.icon} color={appearanceApp.color} shadow="tinted" />,
      keywords: docs.appearance.summary,
    },
  ];
  const startActions: StartMenuAction[] = [
    { id: 'about', label: menu.about, icon: 'info', onSelect: () => setAboutOpen(true) },
    { id: 'control', label: menu.controlCenter, icon: 'sliders-horizontal', onSelect: () => setPopover('control') },
    { id: 'close-all', label: menu.closeAll, icon: 'x', onSelect: manager.closeAll },
  ];

  return (
    <Desktop
      ref={desktopRef}
      className="docs-root"
      dockStyle={dockStyle}
      dockAlign={prefs.dockAlign}
      windowPlatform={platform}
      wallpaper={prefs.wallpaper}
      wallpaperContrast={admin ? 'standard' : 'enhanced'}
      wallpaperUrl={prefs.customWallpaper || undefined}
      wallpaperDim="auto"
      wallpaperMotion={prefs.wallpaperMotion}
      cardStyle={prefs.cardStyle}
      data-window-motion={prefs.windowMotion}
      data-workspace-modes-available
      data-shell-transition={modeMotion.kind}
      data-fullscreen-space={fullscreenWindow ? 'true' : undefined}
      data-dock-hidden={reserveHiddenDock || undefined}
      data-phone={phone || undefined}
      data-phone-app={phoneApp || undefined}
      data-dock-variant={tabletDock ? 'tablet' : undefined}
      data-desktop-mode={tabletDock ? 'pad' : 'pc'}
      style={
        {
          ...dockSizeVariables(dockStyle, tabletDock ? 'medium' : prefs.dockIconSize, reserveHiddenDock),
          '--ds-ambient-background': contentBackground(prefs),
          '--ds-ambient-motion': softLightMotion(prefs),
        } as CSSProperties
      }
    >
      <input
        ref={wallpaperInput}
        type="file"
        accept="image/*"
        aria-label={docs.appearance.wallpaperAria}
        hidden
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = '';
          if (file) void handleWallpaperFile(file);
        }}
      />
      {admin ? (
        <DocsAdmin
          windows={manager.windows}
          updateAction={updateAction}
          activeId={manager.activeId}
          dark={darkNow}
          prefs={prefs}
          wallpaperBusy={wallpaperBusy}
          wallpaperError={wallpaperError}
          onChooseWallpaper={chooseWallpaper}
          onSelectWallpaper={selectWallpaper}
          onChangePrefs={setPrefs}
          onResetPrefs={resetPrefs}
          onPreviewBootAnimation={previewBootAnimation}
          controlRef={controlRef}
          controlOpen={popover === 'control'}
          onOpenApp={openApp}
          onCloseCategory={manager.close}
          onCloseAll={manager.closeAll}
          onSelectPage={selectPage}
          onOpenPage={(pageId) => {
            openPage(pageId);
            window.history.replaceState(null, '', `#/${pageId}`);
          }}
          onToggleSidebarCollapsed={() => setPrefs({ adminSidebarCollapsed: !prefs.adminSidebarCollapsed })}
          onToggleControl={() => togglePopover('control')}
          onToggleTheme={() => setPrefs({ theme: darkNow ? 'light' : 'dark' })}
          onAbout={() => setAboutOpen(true)}
          modeOptions={modeOptions}
          onModeChange={changeMode}
          onModeReorder={reorderModes}
          entering={modeMotion.kind === 'to-admin'}
          initialMode={modeMotion.kind === 'to-admin' ? modeMotion.fromMode : undefined}
          initialCapsuleRect={
            modeMotion.kind === 'to-admin' && capsuleOrigin?.to === prefs.workspaceMode ? capsuleOrigin.rect : undefined
          }
        />
      ) : (
        <MenuBar
          data-compact={phone || undefined}
          island={phone ? {
            label: menu.systemMenu,
            home: phoneApp ? {
              label: menu.showDesktop,
              onSelect: () => {
                setPopover(null);
                if (fullscreenWindow) manager.update(fullscreenWindow.id, { fullscreen: false, minimized: true });
                if (prefs.workspaceMode !== 'desktop') setPrefs({ workspaceMode: 'desktop' });
                if (manager.active) manager.toggleDesktop();
              },
            } : undefined,
            status: <MenuBarIconButton
              ref={notificationsRef}
              icon="bell"
              label={menu.notifications}
              aria-haspopup="dialog"
              aria-expanded={popover === 'notifications'}
              onClick={() => togglePopover('notifications')}
            />,
          } : undefined}
          data-desktop-mode={tabletDock ? 'pad' : 'pc'}
          onTouchStartCapture={(event) => {
            if (!phone) return;
            suppressTap.current = false;
            const touch = event.touches[0];
            pullOrigin.current = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
          }}
          onTouchCancel={() => {
            pullOrigin.current = null;
          }}
          onTouchEndCapture={(event) => {
            const origin = pullOrigin.current;
            pullOrigin.current = null;
            const touch = event.changedTouches[0];
            if (!phone || !origin || !touch || event.touches.length) return;
            const dy = touch.clientY - origin.y;
            if (dy >= 48 && dy > Math.abs(touch.clientX - origin.x) * 1.5) {
              suppressTap.current = true;
              setPopover('notifications');
            }
          }}
          onClickCapture={(event) => {
            if (suppressTap.current && event.detail) {
              event.preventDefault();
              event.stopPropagation();
            }
            suppressTap.current = false;
          }}
          center={
            !phone && (pad || dockStyle !== 'windows') ? (
              <>
                <WorkspaceModeSwitch
                  variant="overlay"
                  ariaLabel={menu.modes}
                  value={prefs.workspaceMode}
                  options={modeOptions}
                  initialValue={modeMotion.kind === 'from-admin' ? modeMotion.fromMode : undefined}
                  initialRect={
                    modeMotion.kind === 'from-admin' && capsuleOrigin?.to === prefs.workspaceMode
                      ? capsuleOrigin.rect
                      : undefined
                  }
                  onChange={changeMode}
                  onReorder={reorderModes}
                />
                {fullscreenWindow && (
                  <MenuBarIconButton
                    icon="minimize-2"
                    label={menu.exitFullscreen}
                    onClick={() => setFullscreen(fullscreenWindow.id, false)}
                  />
                )}
              </>
            ) : undefined
          }
          left={
            phone ? undefined : pad ? (
              <MenuBarClock
                ref={calendarRef}
                date={clock.date}
                time={clock.time}
                aria-haspopup="dialog"
                aria-expanded={popover === 'calendar'}
                onClick={() => togglePopover('calendar')}
              />
            ) : dockStyle === 'windows' ? undefined : (
              <>
                <MenuBarLogo
                  ref={logoRef}
                  aria-label={menu.systemMenu}
                  aria-haspopup="menu"
                  aria-expanded={popover === 'logo'}
                  active={popover === 'logo'}
                  onClick={() => togglePopover('logo')}
                >
                  <AppIcon icon="component" color={appGradients.indigo} shadow="tinted" />
                </MenuBarLogo>
                <MenuBarApp>{activeAppTitle}</MenuBarApp>
              </>
            )
          }
          right={
            <>
              {!phone && <ShowDesktopButton
                label={manager.canToggleDesktop ? menu.restoreWindows : menu.showDesktop}
                onActivate={manager.toggleDesktop}
              />}
              {!phone && canHideDock && (
                <MenuBarIconButton
                  icon="panel-bottom-close"
                  label={prefs.dockHidden ? menu.showDock : menu.hideDock}
                  aria-pressed={prefs.dockHidden}
                  onClick={() => setPrefs({ dockHidden: !prefs.dockHidden })}
                />
              )}
              {!phone && <LanguageSwitcher
                choice={language.choice}
                current={language.current}
                onChoiceChange={language.setChoice}
              />}
              {!phone && <MenuBarIconButton
                icon={darkNow ? 'sun' : 'moon'}
                label={menu.switchTheme}
                onClick={() => setPrefs({ theme: darkNow ? 'light' : 'dark' })}
              />}
              <MenuBarIconButton
                ref={controlRef}
                icon="sliders-horizontal"
                label={menu.controlCenter}
                aria-haspopup="dialog"
                aria-expanded={popover === 'control'}
                onClick={() => togglePopover('control')}
              />
              {pad && (
                <MenuBarIconButton icon="log-out" label={docs.menu.signOut} aria-haspopup="dialog"
                  onClick={() => { setPopover(null); setSignOutOpen(true); }} />
              )}
            </>
          }
        />
      )}
      {!admin && !phone && !pad && dockStyle === 'windows' && (
        <WorkspaceBar fullscreen={!!fullscreenWindow} floating>
          <WorkspaceModeSwitch
            variant="overlay"
            ariaLabel={menu.modes}
            value={prefs.workspaceMode}
            options={modeOptions}
            initialValue={modeMotion.kind === 'from-admin' ? modeMotion.fromMode : undefined}
            initialRect={
              modeMotion.kind === 'from-admin' && capsuleOrigin?.to === prefs.workspaceMode
                ? capsuleOrigin.rect
                : undefined
            }
            onChange={changeMode}
            onReorder={reorderModes}
          />
          {fullscreenWindow && (
            <MenuBarIconButton
              icon="minimize-2"
              label={menu.exitFullscreen}
              onClick={() => setFullscreen(fullscreenWindow.id, false)}
            />
          )}
        </WorkspaceBar>
      )}

      <Popover
        anchor={logoRef}
        open={popover === 'logo' && !admin}
        align="left"
        glass
        onClose={() => setPopover(null)}
        aria-label={menu.systemMenu}
      >
        <MenuItem
          icon="info"
          onClick={() => {
            setPopover(null);
            setAboutOpen(true);
          }}
        >
          {menu.about}
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon="settings" onClick={openAppearance}>
          {menu.appearanceSettingsDots}
        </MenuItem>
        <MenuItem
          icon="sliders-horizontal"
          onClick={(event) => {
            event.preventDefault();
            setPopover('control');
          }}
        >
          {menu.controlCenterDots}
        </MenuItem>
        <MenuItem
          icon="x"
          onClick={() => {
            setPopover(null);
            manager.closeAll();
          }}
        >
          {menu.closeAll}
        </MenuItem>
      </Popover>

      <Popover
        anchor={controlRef}
        open={popover === 'control'}
        align="right"
        variant="control"
        data-phone-control={phone || undefined}
        glass={!phone}
        onClose={() => setPopover(null)}
        aria-label={menu.controlCenter}
      >
        {phoneApp && updateAction(activeWindow?.id, true)}
        {phone && (
          <MenuItem onClick={() => { setPopover(null); setSignOutOpen(true); }}>{menu.signOut}</MenuItem>
        )}
        <PopoverTitle>{menu.appearance}</PopoverTitle>
        <ThemePicker value={prefs.theme} onChange={(theme) => setPrefs({ theme })} />
        {!admin && !phone && (
          <>
            <PopoverTitle>{menu.layoutMode}</PopoverTitle>
            <SegmentedControl
              aria-label={menu.layoutMode}
              options={(['pc', 'pad'] as const).map((value) => ({ value, label: menu[value] }))}
              value={prefs.desktopMode}
              onChange={(desktopMode) => setPrefs({ desktopMode })}
            />
          </>
        )}
        {!admin && !phone && (
          <>
            <PopoverTitle>{menu.titlebarStyle}</PopoverTitle>
            <SegmentedControl
              aria-label={menu.titlebarStyleAria}
              options={chromeOptions}
              value={prefs.titlebar}
              onChange={(titlebar) => setPrefs({ titlebar })}
            />
            {!tabletDock && (
              <>
                <PopoverTitle>{menu.dockStyle}</PopoverTitle>
                <SegmentedControl
                  aria-label={menu.dockStyleAria}
                  options={chromeOptions}
                  value={prefs.dock}
                  onChange={(dock) => setPrefs({ dock })}
                />
              </>
            )}
            {dockStyle === 'windows' ? (
              <>
                <PopoverTitle>{menu.taskbarButtons}</PopoverTitle>
                <SegmentedControl
                  aria-label={menu.taskbarButtonsAria}
                  options={dockAlignOptions}
                  value={prefs.dockAlign}
                  onChange={(dockAlign) => setPrefs({ dockAlign })}
                />
              </>
            ) : (
              <>
                <PopoverTitle>{menu.dockVisibility}</PopoverTitle>
                <SegmentedControl
                  aria-label={menu.dockVisibilityAria}
                  options={dockVisibilityOptions}
                  value={dockVisibilityValue(prefs)}
                  onChange={(mode) => setPrefs(dockVisibilityPatch(mode))}
                />
              </>
            )}
            <PopoverTitle>{menu.cardStyle}</PopoverTitle>
            <SegmentedControl
              aria-label={menu.cardStyleAria}
              options={cardStyleOptions}
              value={prefs.cardStyle}
              onChange={(cardStyle) => setPrefs({ cardStyle })}
            />
          </>
        )}
        <PopoverTitle>{menu.accentColor}</PopoverTitle>
        <AccentPicker {...accentPickerProps} />
        {!admin && (
          <>
            <PopoverTitle>{menu.wallpaper}</PopoverTitle>
            <WallpaperPicker
              value={prefs.customWallpaper ? undefined : prefs.wallpaper}
              disabled={wallpaperBusy}
              onChange={selectWallpaper}
            />
          </>
        )}
        <MenuSeparator />
        <MenuItem icon="settings" onClick={openAppearance}>
          {menu.openAppearance}
        </MenuItem>
      </Popover>
      <PhoneInbox open={phone && popover === 'notifications'} onClose={() => {
        setPopover(null);
        notificationsRef.current?.focus();
      }} />

      <Popover
        anchor={calendarRef}
        open={pad && popover === 'calendar'}
        align={pad ? 'left' : 'right'}
        variant="calendar"
        glass
        onClose={() => setPopover(null)}
        aria-label={menu.calendar}
      >
        <Calendar />
      </Popover>

      {!admin && (
        <>
          <DesktopArea
            ref={workareaRef}
            className="docs-workarea"
            data-mode-dir={modeMotion.dir}
            data-shell-transition={modeMotion.kind}
            style={
              {
                '--ds-maximize-inset': dockStyle === 'macos' && !reserveHiddenDock ? 'var(--dock-space)' : '0px',
              } as CSSProperties
            }
            onContextMenu={onDesktopContext}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget && e.button === 0) setSelectedIcons([]);
            }}
            onKeyDown={(event) => {
              if (
                event.defaultPrevented ||
                event.nativeEvent.isComposing ||
                (event.target as HTMLElement).closest('.ds-window')
              )
                return;
              if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
              event.preventDefault();
              const rect = (event.target as HTMLElement).getBoundingClientRect();
              setPopover(null);
              pageMenu.open(rect.right, rect.top, (event.target as HTMLElement).closest<HTMLElement>('[data-pad-id]')?.dataset.padId);
            }}
          >
            <WorkspaceTransitionVeil
              key={modeMotion.id}
              kind={modeMotion.kind}
              sidebarWidth={modeMotion.veilSidebarWidth}
              headerHeight={modeMotion.veilHeaderHeight}
            />
            {prefs.iconsVisible && !windowMode && (
              <DesktopCategoryIcons
                pager={pageMenu.pager}
                onPageMenu={(x, y, id) => {
                  setPopover(null);
                  pageMenu.open(x, y, id);
                }}
                desktopMode={tabletDock ? 'pad' : 'pc'}
                padPages={prefs.padPages}
                padGroups={prefs.padGroups}
                iconSize={prefs.iconSize}
                placementMode={prefs.iconPlacement}
                autoArrange={prefs.autoArrange}
                sort={prefs.iconSort}
                layout={prefs.iconLayout}
                onLayoutChange={(iconLayout, padGroups) => setPrefs({
                  iconLayout, padGroups, padPages: syncGroupPages(prefs.padPages, prefs.padGroups, padGroups),
                })}
                onPadPages={(padPages, padGroups = prefs.padGroups) => setPrefs({
                  padPages, padGroups, iconLayout: syncGroupGrid(prefs.iconLayout, prefs.padGroups, padGroups),
                })}
                selectedIds={selectedIcons}
                onSelectionChange={setSelectedIcons}
                onOpen={(id) => {
                  setSelectedIcons([id]);
                  openApp(id);
                }}
              />
            )}

            {manager.windows
              .filter((win) => (windowMode ? win.id === windowMode.id : !win.fullscreen))
              .map((win) => {
                const isAppearance = win.id === APPEARANCE_APP_ID;
                const category = isAppearance ? undefined : findCategory(win.id);
                if (!isAppearance && !category) return null;
                const title = isAppearance ? appearanceApp.label : docText(category!.name, language.current);
                const winIcon = isAppearance ? (
                  <AppIcon icon={appearanceApp.icon} color={appearanceApp.color} shadow="tinted" size={16} />
                ) : (
                  <AppIcon icon={category!.icon} color={category!.color} shadow="tinted" size={16} />
                );
                const categoryPages = category ? pagesOf(category.id) : [];
                const pageById = new Map(categoryPages.map((page) => [page.id, page]));
                const tabIds = win.tabs.filter((id) => pageById.has(id));
                if (category && pageById.has(win.pageId) && !tabIds.includes(win.pageId)) tabIds.push(win.pageId);
                const tabItems = tabIds.map((id) => {
                  const page = pageById.get(id)!;
                  return {
                    id: page.id,
                    label: docText(page.title, language.current),
                    icon: <Icon name={page.icon} />,
                  };
                });
                const pinned = prefs.navigationPins.includes(win.id);
                const inMode = windowMode?.id === win.id;
                return (
                  <Window
                    key={win.id}
                    title={title}
                    icon={winIcon}
                    scrollable={false}
                    geometry={win.geometry}
                    zIndex={win.z}
                    active={inMode || win.id === manager.activeId}
                    maximized={win.maximized}
                    minimized={inMode ? false : win.minimized}
                    onGeometryChange={(g) => manager.move(win.id, g)}
                    onFocus={() => manager.focus(win.id)}
                    onClose={() => {
                      manager.close(win.id);
                      if (prefs.workspaceMode === `window:${win.id}`) setPrefs({ workspaceMode: 'desktop' });
                    }}
                    onMinimize={() => {
                      manager.minimize(win.id);
                      if (prefs.workspaceMode === `window:${win.id}`) setPrefs({ workspaceMode: 'desktop' });
                    }}
                    onToggleMaximize={() => manager.update(win.id, { maximized: !win.maximized, tile: undefined })}
                    onTileChange={(tile) => manager.update(win.id, { tile, maximized: false })}
                    onEnterFullscreen={() => setFullscreen(win.id, true)}
                    embedded={inMode || win.fullscreen}
                    motion={prefs.windowMotion}
                    origin={win.origin}
                    minimizeTarget={() => {
                      const rect = dockRefs.current[win.id]?.getBoundingClientRect();
                      return rect
                        ? {
                            x: rect.left + rect.width / 2,
                            y: rect.top + rect.height / 2,
                            width: rect.width,
                            height: rect.height,
                          }
                        : undefined;
                    }}
                    titlebarActions={
                      <>
                        <IconButton
                          variant="quiet"
                          icon="refresh-cw"
                          label={menu.refresh}
                          onClick={() => manager.refresh(win.id)}
                        />
                        {updateAction(win.id)}
                        <IconButton
                          variant="quiet"
                          icon="pin"
                          pressed={pinned}
                          label={pinned ? menu.unpin : menu.pin}
                          onClick={() => toggleNavigationPin(win.id)}
                        />
                        <IconButton
                          variant="quiet"
                          icon="help-circle"
                          label={menu.help}
                          onClick={() => {
                            openPage(defaultPageId);
                            window.history.replaceState(null, '', `#/${defaultPageId}`);
                          }}
                        />
                      </>
                    }
                  >
                    {!phone && category && tabItems.length > 0 && (
                      <WindowPageTabs
                        items={tabItems}
                        value={win.pageId}
                        onChange={(pageId) => selectPage(win.id, pageId)}
                        onClose={tabItems.length > 1 ? (pageId) => manager.closeTab(win.id, pageId) : undefined}
                        onReorder={(nextIds) => manager.reorderTabs(win.id, nextIds)}
                        onCloseOthers={
                          tabItems.length > 1 ? (pageId) => manager.closeOtherTabs(win.id, pageId) : undefined
                        }
                      />
                    )}
                    {isAppearance ? (
                      <AppearanceWindow
                        prefs={prefs}
                        wallpaperBusy={wallpaperBusy}
                        wallpaperError={wallpaperError}
                        onChooseWallpaper={chooseWallpaper}
                        onSelectWallpaper={selectWallpaper}
                        onChange={setPrefs}
                        onReset={resetPrefs}
                        onPreviewBootAnimation={previewBootAnimation}
                      />
                    ) : (
                      <CategoryWindow
                        category={category!}
                        key={`${win.id}:${win.revision}`}
                        pageId={win.pageId}
                        onSelectPage={(pageId) => selectPage(win.id, pageId)}
                        onOpenPage={(pageId) => {
                          openPage(pageId);
                          window.history.replaceState(null, '', `#/${pageId}`);
                        }}
                      />
                    )}
                  </Window>
                );
              })}
          </DesktopArea>

          <Dock
            variant={tabletDock ? 'tablet' : 'desktop'}
            hidden={dockHidden}
            autoHide={dockAutoHide}
            itemSize={dockItemPixels(tabletDock ? 'medium' : prefs.dockIconSize)}
          >
            {dockStyle === 'windows' && (
              <StartMenu
                open={startOpen}
                onOpenChange={setStartOpen}
                align={prefs.dockAlign}
                items={startItems}
                onSelect={openApp}
                userName={docs.title}
                actions={startActions}
              />
            )}
            {(() => {
              const pinnedCategories = tabletDock ? categories.slice(0, 3) : categories.slice(0, 1);
              const pinnedIds = new Set(pinnedCategories.map((category) => category.id));
              const recentIds = tabletDock
                ? new Set(
                    [...manager.windows]
                      .filter((win) => win.id !== APPEARANCE_APP_ID && !pinnedIds.has(win.id))
                      .sort((left, right) => right.z - left.z)
                      .slice(0, 3)
                      .map((win) => win.id),
                  )
                : null;
              const runningCategories = tabletDock
                ? categories.filter((category) => recentIds!.has(category.id))
                : categories.slice(1);
              const renderCategory = (category: (typeof categories)[number]) => (
                <DockItem
                  key={category.id}
                  label={docText(category.name, language.current)}
                  running={manager.windows.some((w) => w.id === category.id)}
                  onActivate={() => openApp(category.id)}
                  ref={(element) => {
                    dockRefs.current[category.id] = element;
                  }}
                >
                  <AppIcon icon={category.icon} color={category.color} shadow="tinted" />
                </DockItem>
              );
              return (
                <>
                  {pinnedCategories.map(renderCategory)}
                  {runningCategories.length > 0 && <DockSeparator />}
                  {runningCategories.map(renderCategory)}
                </>
              );
            })()}
            <DockSeparator />
            <DockItem
              label={appearanceApp.label}
              running={manager.windows.some((w) => w.id === APPEARANCE_APP_ID)}
              onActivate={openAppearance}
              ref={(element) => {
                dockRefs.current[APPEARANCE_APP_ID] = element;
              }}
            >
              <AppIcon icon={appearanceApp.icon} color={appearanceApp.color} shadow="tinted" />
            </DockItem>
          </Dock>
        </>
      )}

      {context && !admin && (
        <ContextMenu x={context.x} y={context.y} onClose={() => setContext(null)} aria-label={menu.desktopMenu}>
          {pageMenu.entries}
          {!phone && (
            <>
              <ContextMenuSubmenu label={menu.view} icon="layout-grid">
                {[...iconSizes].reverse().map((iconSize) => (
                  <ContextMenuItem
                    key={iconSize}
                    icon="grid-2x2"
                    checkRole="radio"
                    checked={prefs.iconSize === iconSize}
                    onClick={() => setPrefs({ iconSize })}
                  >
                    {docs.appearance.iconSizes[iconSize]}
                  </ContextMenuItem>
                ))}
                <ContextMenuDivider />
                <ContextMenuItem
                  icon="list-ordered"
                  checked={prefs.autoArrange}
                  onClick={() =>
                    setPrefs({
                      autoArrange: !prefs.autoArrange,
                      ...(!prefs.autoArrange && prefs.iconSort !== 'manual' ? { iconLayout: [] } : null),
                    })
                  }
                >
                  {menu.autoArrange}
                </ContextMenuItem>
                <ContextMenuItem
                  icon="grid-2x2-check"
                  checked={prefs.iconPlacement === 'grid'}
                  onClick={() => {
                    setPrefs({ iconPlacement: prefs.iconPlacement === 'grid' ? 'free' : 'grid' });
                  }}
                >
                  {menu.alignToGrid}
                </ContextMenuItem>
                <ContextMenuItem
                  icon="monitor"
                  checked={prefs.iconsVisible}
                  onClick={() => setPrefs({ iconsVisible: !prefs.iconsVisible })}
                >
                  {menu.showIcons}
                </ContextMenuItem>
              </ContextMenuSubmenu>
              <ContextMenuSubmenu label={menu.sortBy} icon="arrow-down-wide-narrow">
                <ContextMenuItem
                  icon="arrow-down-a-z"
                  checkRole="radio"
                  checked={prefs.iconSort === 'name'}
                  onClick={() => setPrefs({ iconSort: 'name', iconLayout: [] })}
                >
                  {menu.sortName}
                </ContextMenuItem>
                <ContextMenuItem
                  icon="list-ordered"
                  checkRole="radio"
                  checked={prefs.iconSort === 'default'}
                  onClick={() => setPrefs({ iconSort: 'default', iconLayout: [] })}
                >
                  {menu.sortDefault}
                </ContextMenuItem>
                <ContextMenuDivider />
                <ContextMenuItem icon="align-start-vertical" onClick={() => setPrefs({ iconLayout: [] })}>
                  {menu.organizeIcons}
                </ContextMenuItem>
              </ContextMenuSubmenu>
              <ContextMenuSubmenu label={menu.desktopBackground} icon="image">
                {wallpapers.map((name) => (
                  <ContextMenuItem
                    key={name}
                    icon="image"
                    wallpaper={name}
                    checkRole="radio"
                    checked={!prefs.customWallpaper && prefs.wallpaper === name}
                    onClick={() => selectWallpaper(name)}
                  >
                    {wallpaperLabels[name]}
                  </ContextMenuItem>
                ))}
                <ContextMenuDivider />
                <ContextMenuItem
                  icon="image-plus"
                  disabled={wallpaperBusy}
                  onClick={() => {
                    setContext(null);
                    chooseWallpaper();
                  }}
                >
                  {menu.chooseImage}
                </ContextMenuItem>
                {prefs.customWallpaper && (
                  <ContextMenuItem
                    icon="rotate-ccw"
                    disabled={wallpaperBusy}
                    onClick={() => selectWallpaper(prefs.wallpaper)}
                  >
                    {menu.usePresetWallpaper}
                  </ContextMenuItem>
                )}
              </ContextMenuSubmenu>
              {canHideDock && (
                <>
                  <ContextMenuDivider />
                  <ContextMenuItem
                    icon={prefs.dockHidden ? 'panel-bottom-open' : 'panel-bottom-close'}
                    onClick={() => setPrefs({ dockHidden: !prefs.dockHidden })}
                  >
                    {prefs.dockHidden ? menu.expandDock : menu.collapseDock}
                  </ContextMenuItem>
                  <ContextMenuItem
                    icon="panel-bottom-open"
                    checked={prefs.dockAutoHide && !prefs.dockHidden}
                    onClick={() =>
                      setPrefs({
                        dockAutoHide: !(prefs.dockAutoHide && !prefs.dockHidden),
                        dockHidden: false,
                      })
                    }
                  >
                    {menu.autoHideDock}
                  </ContextMenuItem>
                </>
              )}
              <ContextMenuDivider />
              <ContextMenuItem
                icon="palette"
                onClick={() => {
                  setPrefs({ theme: darkNow ? 'light' : 'dark' });
                  setContext(null);
                }}
              >
                {menu.themeAppearance(darkNow ? docs.themes.light : docs.themes.dark)}
              </ContextMenuItem>
            </>
          )}
          <ContextMenuItem icon="settings" onClick={openAppearance}>
            {menu.appearanceSettings}
          </ContextMenuItem>
          {!phone && (
            <>
              <ContextMenuItem
                icon="x"
                disabled={manager.windows.length === 0}
                onClick={() => {
                  manager.closeAll();
                  setContext(null);
                }}
              >
                {menu.closeAll}
              </ContextMenuItem>
            </>
          )}
        </ContextMenu>
      )}

      {pageMenu.dialog}
      <ConfirmDialog
        open={windowUpdate === 'installed' && shellOpen}
        title={menu.updateInstalled}
        message={menu.reloadHint}
        confirmLabel={menu.reloadNow}
        cancelLabel={menu.later}
        onCancel={() => setWindowUpdate('idle')}
        onConfirm={() => {
          setWindowUpdate('idle');
          manager.refresh('shell');
        }}
      />
      <AlertDialog
        open={windowUpdate === 'current'}
        title={menu.checkUpdates}
        message={menu.noUpdate}
        confirmLabel={docs.themes.ok}
        onConfirm={() => setWindowUpdate('idle')}
      />
      <ConfirmDialog open={signOutOpen} danger title={docs.menu.signOut} message={docs.menu.signOutPreview}
        confirmLabel={docs.menu.signOut} cancelLabel={docs.menu.cancel}
        onCancel={() => setSignOutOpen(false)} onConfirm={() => { setSignOutOpen(false); setInitialBoot(true); }} />
      <AlertDialog
        open={aboutOpen}
        title={menu.about}
        message={menu.aboutMessage}
        confirmLabel={docs.themes.ok}
        onConfirm={() => setAboutOpen(false)}
      />
      {initialBoot && <DocsBootSplash animation={prefs.bootAnimation} onDone={() => setInitialBoot(false)} />}
      {bootPreviewToken > 0 && (
        <DocsBootSplash
          key={bootPreviewToken}
          animation={prefs.bootAnimation}
          preview
          onDone={() => setBootPreviewToken(0)}
        />
      )}
    </Desktop>
  );
}
