import { useState, type CSSProperties } from 'react';
import {
  Button,
  Desktop,
  DesktopCard,
  Field,
  Input,
  PasswordInput,
  SegmentedControl,
  Stack,
  Switch,
  Tag,
  Text,
  supportsGlassRefraction,
  useDesktop,
  useVisualEffectsPreferences,
  type WallpaperName,
} from '@xyzos/desk-ui';

/** 折射玻璃的登录卡片：可与同主题下的 CSS 玻璃对比，鼠标移入时高光转向鼠标并出现彩虹光晕。 */
export function GlassRefractionDemo() {
  const { dark } = useDesktop();
  const effects = useVisualEffectsPreferences();
  const [wallpaper, setWallpaper] = useState<WallpaperName>('sonoma');
  const [refractive, setRefractive] = useState(true);
  const reduced = effects.forcedColors || effects.increasedContrast || effects.reducedTransparency;
  const status = !supportsGlassRefraction()
    ? '当前浏览器不支持折射，显示毛玻璃或液态玻璃'
    : reduced
      ? '已按系统的高对比度或降低透明度设置关闭折射'
      : null;
  return (
    <Desktop
      wallpaper={wallpaper}
      cardStyle={refractive ? 'refractive' : dark ? 'liquid' : 'frosted'}
      style={{ height: 'auto', minHeight: 400, padding: 20 }}
    >
      <div
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <section
          className="ds-glass-surface"
          aria-label="对比设置"
          style={{ display: 'grid', gap: 12, padding: 14, borderRadius: 'var(--ds-radius-xxl)' }}
        >
          <SegmentedControl
            variant="overlay"
            aria-label="壁纸"
            value={wallpaper}
            onChange={setWallpaper}
            options={[
              { value: 'sonoma', label: '静态壁纸' },
              { value: 'galaxy', label: '动态壁纸' },
            ]}
          />
          <Switch checked={refractive} onCheckedChange={setRefractive}>
            折射玻璃
          </Switch>
          {status && <Tag tone="warning">{status}</Tag>}
        </section>
        <div style={{ justifySelf: 'center', width: 'min(100%, 340px)' }}>
          <DesktopCard
            title="登录"
            aria-label="登录"
            headerless
            collapsible={false}
            style={{ '--ds-card-padding': '34px' } as CSSProperties}
          >
            <Stack gap="md">
              <Text as="p" size="lg" strong style={{ margin: 0, textAlign: 'center' }}>
                登录
              </Text>
              <Field label="用户名">
                <Input autoComplete="off" placeholder="name@example.com" />
              </Field>
              <Field label="密码">
                <PasswordInput autoComplete="off" />
              </Field>
              <Button variant="primary" block>
                登录
              </Button>
            </Stack>
          </DesktopCard>
        </div>
      </div>
    </Desktop>
  );
}
