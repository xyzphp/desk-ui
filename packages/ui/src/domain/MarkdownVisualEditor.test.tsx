import userEvent from '@testing-library/user-event';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MarkdownVisualEditor } from './MarkdownVisualEditor';

const initial = '![diagram](project-file:1 =240)';
const media = { 'project-file:1': { url: '/files/1', image: true } };

function Harness() {
  const [value, setValue] = useState(initial);
  const [renderSource, setRenderSource] = useState(initial);
  const [selection, setSelection] = useState<[number, number]>([0, 0]);
  const [panelHost, setPanelHost] = useState<HTMLDivElement | null>(null);
  const restore = { revision: 0, start: 0, end: 0 };
  return (
    <>
      <button type="button">可见范围</button>
      <div ref={setPanelHost} />
      <MarkdownVisualEditor
        id="visual-editor"
        editableLabel="正文编辑"
        readonlyLabel="正文"
        placeholder="从这里开始写作…"
        maxLength={20_000}
        maxLengthMessage="正文不能超过 20,000 个字符。"
        renderSource={renderSource}
        value={value}
        media={media}
        mode="preview"
        editable
        busy={false}
        selection={selection}
        restore={restore}
        panelHost={panelHost}
        onChange={(next, start, end, syncPreview = true) => {
          setValue(next);
          setSelection([start, end]);
          if (syncPreview) setRenderSource(next);
        }}
        onSelection={(start, end) => setSelection([start, end])}
        onUploadFiles={vi.fn()}
        onHistory={vi.fn()}
        onFormat={vi.fn()}
        onError={vi.fn()}
      />
    </>
  );
}

describe('MarkdownVisualEditor', () => {
  it('keeps toolbar focus when leaving the visual editor without restoring its DOM selection', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const editor = screen.getByRole('textbox', { name: '正文编辑' });
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor);
    const selection = document.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    const restoreSelection = vi.spyOn(selection, 'addRange');
    try {
      await user.click(screen.getByRole('button', { name: '可见范围' }));
      expect(screen.getByRole('button', { name: '可见范围' })).toHaveFocus();
      expect(restoreSelection).not.toHaveBeenCalled();
    } finally {
      restoreSelection.mockRestore();
      selection.removeAllRanges();
    }
  });

  it('lets a user resize an authorized image and choose its row layout', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const image = container.querySelector<HTMLImageElement>('[data-md-file="project-file:1"]');
    expect(image?.getAttribute('width')).toBe('240');

    await user.click(image!);
    const panel = await screen.findByRole('group', { name: '图片设置' });
    const width = screen.getByRole('spinbutton', { name: '图片宽度' });
    expect(width).toHaveValue(240);
    fireEvent.change(width, { target: { value: '480' } });
    fireEvent.blur(width);
    await waitFor(() => expect(container.querySelector('img')?.getAttribute('width')).toBe('480'));

    const columns = screen.getByRole('combobox', { name: '每行图片数量' });
    await user.click(columns);
    const options = document.getElementById(columns.getAttribute('aria-controls')!)!;
    await user.click(within(options).getByRole('option', { name: '每行 2 张' }));
    await waitFor(() => expect(container.querySelector('img')?.getAttribute('data-md-columns')).toBe('2'));
    expect(panel).toBeInTheDocument();
  });
});
