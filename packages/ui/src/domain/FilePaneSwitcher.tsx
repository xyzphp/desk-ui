import { SegmentedControl } from '../shell/Pickers';

export type FilePane = 'library' | 'files' | 'info';

export function FilePaneSwitcher({ value, onChange, labels }: {
  value: FilePane;
  onChange: (pane: FilePane) => void;
  labels: Record<FilePane, string>;
}) {
  return (
    <div className="ds-file-pane-switcher">
      <SegmentedControl aria-label={labels.files} value={value} onChange={onChange}
        options={(['library', 'files', 'info'] as const).map(key => ({ value: key, label: labels[key] }))} />
    </div>
  );
}
