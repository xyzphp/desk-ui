import { useState } from 'react';
import {
  Button,
  ClockCard,
  DesktopCard,
  DesktopCardToolbar,
  DesktopNote,
  Input,
  Modal,
  SegmentedControl,
  Text,
  useDesktop,
  resolveDesktopCardStyle,
  type DesktopCardStyle,
} from '@xyzos/desk-ui';

export function DesktopCardStyleDemo() {
  const { dark } = useDesktop();
  const [cardStyle, setCardStyle] = useState<DesktopCardStyle>('frosted');
  const material = resolveDesktopCardStyle(cardStyle, dark === true);
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <div style={{ position: 'relative', zIndex: 1, padding: 20, width: 'min(100%, 420px)', display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <DesktopCardToolbar title="桌面卡片" cardStyle={cardStyle} />
        <SegmentedControl
          aria-label="卡片样式"
          options={[
            { value: 'frosted', label: '毛玻璃' },
            { value: 'liquid', label: '液态玻璃', disabled: !dark },
            { value: 'clear', label: '通透玻璃', disabled: !dark },
          ]}
          value={material}
          onChange={setCardStyle}
        />
      </div>
      <DesktopCard
        title="卡片外观预览"
        icon="sparkles"
        cardStyle={cardStyle}
        meta={{ frosted: '毛玻璃', liquid: '液态玻璃', clear: '通透玻璃' }[material]}
      >
        <Text as="p" size="sm">
          毛玻璃柔化壁纸，液态玻璃与通透玻璃可随鼠标轻微倾斜。
        </Text>
        <Text size="sm" tone="muted">
          切到暗色主题后可选液态玻璃和通透玻璃，浅色主题使用毛玻璃。
        </Text>
        <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
          <Input aria-label="卡片输入" placeholder="输入文字" />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button onClick={() => setModalOpen(true)}>打开弹窗</Button>
            <Button variant="quiet">透明按钮</Button>
          </div>
          <Modal
            open={modalOpen}
            title="主题文字"
            description="弹窗标题、正文和操作使用当前主题的文字颜色。"
            onCancel={() => setModalOpen(false)}
            footer={
              <>
                <Button onClick={() => setModalOpen(false)}>关闭</Button>
                <Button variant="primary" onClick={() => setModalOpen(false)}>
                  确认
                </Button>
              </>
            }
          >
            <Text as="p">验证信息</Text>
            <Text as="p" tone="muted">
              当前状态已就绪。
            </Text>
            <Input aria-label="弹窗输入" placeholder="输入文字" />
          </Modal>
          <DesktopCard title="实色内容" variant="solid" collapsible={false}>
            <Text size="sm" tone="muted">
              面板内容使用当前主题的文字颜色。
            </Text>
          </DesktopCard>
        </div>
      </DesktopCard>
      <ClockCard title="世界时钟" cardStyle={cardStyle} now={Date.UTC(2026, 0, 15, 8, 30)} timeZone="Asia/Tokyo" />
      <DesktopNote title="随手记" cardStyle={cardStyle} placement="card" inputProps={{ rows: 2 }} />
    </div>
  );
}
