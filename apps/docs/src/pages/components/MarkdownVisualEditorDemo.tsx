import { useState } from 'react';
import { Inline, MarkdownVisualEditor, Panel, Text } from '@xyzos/desk-ui';
import coast from '../../assets/preview-coast.svg?no-inline';
import lake from '../../assets/preview-lake.svg?no-inline';

const initial = `# 产品说明

直接在这里修改文字，或者选中图片调整宽度和排列。

![湖边](project-file:1 =260 row=2)
![海岸](project-file:2 =260 row=2)

- [x] 写好提纲
- [ ] 补充截图`;

// 图片地址只接受本站根路径。
const rootPath = (url: string) => new URL(url, window.location.href).pathname;
const media = {
  'project-file:1': { url: rootPath(lake), image: true },
  'project-file:2': { url: rootPath(coast), image: true },
};

export function MarkdownVisualEditorDemo() {
  const [value, setValue] = useState(initial);
  // 只有工具栏、图片设置或撤销等外部改动才更新它，直接输入时保持不变，光标才不会丢失。
  const [renderSource, setRenderSource] = useState(initial);
  const [selection, setSelection] = useState<[number, number]>([0, 0]);
  const [panelHost, setPanelHost] = useState<HTMLDivElement | null>(null);
  const [message, setMessage] = useState('');
  return (
    <Panel>
      <div ref={setPanelHost} />
      <MarkdownVisualEditor
        id="markdown-visual-demo"
        editableLabel="正文，可直接编辑"
        readonlyLabel="正文"
        placeholder="从这里开始写作…"
        maxLength={2000}
        maxLengthMessage="正文不能超过 2,000 个字符"
        value={value}
        renderSource={renderSource}
        media={media}
        mode="preview"
        editable
        selection={selection}
        restore={{ revision: 0, start: 0, end: 0 }}
        panelHost={panelHost}
        onChange={(next, start, end, syncPreview = true) => {
          setValue(next);
          setSelection([start, end]);
          setMessage('');
          if (syncPreview) setRenderSource(next);
        }}
        onSelection={(start, end) => setSelection([start, end])}
        onUploadFiles={(files) => setMessage(`收到 ${files.length} 个文件，上传由宿主处理`)}
        onHistory={(direction) => setMessage(direction < 0 ? '撤销由宿主处理' : '重做由宿主处理')}
        onFormat={(format) => setMessage(`快捷键：${format}`)}
        onError={setMessage}
      />
      <Inline>
        <Text size="sm" tone="muted" role="status">
          {message || `${value.length} / 2000`}
        </Text>
      </Inline>
    </Panel>
  );
}
