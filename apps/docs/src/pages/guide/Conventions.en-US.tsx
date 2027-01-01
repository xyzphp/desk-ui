import { Lead, Panel, Title } from '@xyzos/desk-ui';

export function ConventionsEn() {
  return (
    <div className="docs-content">
      <header className="docs-stack">
        <Title>Conventions</Title>
        <Lead>The library follows the existing desktop conventions. Pages only write business differences; never copy shared styles to tweak colors, spacing, radius, or selection states.</Lead>
      </header>

      <h2 className="docs-section-title">Getting started</h2>
      <Panel>
        <ul className="docs-list">
          <li>Import <code className="docs-code-inline">@xyzos/desk-ui</code> once at the app entry to bring in all styles. For style-only use (such as iframe extension apps), load the build output <code className="docs-code-inline">@xyzos/desk-ui/styles.css</code>.</li>
          <li>Put list / document pages inside <code className="docs-code-inline">Workspace</code>: it provides the font, background, shared scrollbars, and container query context.</li>
          <li>The library depends on no global host object, sends no requests, and never reads or writes browser storage; host capabilities are injected through props and callbacks.</li>
          <li>Default labels come from ConfigProvider with nested inheritance; component labels or explicit text props win. Business titles, data options, and domain labels stay host-owned.</li>
        </ul>
      </Panel>

      <h2 className="docs-section-title">Styles</h2>
      <Panel>
        <ul className="docs-list">
          <li>Class names use the <code className="docs-code-inline">ds-</code> prefix, and all rules live in <code className="docs-code-inline">@layer ds</code>. Note that unlayered native CSS beats any layered rule, so never reuse native class names or write bare element selectors that reach into components.</li>
          <li>Do not override components with <code className="docs-code-inline">!important</code> or higher selector weight; extend component props first when a difference is real.</li>
          <li>Font sizes use the scale 12 / 13 / 14 / 16 / 18 / 20 / 24 / 28px, with 32 / 36px reserved for display figures such as clocks; visible text never drops below 12px and avoids relative units such as em and rem. Keep clear keyboard focus, disabled, loading, and error states.</li>
          <li>Corner radii use the six tokens <code className="docs-code-inline">--ds-radius-xs</code> to <code className="docs-code-inline">--ds-radius-xxl</code>, which follow the skin radius scale; 0, percentages, and 999px pills are also allowed.</li>
          <li>Colors reference tokens only; translucency uses <code className="docs-code-inline">color-mix(in srgb, var(--token) N%, transparent)</code>. <code className="docs-code-inline">pnpm lint</code> enforces these rules.</li>
          <li>Adapt to the container width. Use data-phone-pane on SplitLayout to switch between list and detail views on phones.</li>
        </ul>
      </Panel>

      <h2 className="docs-section-title">Behavior</h2>
      <Panel>
        <ul className="docs-list">
          <li>User text renders through React default escaping only; no <code className="docs-code-inline">dangerouslySetInnerHTML</code>.</li>
          <li>Primary flows avoid intrusive modals; secondary actions expand in place. Confirm with ConfirmDialog, and use Modal for arbitrary modal content. Confirmations for deletes and other destructive actions are centered: the title names the object, the confirm button names the action, and danger is set.</li>
          <li>Use HelpTip question marks for necessary hints instead of stacking fine-print descriptions.</li>
          <li>Bind behavior to stable <code className="docs-code-inline">data-*</code> attributes or IDs, never style class names.</li>
        </ul>
      </Panel>

      <h2 className="docs-section-title">Adding components</h2>
      <Panel>
        <ul className="docs-list">
          <li>Components join through the source-driven track or the forward-looking track in the todo list; single-page business visuals stay in the page.</li>
          <li>Every new component adds a doc page under <code className="docs-code-inline">apps/docs/src/pages/components/</code> and registers in <code className="docs-code-inline">registry.ts</code>, with demos and a props table both required.</li>
          <li>Reuse the components and their state logic in interactive examples. Check actions, keyboard focus, error feedback and phone layouts with sample data. Keep code examples in sync with previews.</li>
        </ul>
      </Panel>
    </div>
  );
}
