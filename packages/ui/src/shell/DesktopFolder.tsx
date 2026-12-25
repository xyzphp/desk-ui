import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLabels } from '../foundation/ConfigProvider';
import { Button, IconButton } from '../primitives/Button';
import { AppIcon } from './AppIcon';
import { DesktopCard } from './DesktopCard';
import type { DesktopIconGridItem } from './DesktopIconGrid';
import { Modal } from './Modal';
import { SegmentedControl } from './Pickers';
import { groupSizes, type GroupSize, type useGroupOrder } from './groupOrder';

type FolderDraft = { name: string } & GroupSize;
const sizeOptions = groupSizes.map(({ cols, rows }) => ({ value: `${cols}x${rows}`, label: `${cols}×${rows}`, cols, rows }));
interface DesktopFolderProps {
  name: string;
  draft?: FolderDraft;
  labels: Record<'title' | 'rename' | 'size' | 'edit' | 'done' | 'remove' | 'split', string>;
  items: readonly DesktopIconGridItem[];
  order: ReturnType<typeof useGroupOrder>;
  onEdit: () => void;
  onChange: (draft?: FolderDraft) => void;
  onDone: () => void;
  onClose: () => void;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
  onSplit: () => void;
}

export function GroupDragPreview({ items, order }: Pick<DesktopFolderProps, 'items' | 'order'>) {
  const drag = order.preview;
  const item = drag && items.find((entry) => entry.id === drag.source);
  if (!drag || !item) return null;
  return createPortal(
    <div ref={(node) => order.attachPreview(node)} className="ds-group-drag-preview" aria-hidden="true" style={{ translate: `${drag.x}px ${drag.y}px` }}>
      <AppIcon {...item.app} size={52} />
    </div>, document.body,
  );
}

export function DesktopFolder({
  name, draft, labels, items, order, onEdit, onChange, onDone, onClose, onOpen, onRemove, onSplit,
}: DesktopFolderProps) {
  const modal = useLabels('modal');
  const title = name || labels.title;
  const input = useRef<HTMLInputElement>(null);
  const editing = !!draft;
  useLayoutEffect(() => {
    if (editing) input.current?.focus({ preventScroll: true });
  }, [editing]);
  function dismiss() {
    if (draft) onDone();
    onClose();
  }
  return (
    <Modal open title={title} closeOnBackdrop onCancel={dismiss} className="ds-dialog-layer ds-folder-layer"
      renderNative={({ titleId }) => (
        <div className="ds-folder-sheet" data-desktop-interactive="">
          <GroupDragPreview items={items} order={order} />
          <DesktopCard className="ds-folder-card" title={title} headerless tilt={false}>
            <header className="ds-folder-heading">
              {draft && <Button className="ds-folder-done" variant="quiet" onClick={onDone}>{labels.done}</Button>}
              <h2 id={titleId} aria-label={title}>
                {draft ? (
                  <input ref={input} aria-label={labels.rename} maxLength={32} placeholder={labels.title} value={draft.name}
                    onChange={(event) => onChange({ ...draft, name: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.nativeEvent.isComposing) onDone();
                    }} />
                ) : (
                  <button type="button" onClick={onEdit} onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse' && !event.buttons) onEdit();
                  }}>{title}</button>
                )}
              </h2>
              <IconButton icon="x" variant="quiet" label={modal.close} onClick={dismiss} />
            </header>
            {draft && (
              <div className="ds-folder-size">
                <SegmentedControl aria-label={labels.size} variant="settings" value={`${draft.span}x${draft.rows ?? draft.span}`}
                  options={sizeOptions}
                  onChange={(value) => {
                    const size = sizeOptions.find(option => option.value === value);
                    if (size) onChange({ ...draft, span: size.cols, rows: size.rows });
                  }} />
              </div>
            )}
            <div className="ds-folder-scroll ds-scrollable">
              <div className="ds-folder-members" data-editing={!!draft || undefined} {...order.handlers}
                onPointerMove={(event) => {
                  if (draft || event.pointerType !== 'touch') order.handlers.onPointerMove?.(event);
                }}>
                {items.map((item) => {
                  const open = () => { if (!draft) { onClose(); onOpen(item.id); } };
                  return (
                    <div key={item.id} {...order.memberProps(item.id)}>
                      <AppIcon {...item.app} variant="desktop" size={56} label={item.label} unreadCount={item.unreadCount}
                        attention={item.attention} onClick={open} onOpen={open} />
                      {draft && <IconButton icon="minus" label={labels.remove + ' ' + item.label} onClick={() => onRemove(item.id)} />}
                    </div>
                  );
                })}
              </div>
              {draft && <Button className="ds-folder-split" variant="quiet" onClick={onSplit}>{labels.split}</Button>}
            </div>
          </DesktopCard>
        </div>
      )} />
  );
}
