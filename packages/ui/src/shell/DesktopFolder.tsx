import { useLabels } from '../foundation/ConfigProvider';
import { Button, IconButton } from '../primitives/Button';
import { AppIcon } from './AppIcon';
import { DesktopCard } from './DesktopCard';
import type { DesktopIconGridItem } from './DesktopIconGrid';
import { Modal } from './Modal';
import { SegmentedControl } from './Pickers';
import type { useGroupOrder } from './groupOrder';

type FolderDraft = { name: string; span: 1 | 2 | 3 };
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

export function DesktopFolder({
  name, draft, labels, items, order, onEdit, onChange, onDone, onClose, onOpen, onRemove, onSplit,
}: DesktopFolderProps) {
  const modal = useLabels('modal');
  const title = name || labels.title;
  const dismiss = () => draft ? onChange(undefined) : onClose();
  return (
    <Modal open title={title} closeOnBackdrop onCancel={dismiss} className="ds-dialog-layer ds-folder-layer"
      renderNative={({ titleId }) => (
        <div className="ds-folder-sheet" data-desktop-interactive="">
          <header className="ds-folder-heading">
            <IconButton icon="x" variant="quiet" label={modal.close} onClick={dismiss} />
            <h2 id={titleId} aria-label={title}>
              {draft ? (
                <input aria-label={labels.rename} maxLength={32} placeholder={labels.title} value={draft.name}
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => onChange({ ...draft, name: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) onDone();
                  }} />
              ) : <button type="button" onClick={onEdit}>{title}</button>}
            </h2>
            <Button variant={draft ? 'primary' : 'quiet'} onClick={draft ? onDone : onEdit}>
              {draft ? labels.done : labels.edit}
            </Button>
          </header>
          <DesktopCard className="ds-folder-card" title={title} headerless tilt={false} data-glass-adaptive="" data-glass-ink="">
            {draft && (
              <div className="ds-folder-size">
                <SegmentedControl aria-label={labels.size} variant="settings" value={String(draft.span)}
                  options={['1', '2', '3'].map((value) => ({ value, label: value + ' × ' + value }))}
                  onChange={(value) => onChange({ ...draft, span: value === '3' ? 3 : value === '2' ? 2 : 1 })} />
              </div>
            )}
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
          </DesktopCard>
        </div>
      )} />
  );
}
