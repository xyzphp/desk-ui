import { useEffect, useState } from 'react';
import {
  mergeAppGroups,
  readGroupSize,
  syncGroupGrid,
  syncGroupPages,
  wallpapers,
  softLightDefaults,
  normalizeSoftLight,
  type DesktopIconPlacementMode,
  type GridPlacement,
  type ThemeChoice,
  type WallpaperName,
  type DesktopPageLayout,
} from '@xyzos/desk-ui';
import {
  accentNameFromValue,
  accentNames,
  accentValue,
  fontStacks,
  fontValues,
  iconSizes,
  isLocalWallpaperDataUrl,
  gradientColor,
  readGradientStyle,
  resolveChrome,
  skinAccent,
  skinAccents,
  skinIds,
  skinTokensById,
  skinVariableNames,
  skinVariables,
  systemChrome,
  type AccentName,
  type AdminSidebarDensity,
  type AdminSidebarStyle,
  type ChromeStyle,
  type DesktopIconSize,
  type DesktopIconSort,
  type FontPreset,
  type GradientPalette,
  type GradientStyle,
  type SkinId,
} from './appearance';
import { gradientSwatches } from './appearance';
import type { BootAnimationName } from '@xyzos/desk-ui';

export { resolveChrome, systemChrome, type ChromeStyle };

const glassStyles = ['frosted', 'liquid'] as const;
export const glassOptions = (labels: Record<(typeof glassStyles)[number], string>) =>
  glassStyles.map(value => ({ value, label: labels[value] }));

export interface Preferences {
  theme: ThemeChoice;
  titlebar: ChromeStyle;
  dock: ChromeStyle;
  dockHidden: boolean;
  dockAutoHide: boolean;
  dockIconSize: DesktopIconSize;
  desktopMode: 'pc' | 'pad';
  cardStyle: (typeof glassStyles)[number];
  wallpaper: WallpaperName;
  wallpaperMotion: boolean;
  customWallpaper: string;
  customWallpaperName: string;
  accent: AccentName;
  font: FontPreset;
  skin: SkinId;
  skinAccents: Partial<Record<SkinId, string>>;
  iconSize: DesktopIconSize;
  iconPlacement: DesktopIconPlacementMode;
  autoArrange: boolean;
  iconsVisible: boolean;
  iconSort: DesktopIconSort;
  iconLayout: GridPlacement[];
  padPages: DesktopPageLayout;
  padGroups: DesktopPadGroup[];
  /** desktop for desktop shell; admin for admin shell; window:<id> for pinned or fullscreen windows. */
  workspaceMode: 'desktop' | 'admin' | `window:${string}`;
  pinnedApps: string[];
  navigationPins: string[];
  modeOrder: string[];
  windowMotion: 'system' | 'always';
  contentGradient: boolean;
  gradientPalette: GradientPalette;
  gradientStart: string;
  gradientEnd: string;
  gradientStyle: GradientStyle;
  gradientStrength: number;
  spotCount: number;
  spotMotion: 'still' | 'slow' | 'normal';
  spotSize: number;
  spotLayout: 'scattered' | 'edges';
  bootAnimation: BootAnimationName;
  dockAlign: 'center' | 'left';
  adminSidebar: AdminSidebarStyle;
  adminSidebarDensity: AdminSidebarDensity;
  adminSidebarCollapsed: boolean;
  adminTabs: boolean;
}

export interface DesktopPadGroup {
  id: string;
  name: string;
  span: import('@xyzos/desk-ui').GroupSpan;
  rows?: import('@xyzos/desk-ui').GroupSpan;
  appIds: string[];
}

const KEY = 'docs-desktop-preferences';

export const defaultPreferences: Preferences = {
  theme: 'auto',
  titlebar: 'system',
  dock: 'system',
  dockHidden: false,
  dockAutoHide: false,
  dockIconSize: 'medium',
  desktopMode: 'pc',
  cardStyle: 'frosted',
  wallpaper: 'sequoia',
  wallpaperMotion: false,
  customWallpaper: '',
  customWallpaperName: '',
  accent: 'blue',
  font: 'apple',
  skin: 'default',
  skinAccents: {},
  iconSize: 'medium',
  iconPlacement: 'grid',
  autoArrange: false,
  iconsVisible: true,
  iconSort: 'default',
  iconLayout: [],
  padPages: { pages: [[]], home: 0 },
  padGroups: [],
  workspaceMode: 'desktop',
  pinnedApps: [],
  navigationPins: [],
  modeOrder: [],
  windowMotion: 'system',
  contentGradient: true,
  ...softLightDefaults,
  gradientStart: gradientSwatches[0],
  gradientEnd: gradientSwatches[5],
  bootAnimation: 'aurora',
  dockAlign: 'center',
  adminSidebar: 'rail',
  adminSidebarDensity: 'comfortable',
  adminSidebarCollapsed: false,
  adminTabs: true,
};

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

