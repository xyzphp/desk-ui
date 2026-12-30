import { useState, type CSSProperties } from 'react';
import {
  Button,
  Desktop,
  DesktopCard,
  Field,
  Input,
  PasswordInput,
  Range,
  SegmentedControl,
  Stack,
  Switch,
  Tag,
  Text,
  useVisualEffectsPreferences,
  type WallpaperName,
} from '@xyzos/desk-ui';

export function GlassRefractionDemo() {
  const effects = useVisualEffectsPreferences();
  const [wallpaper, setWallpaper] = useState<WallpaperName>('sonoma');
  const [clarity, setClarity] = useState(80);
  const [liquid, setLiquid] = useState(true);
  const reduced = effects.forcedColors || effects.increasedContrast || effects.reducedTransparency;
  const status = reduced ? '已按系统辅助功能设置降低透明度' : null;
  return (
    <Desktop
      wallpaper={wallpaper}
      wallpaperMotion={wallpaper === 'galaxy'}
      glassTransparency={clarity}
      cardStyle={liquid ? 'liquid' : 'frosted'}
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
          <Switch checked={liquid} onCheckedChange={setLiquid}>
            液态玻璃
          </Switch>
          {liquid && !reduced && (
            <Field label={`玻璃透明度 ${clarity}%`}>
              <Range aria-label="玻璃透明度" min={0} max={100} value={clarity} onValueChange={setClarity} />
            </Field>
          )}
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
