import { useRef, type RefObject, type CSSProperties } from 'react';
import {
  GroupedDesktopGrid,
  DesktopIcons,
  useDesktopIconViewport,
  useMessages,
  type DesktopIconGridItem,
  type DesktopPageLayout,
  type DesktopPagerHandle,
  type DesktopIconPlacementMode,
  type GridPlacement,
} from '@xyzos/desk-ui';
import { DesktopPadGrid } from './DesktopPadGrid';
import { docText } from '../blocks/docText';
import { categories } from '../registry';
import {
  appearanceAppSpec,
  desktopIconPixels,
  type DesktopIconSize,
  type DesktopIconSort,
} from './appearance';
import { docsMessages } from './locale';
import { useLanguage } from './LocaleProvider';
import type { DesktopPadGroup } from './usePreferences';

interface DesktopCategoryIconsProps {
  pager: RefObject<DesktopPagerHandle | null>;
  onPageMenu: (x: number, y: number, appId?: string) => void;
  desktopMode?: 'pc' | 'pad';
  padPages: DesktopPageLayout;
  padGroups: DesktopPadGroup[];
  iconSize: DesktopIconSize;
  placementMode: DesktopIconPlacementMode;
  autoArrange: boolean;
  sort: DesktopIconSort;
  layout: readonly GridPlacement[];
  onLayoutChange: (layout: GridPlacement[], groups: DesktopPadGroup[]) => void;
  onPadPages: (layout: DesktopPageLayout, groups?: DesktopPadGroup[]) => void;
  selectedIds: readonly string[];
  onSelectionChange: (ids: string[]) => void;
  onOpen: (id: string) => void;
}

/** App shortcuts on the docs desktop (doc categories + Appearance Settings app) backed by persisted state. */
export function DesktopCategoryIcons({
  pager,
  onPageMenu,
  desktopMode = 'pc',
  padPages,
  padGroups,
  iconSize,
  placementMode,
  autoArrange,
  sort,
  layout,
  onLayoutChange,
  onPadPages,
  selectedIds,
  onSelectionChange,
  onOpen,
}: DesktopCategoryIconsProps) {
  const docs = useMessages(docsMessages).docs;
  const language = useLanguage();
  // Pad 桌面使用更紧凑的图标步进，避免在电脑窗口切换到 Pad 后仍沿用
  // 电脑桌面的超宽网格。布局仍由公共 DesktopIconGrid 负责计算和持久化。
  const effectiveIconSize = desktopMode === 'pad' ? 'small' : iconSize;
  const size = desktopIconPixels[effectiveIconSize];
  const entries = [
    ...categories.map(({ id, name, icon, color }) => ({
      id,
      label: docText(name, language.current),
      icon,
      color,
    })),
    appearanceAppSpec(docs.menu.appearanceSettings),
  ];
  const ordered =
    sort === 'name' ? [...entries].sort((a, b) => a.label.localeCompare(b.label, language.current)) : entries;
  const items: readonly DesktopIconGridItem[] = ordered.map(({ id, label, icon, color }) => ({
    id,
    label,
    app: { icon, color, shadow: 'tinted', size },
  }));
  const viewport = useRef<HTMLDivElement>(null);
  const viewportProps = useDesktopIconViewport(viewport, items.length, size);

  if (desktopMode === 'pad') {
    return (
      <DesktopIcons ref={viewport} className="docs-desktop-grid-area" data-desktop-mode="pad">
        <DesktopPadGrid pager={pager} items={items} iconSize={size + 8} padPages={padPages} padGroups={padGroups}
          onOpen={onOpen} onPageMenu={onPageMenu} onPadPages={onPadPages} />
      </DesktopIcons>
    );
  }

  return (
    <DesktopIcons
      ref={viewport}
      className="docs-desktop-grid-area"
      data-desktop-mode={desktopMode}
      style={{ '--docs-icon-min-width': `${Math.max(84, size + 28)}px` } as CSSProperties}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && event.button === 0) onSelectionChange([]);
      }}
    >
      <GroupedDesktopGrid
        groups={padGroups}
        folderLabels={docs.menu.folder}
        className="docs-desktop-grid"
        label={docs.desktopIcons.gridAria}
        items={items}
        placementMode={placementMode}
        autoArrange={autoArrange}
        {...viewportProps}
        layout={layout}
        onLayoutChange={onLayoutChange}
        selectedIds={selectedIds}
        onSelectionChange={onSelectionChange}
        onOpen={(item) => onOpen(item.id)}
      />
    </DesktopIcons>
  );
}