const bool = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);

function readIds(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : [];
}

function readSkinAccents(raw: unknown): Partial<Record<SkinId, string>> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Partial<Record<SkinId, string>> = {};
  for (const [id, color] of Object.entries(raw as Record<string, unknown>)) {
    if (!(skinIds as readonly string[]).includes(id) || id === 'default') continue;
    if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) {
      result[id as SkinId] = color.toLowerCase();
    }
  }
  return result;
}

function readIconLayout(raw: unknown): GridPlacement[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is GridPlacement => {
    if (!item || typeof item !== 'object') return false;
    const candidate = item as Record<string, unknown>;
    return (
      typeof candidate.id === 'string' &&
      typeof candidate.column === 'number' &&
      Number.isFinite(candidate.column) &&
      typeof candidate.row === 'number' &&
      Number.isFinite(candidate.row)
    );
  });
}

function readPadPages(raw: unknown): DesktopPageLayout {
  if (!raw || typeof raw !== 'object') return defaultPreferences.padPages;
  const value = raw as Record<string, unknown>;
  const pages = Array.isArray(value.pages)
    ? value.pages.map((page) => (Array.isArray(page) ? page.filter((id): id is string => typeof id === 'string') : []))
    : [];
  if (!pages.length) return defaultPreferences.padPages;
  const positions = Array.isArray(value.positions)
    ? value.positions.flatMap((position) => {
        if (!position || typeof position !== 'object') return [];
        const item = position as Record<string, unknown>;
        return typeof item.id === 'string' && Number.isFinite(item.column) && Number.isFinite(item.row)
          ? [{ id: item.id, column: Number(item.column), row: Number(item.row) }]
          : [];
      })
    : undefined;
  return {
    pages,
    home: Number.isFinite(value.home) ? Math.max(0, Math.floor(Number(value.home))) : 0,
    ...(positions?.length ? { positions } : {}),
  };
}

function readPadGroups(raw: unknown): DesktopPadGroup[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value) => {
    if (!value || typeof value !== 'object') return [];
    const item = value as Record<string, unknown>;
    const appIds = Array.isArray(item.appIds) ? item.appIds.filter((id): id is string => typeof id === 'string') : [];
    if (typeof item.id !== 'string' || appIds.length < 2) return [];
    const size = readGroupSize(item.span, item.rows, 2);
    return [{ id: item.id, name: typeof item.name === 'string' ? item.name.slice(0, 32) : '', ...size, appIds }];
  });
}

function readWorkspaceMode(value: unknown): Preferences['workspaceMode'] {
  if (value === 'admin' || value === 'desktop') return value;
  if (typeof value === 'string' && value.startsWith('window:') && value.length > 'window:'.length) {
    return value as `window:${string}`;
  }
  return defaultPreferences.workspaceMode;
}

