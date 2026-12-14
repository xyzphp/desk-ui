import { useState } from 'react';
import {
  Avatar,
  Button,
  CheckboxGroup,
  Radio,
  RadioGroup,
  ReviewDialog,
  ReviewHeader,
  ReviewSection,
  Tag,
} from '@xyzos/desk-ui';

export function ReviewDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>预览导出</Button>
      <ReviewDialog
        open={open}
        title="导出预览"
        onCancel={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>取消</Button>
            <Button variant="primary" icon="check" onClick={() => setOpen(false)}>
              确认导出
            </Button>
          </>
        }
      >
        <ReviewHeader
          graphic={<Avatar name="报表" icon="file-text" shape="rounded" size={56} decorative />}
          name="月度报表"
          identifier="monthly-report"
          status={<Tag tone="info">PDF</Tag>}
        />
        <ReviewSection title="导出设置" icon="file-text">
          <RadioGroup label="范围" variant="card" defaultValue="current">
            <Radio value="current">当前页</Radio>
            <Radio value="all">全部页面</Radio>
          </RadioGroup>
          <CheckboxGroup
            label="附加内容"
            variant="card"
            defaultValue={['chart']}
            options={[
              { label: '图表', value: 'chart' },
              { label: '注释', value: 'note' },
            ]}
          />
        </ReviewSection>
      </ReviewDialog>
    </>
  );
}
