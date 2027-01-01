import { Icon, Lead, Panel, Title, iconNames, useLocale } from '@xyzos/desk-ui';
import { Demo } from '../../blocks/Demo';
import { PropsTable } from '../../blocks/PropsTable';
import { docText } from '../../blocks/docText';
import type { ComponentDoc } from '../../blocks/types';

export const iconDoc: ComponentDoc = {
  name: { 'zh-CN': '图标', 'en-US': 'Icons' },
  summary: {
    'zh-CN': '用 IconName 选择图库中已注册的图标，颜色默认跟随文字。',
    'en-US': 'Choose a registered icon by its IconName. Icons inherit the text color.',
  },
  usage: [
    '从 @xyzos/desk-ui 导入 Icon。使用 name 选择图标，用 size 指定像素尺寸。',
    '图标来自 Lucide（lucide-react，ISC License），部分图标衍生自 Feather Icons（MIT License）。',
  ],
  demos: [
    {
      title: '尺寸与颜色',
      description: '图标默认跟随字号，在按钮、列表等容器内由容器样式限定尺寸。',
      code: `import { Icon } from '@xyzos/desk-ui';

<>
  <Icon name="settings" />
  <Icon name="settings" size={20} />
  <Icon name="settings" size={28} style={{ color: 'var(--accent)' }} />
</>`,
      render: () => (
        <>
          <Icon name="settings" />
          <Icon name="settings" size={20} />
          <Icon name="settings" size={28} style={{ color: 'var(--accent)' }} />
        </>
      ),
    },
    {
      title: '媒体播放',
      description: '上一首、音量、静音、播放、下一首与播放列表。',
      code: `import { Icon } from '@xyzos/desk-ui';

<>
  <Icon name="skip-back" /> <Icon name="volume-2" /> <Icon name="volume-x" />
  <Icon name="play" /> <Icon name="skip-forward" /> <Icon name="list-music" />
</>`,
      render: () => (
        <>
          <Icon name="skip-back" />
          <Icon name="volume-2" />
          <Icon name="volume-x" />
          <Icon name="play" />
          <Icon name="skip-forward" />
          <Icon name="list-music" />
        </>
      ),
    },
  ],
  api: [{
    component: 'Icon',
    props: [
      { name: 'name', type: 'IconName', description: '必填，已注册的图标名称。' },
      { name: 'size', type: 'number', description: '像素尺寸，缺省为 1em。' },
      { name: 'strokeWidth', type: 'number | string', default: '1.8', description: '图标线宽。' },
    ],
  }],
  a11y: [
    '图标默认 aria-hidden 且不可聚焦。图标单独表达含义时，用外层控件的文字或 aria-label 提供可访问名称。',
    '不使用 emoji 或文字符号充当图标。',
  ],
};

/** 图标页是图库，不走通用组件页模板。 */
export function IconPage() {
  const locale = useLocale();
  return (
    <div className="docs-content">
      <header className="docs-stack">
        <Title>{docText(iconDoc.name, locale)}</Title>
        <Lead>{docText(iconDoc.summary, locale)}</Lead>
        {iconDoc.usage.map((item) => <p key={item}>{item}</p>)}
      </header>

      <h2 className="docs-section-title">示例</h2>
      {iconDoc.demos.map((demo) => <Demo key={demo.title} {...demo} />)}
      <h2 className="docs-section-title">图库（{iconNames.length}）</h2>
      <Panel>
        <div className="docs-icons">
          {iconNames.map((name) => (
            <div key={name} className="docs-icon-cell">
              <Icon name={name} />
              <span>{name}</span>
            </div>
          ))}
        </div>
      </Panel>

      <h2 className="docs-section-title">组件属性</h2>
      {iconDoc.api.map((api) => <PropsTable key={api.component} {...api} />)}

      <h2 className="docs-section-title">无障碍与规范</h2>
      <Panel>
        <ul className="docs-list">
          {iconDoc.a11y.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </Panel>
    </div>
  );
}