function read(): Preferences {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Partial<Record<keyof Preferences | 'desktopGroups', unknown>>;
    const legacy = readPadGroups(raw.desktopGroups);
    const padGroups = mergeAppGroups(readPadGroups(raw.padGroups), legacy);
    const customWallpaper = isLocalWallpaperDataUrl(raw.customWallpaper) ? raw.customWallpaper : '';
    const customWallpaperName =
      customWallpaper && typeof raw.customWallpaperName === 'string' ? raw.customWallpaperName.slice(0, 120) : '';
    return {
      theme: oneOf(raw.theme, ['auto', 'light', 'dark'], defaultPreferences.theme),
      titlebar: oneOf(raw.titlebar, ['system', 'windows', 'macos'], defaultPreferences.titlebar),
      dock: oneOf(raw.dock, ['system', 'windows', 'macos'], defaultPreferences.dock),
      dockHidden: bool(raw.dockHidden, defaultPreferences.dockHidden),
      dockAutoHide: bool(raw.dockAutoHide, defaultPreferences.dockAutoHide),
      dockIconSize: oneOf(raw.dockIconSize, iconSizes, defaultPreferences.dockIconSize),
      desktopMode: oneOf(raw.desktopMode, ['pc', 'pad'], defaultPreferences.desktopMode),
      cardStyle: oneOf(raw.cardStyle === 'clear' || raw.cardStyle === 'refractive' ? 'liquid' : raw.cardStyle, glassStyles, defaultPreferences.cardStyle),
      wallpaper: oneOf(raw.wallpaper, wallpapers, defaultPreferences.wallpaper),
      wallpaperMotion: bool(raw.wallpaperMotion, defaultPreferences.wallpaperMotion),
      customWallpaper,
      customWallpaperName,
      accent: accentNameFromValue(raw.accent) ?? oneOf(raw.accent, accentNames, defaultPreferences.accent),
      font: oneOf(raw.font, fontValues, defaultPreferences.font),
      skin: oneOf(raw.skin, skinIds, defaultPreferences.skin),
      skinAccents: readSkinAccents(raw.skinAccents),
      iconSize: oneOf(raw.iconSize, iconSizes, defaultPreferences.iconSize),
      iconPlacement: oneOf(raw.iconPlacement, ['grid', 'free'], defaultPreferences.iconPlacement),
      autoArrange: bool(raw.autoArrange, defaultPreferences.autoArrange),
      iconsVisible: bool(raw.iconsVisible, defaultPreferences.iconsVisible),
      iconSort: oneOf(raw.iconSort, ['default', 'name', 'manual'], defaultPreferences.iconSort),
      iconLayout: syncGroupGrid(readIconLayout(raw.iconLayout), legacy, padGroups),
      padPages: syncGroupPages(readPadPages(raw.padPages), [], padGroups),
      padGroups,
      workspaceMode: readWorkspaceMode(raw.workspaceMode),
      pinnedApps: readIds(raw.pinnedApps),
      navigationPins: readIds(raw.navigationPins),
      modeOrder: readIds(raw.modeOrder),
      windowMotion: oneOf(raw.windowMotion, ['system', 'always'], defaultPreferences.windowMotion),
      contentGradient: bool(raw.contentGradient, defaultPreferences.contentGradient),
      ...normalizeSoftLight(raw),
      ...(raw.gradientStyle !== undefined && raw.gradientStyle !== 'soft'
        ? { gradientPalette: oneOf(raw.gradientPalette, ['accent', 'custom'] as const, 'accent') }
        : {}),
      gradientStart: gradientColor(raw.gradientStart, defaultPreferences.gradientStart),
      gradientEnd: gradientColor(raw.gradientEnd, defaultPreferences.gradientEnd),
      gradientStyle: raw.gradientStyle === undefined ? softLightDefaults.gradientStyle : readGradientStyle(raw.gradientStyle),
      bootAnimation: oneOf(
        raw.bootAnimation,
        ['windows', 'orbital', 'aurora', 'prism', 'ripple', 'cube', 'cube3'],
        defaultPreferences.bootAnimation,
      ),
      dockAlign: oneOf(raw.dockAlign, ['center', 'left'], defaultPreferences.dockAlign),
      adminSidebar: oneOf(raw.adminSidebar, ['rail', 'list'], defaultPreferences.adminSidebar),
      adminSidebarDensity: oneOf(
        raw.adminSidebarDensity,
        ['comfortable', 'compact'],
        defaultPreferences.adminSidebarDensity,
      ),
      adminSidebarCollapsed: bool(raw.adminSidebarCollapsed, defaultPreferences.adminSidebarCollapsed),
      adminTabs: bool(raw.adminTabs, defaultPreferences.adminTabs),
    };
  } catch {
    return defaultPreferences;
  }
}

export interface PreferencesActions {
  dark: boolean;
  reset: () => void;
}

export function useResolvedTheme(theme: ThemeChoice) {
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setSystemDark(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return theme === 'auto' ? (systemDark ? 'dark' : 'light') : theme;
}

/**
 * Local appearance preferences persisted in localStorage, syncing theme, accent,
 * font family, and built-in visual skin variables to the document root.
 */
export function usePreferences(): [Preferences, (patch: Partial<Preferences>) => void, PreferencesActions] {
  const [prefs, setPrefs] = useState<Preferences>(read);
  const dark = useResolvedTheme(prefs.theme) === 'dark';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    const skin = skinTokensById(prefs.skin);
    const variables = skinVariables(skin, dark);
    for (const name of skinVariableNames) {
      const value = variables[name];
      if (value) root.style.setProperty(name, value);
      else root.style.removeProperty(name);
    }
    const palette = skinAccents(skin);
    const activeAccent = palette.length
      ? (skinAccent(skin, prefs.skinAccents[prefs.skin]) ?? palette[0]!)
      : accentValue(prefs.accent);
    root.style.setProperty('--accent', activeAccent);
    root.style.setProperty('--font', fontStacks[prefs.font]);
    root.dataset.bootAnimation = prefs.bootAnimation;
  }, [dark, prefs.accent, prefs.font, prefs.skin, prefs.skinAccents, prefs.bootAnimation]);

  const persist = (next: Preferences) => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // If custom wallpaper pushes past browser quota, keep it in session memory while persisting other settings.
      if (next.customWallpaper) {
        try {
          window.localStorage.setItem(KEY, JSON.stringify({ ...next, customWallpaper: '', customWallpaperName: '' }));
        } catch {
          /* Storage unavailable: keep session state only */
        }
      }
    }
  };

  const update = (patch: Partial<Preferences>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      persist(next);
      return next;
    });
  };

  const reset = () => {
    setPrefs(defaultPreferences);
    persist(defaultPreferences);
  };

  return [prefs, update, { dark, reset }];
}
