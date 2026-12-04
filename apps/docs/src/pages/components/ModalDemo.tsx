import { useEffect, useId, useRef, useState } from 'react';
import { Button, Field, Input, Modal, Notice, Select } from '@xyzos/desk-ui';

export function ModalDemo() {
  const formID = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('周末计划');
  const [saved, setSaved] = useState('');
  const [platform, setPlatform] = useState<'macos' | 'windows'>('windows');
  const [surface, setSurface] = useState<'glass' | 'solid'>('solid');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setBusy(false), 2000);
    return () => clearTimeout(timer);
  }, [busy]);
  return (
    <>
      <Select
        aria-label="窗口风格"
        value={platform}
        onChange={(event) => setPlatform(event.target.value as 'macos' | 'windows')}
      >
        <option value="windows">Windows</option>
        <option value="macos">macOS</option>
      </Select>
      <Select
        aria-label="弹窗表面"
        value={surface}
        onChange={(event) => setSurface(event.target.value as 'glass' | 'solid')}
      >
        <option value="solid">实色表面</option>
        <option value="glass">玻璃表面</option>
      </Select>
      <Button onClick={() => setOpen(true)}>编辑详细设置</Button>
      {saved && <Notice>已保存：{saved}</Notice>}
      <Modal
        open={open}
        title="详细设置"
        description="可组合任意表单、列表和底部操作。"
        titlebarPlatform={platform}
        surface={surface}
        initialFocus={field}
        onCancel={() => setOpen(false)}
        busy={busy}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>取消</Button>
            <Button
              variant="primary"
              type="submit"
              form={formID}
            >
              保存
            </Button>
          </>
        }
      >
        <form
          id={formID}
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(name);
            setOpen(false);
          }}
        >
          <Field label="名称">
            <Input ref={field} required value={name} onChange={(event) => setName(event.currentTarget.value)} />
          </Field>
          <Notice tone="info">示例只更新本页状态，关闭后再次打开保留草稿。</Notice>
          <Button onClick={() => setBusy(true)}>演示忙碌状态（两秒）</Button>
        </form>
      </Modal>
    </>
  );
}
