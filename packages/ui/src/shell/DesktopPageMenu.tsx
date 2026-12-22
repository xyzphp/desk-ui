import { ContextMenuDivider, ContextMenuItem, ContextMenuSubmenu } from './ContextMenu';
import type { DesktopPagerHandle } from './DesktopPager';

export interface DesktopPageMenuProps {
  pager?: DesktopPagerHandle;
  appId?: string;
  labels: {
    managePages: string;
    addLeft: string;
    addRight: string;
    moveLeft: string;
    moveRight: string;
    setHome: string;
    deletePage: string;
    moveToPage: string;
    pageNumber: (page: number) => string;
  };
  onRemovePage?: () => void;
}

export function DesktopPageMenu({ pager, appId, labels, onRemovePage }: DesktopPageMenuProps) {
  return (
    <>
      {pager && !appId && (
        <>
          <ContextMenuSubmenu icon="layout-grid" label={labels.managePages}>
            <ContextMenuItem icon="plus" disabled={pager.count >= 512} onClick={() => pager.add(-1)}>
              {labels.addLeft}
            </ContextMenuItem>
            <ContextMenuItem icon="plus" disabled={pager.count >= 512} onClick={() => pager.add(1)}>
              {labels.addRight}
            </ContextMenuItem>
            <ContextMenuDivider />
            <ContextMenuItem disabled={pager.page === 0} onClick={() => pager.move(-1)}>
              {labels.moveLeft}
            </ContextMenuItem>
            <ContextMenuItem disabled={pager.page === pager.count - 1} onClick={() => pager.move(1)}>
              {labels.moveRight}
            </ContextMenuItem>
            <ContextMenuItem
              checked={pager.page === pager.home}
              disabled={pager.page === pager.home}
              onClick={pager.setHome}
            >
              {labels.setHome}
            </ContextMenuItem>
            {pager.count > 1 && (
              <ContextMenuItem icon="trash-2" disabled={!pager.empty || !onRemovePage} onClick={onRemovePage}>
                {labels.deletePage}
              </ContextMenuItem>
            )}
          </ContextMenuSubmenu>
          <ContextMenuDivider />
        </>
      )}
      {pager && appId && pager.count > 1 && (
        <ContextMenuSubmenu icon="layout-grid" label={labels.moveToPage}>
          {pager.snapshot.pages.map((_, i) => (
            <ContextMenuItem
              key={i}
              checked={pager.page === i}
              disabled={pager.page === i}
              onClick={() => pager.moveItem(appId!, i)}
            >
              {labels.pageNumber(i + 1)}
            </ContextMenuItem>
          ))}
        </ContextMenuSubmenu>
      )}
    </>
  );
}
