import lake from '../../assets/preview-lake.svg?no-inline';
import { MarkdownView, Panel } from '@xyzos/desk-ui';

const sample = `# 项目说明

**目标**：安全显示常用 Markdown。

- [x] 任务清单
- [ ] 后续跟进

> 引用与说明

| 类型 | 处理方式 |
| --- | --- |
| 原始 HTML | 按文字显示 |
| 外部图片 | 显示为链接 |

| 路径 | 用途 |
| --- | --- |
| \`/api/workspaces/{workspaceId}/documents/{documentId}\` | 行内代码保持单行，较长的说明文字按单元格宽度换行。窄容器中可横向滚动表格查看完整路径。 |

\`\`\`ts
const title = '<script>按文字显示</script>';
\`\`\`

[安全网页链接](https://example.com/docs)

![外部图片不会自动加载](https://example.com/image.png)

<script>run()</script>`;

export function MarkdownViewDemo() {
  return (
    <Panel>
      <MarkdownView
        value={sample}
        after={
          <p>
            <a href={lake} download>湖景.svg</a>
          </p>
        }
      />
    </Panel>
  );
}
