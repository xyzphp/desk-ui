import { useState, type CSSProperties } from 'react';
import { SoftLightControls, softLightBackground, softLightMotion, softLightDefaults, type SpotSettings, Button, GradientDirection, type GradientLine, ColorPicker, Field, FormActions, Grid, Stack, Text, type ColorPreset } from '@xyzos/desk-ui';

const presets: readonly ColorPreset[] = [
  { value: '#0a84ff', label: '蓝色' }, { value: '#198455', label: '绿色' },
  { value: '#ae781d', label: '橙色' }, { value: '#d0444a', label: '红色' },
];
export function ColorPickerDemo() {
  const [spots, setSpots] = useState<SpotSettings>(softLightDefaults);
  const [line, setLine] = useState<GradientLine>(['topLeft', 'bottomRight']);
  const [result, setResult] = useState('尚未读取');
  return <Stack gap="lg">
    <form onSubmit={(event) => { event.preventDefault(); setResult(String(new FormData(event.currentTarget).get('color'))); }}>
      <Stack gap="lg">
        <Field label="强调颜色" required hint="输入 #RGB 或 #RRGGBB，失焦后规范为六位小写 HEX。">
          <ColorPicker name="color" defaultValue="#0a84ff" presets={presets} required />
        </Field>
        <FormActions><Button type="reset">重置</Button><Button type="submit" variant="primary">读取颜色</Button></FormActions>
        <Text tone="muted" role="status">表单颜色：{result}</Text>
      </Stack>
    </form>
    <div className="docs-gradient-preview ds-soft-light" style={{
      background: softLightBackground(spots), '--ds-ambient-motion': softLightMotion(spots),
    } as CSSProperties} />
    <SoftLightControls value={spots} onChange={(patch) => setSpots((current) => ({ ...current, ...patch }))}
      labels={{ spotLayout: '光斑分布', scattered: '错落', edges: '四周', spotMotion: '光斑动态',
        still: '静止', slow: '慢速', normal: '标准', spotCount: '光斑数量', spotSize: '光斑大小' }} />
    <GradientDirection value={line} onChange={setLine} background="var(--bg-win)" labels={{
      direction: '方向', start: '起点', end: '终点', points: {
        topLeft: '左上', top: '上边', topRight: '右上', right: '右边', bottomRight: '右下', bottom: '下边', bottomLeft: '左下', left: '左边',
      },
    }} />
    <Grid columns={2}>
      <Field label="只读颜色"><ColorPicker value="#198455" readOnly presets={presets} /></Field>
      <Field label="禁用颜色"><ColorPicker value="#d0444a" disabled /></Field>
    </Grid>
  </Stack>;
}
