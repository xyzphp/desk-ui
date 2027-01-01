import { useState } from 'react';
import {
  Button,
  ClockCard,
  Desktop,
  DesktopCard,
  DesktopCardToolbar,
  DesktopNote,
  Input,
  Modal,
  RangeInput,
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
    <div className="ds-scrollable" style={{ position: 'relative', zIndex: 1, padding: 20, width: 'min(100%, 420px)',
      height: '100%', overflow: 'auto', display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <DesktopCardToolbar title="桌面卡片" cardStyle={cardStyle} />
        <SegmentedControl
          aria-label="卡片样式"
          options={[
            { value: 'frosted', label: '毛玻璃' },
            { value: 'liquid', label: '液态玻璃' },
          ]}
          value={material}
          onChange={setCardStyle}
        />
      </div>
      <DesktopCard
        title="卡片外观预览"
        icon="sparkles"
        cardStyle={cardStyle}
        meta={{ frosted: '毛玻璃', liquid: '液态玻璃' }[material]}
      >
        <Text as="p" size="sm">
          毛玻璃柔化壁纸，液态玻璃在卡片边缘反射光线。
        </Text>
        <Text size="sm" tone="muted">
          液态玻璃支持亮暗主题。
        </Text>
        <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
          <Input aria-label="卡片输入" placeholder="输入文字" />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button onClick={() => setModalOpen(true)}>打开弹窗</Button>
            <Button variant="quiet" onClick={() => setCardStyle(material === 'liquid' ? 'frosted' : 'liquid')}>切换材质</Button>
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

export function GlassSurfaceDemo() {
  const { dark } = useDesktop();
  const [cardStyle, setCardStyle] = useState<DesktopCardStyle>('frosted');
  const [wallpaperDim, setWallpaperDim] = useState(10);
  const material = resolveDesktopCardStyle(cardStyle, dark === true);
  return (
    <Desktop
      wallpaper="sonoma"
      wallpaperContrast="enhanced"
      wallpaperDim={wallpaperDim}
      cardStyle={cardStyle}
      style={{ height: 'auto', minHeight: 320, padding: 20 }}
    >
      <div style={{ position: 'relative', display: 'grid', gap: 12 }}>
        <RangeInput
          label="壁纸蒙版强度"
          value={wallpaperDim}
          onValueChange={setWallpaperDim}
          min={0}
          max={100}
          step={1}
          suffix="%"
          disabled={dark === true}
        />
        <SegmentedControl
          variant="overlay"
          aria-label="玻璃材质"
          value={material}
          onChange={setCardStyle}
          options={[
            { value: 'frosted', label: '毛玻璃' },
            { value: 'liquid', label: '液态玻璃' },
          ]}
        />
        <div
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12 }}
        >
          <DesktopCard title="登录" collapsible={false} data-glass-white={material === 'liquid' ? '' : undefined}>
            <Input aria-label="账号" placeholder="账号" />
          </DesktopCard>
          <DesktopCard title="桌面卡片" collapsible={false}>
            <Text>今日计划</Text>
            <Text as="p" tone="muted">
              今天 18:00 前完成
            </Text>
          </DesktopCard>
          <section
            className="ds-glass-surface"
            aria-label="自定义布局"
            style={{ borderRadius: 'var(--ds-radius-xxl)', padding: 14 }}
          >
            <strong>自定义布局</strong>
            <div
              className="ds-glass-surface ds-glass-surface--inset"
              style={{ borderRadius: 'var(--ds-radius-md)', padding: 10, marginTop: 12 }}
            >
              <Text>准备周报</Text>
            </div>
            <Input aria-label="任务名称" placeholder="任务名称" />
          </section>
        </div>
      </div>
    </Desktop>
  );
}
