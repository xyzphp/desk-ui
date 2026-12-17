import { Lead, Panel, Table, Tag, Title, type TableColumn } from '@xyzos/desk-ui';

interface Swatch {
  token: string;
  label: string;
  note: string;
}

const colors: Swatch[] = [
  {
    token: '--ds-wallpaper-scrim-color',
    label: 'Wallpaper scrim base color',
    note: 'Charcoal base. Desktop.wallpaperDim accepts 0–100%; wallpaperScrim(opacity, dark) builds the tint. Hosts sync color and scrim tokens to mirrors live',
  },
  {
    token: '--ds-wallpaper-contrast-scrim / --ds-wallpaper-contrast-bg',
    label: 'Enhanced workspace contrast',
    note: 'Desktop.wallpaperContrast="enhanced" uses a 10% wallpaper scrim and 48% gray panels in light themes. Mirrored pages opt in separately',
  },
  {
    token: '--ds-wallpaper-scrim',
    label: 'Wallpaper scrim',
    note: 'Light wallpaper uses an 18% charcoal scrim by default and 10% in enhanced mode. The scrim sits below UI content and is transparent in dark themes',
  },
  {
    token: '--ds-segment-selected-bg / --ds-segment-selected-text',
    label: 'Segmented selection surface and text',
    note: 'Dark themes use a 24% accent tint and theme text. Light themes use the panel surface and accent text',
  },
  {
    token: '--ds-segment-selected-border / --ds-segment-selected-ring',
    label: 'Segmented selection outline',
    note: 'Border and inset outline keep compact settings legible. Forced colors use system highlights',
  },
  {
    token: '--ds-frosted-overlay-bg / --ds-frosted-overlay-filter',
    label: 'Frosted overlay surface',
    note: 'Frosted wallpaper surfaces share 20px blur and a 10% white tint. Enhanced mode uses a 48% charcoal tint in light themes',
  },
  {
    token: '--ds-frosted-overlay-text / --ds-frosted-overlay-text-2',
    label: 'Frosted overlay text',
    note: 'Primary text is white and secondary text defaults to 88% white. Enhanced mode raises light-theme secondary text to 96% white',
  },
  {
    token: '--ds-frosted-overlay-field-bg / --ds-frosted-overlay-rim',
    label: 'Frosted overlay fields and rim',
    note: 'Fields use an 82% theme tint and the rim fades downwards. Readability preferences restore opaque surfaces and theme text',
  },
  {
    token: '--ds-theme-text / --ds-theme-text-2',
    label: 'Theme surface text',
    note: 'Foregrounds for filled controls, panels, and paper. Skin text palettes also update these tokens',
  },
  {
    token: '--ds-clear-glass-bg',
    label: 'Clear glass base',
    note: 'Dark-theme cards, sign-in surfaces, and bars use a 12% dark tint. Light themes resolve to frosted',
  },
  {
    token: '--ds-clear-glass-text-shadow',
    label: 'Clear glass text shadow',
    note: 'White glyphs on dark glass use a soft dark shadow. Contrast preferences disable the shadow',
  },
  {
    token: '--ds-clear-glass-bg-strong',
    label: 'Clear glass panel',
    note: 'Text panels use an 80% theme tint with theme foregrounds',
  },
  {
    token: '--ds-clear-glass-card',
    label: 'Clear glass inner card',
    note: 'Denser content uses an 18% theme tint. Nested desktop layouts use card chip tokens',
  },
  {
    token: '--ds-clear-glass-field-bg',
    label: 'Clear glass field backing',
    note: 'Sign-in input fields on dark clear glass use a local 72% dark tint',
  },
  {
    token: '--ds-clear-glass-bg-soft',
    label: 'Clear glass soft base',
    note: 'Tint for nested groups and lightweight controls',
  },
  {
    token: '--ds-clear-glass-text',
    label: 'Clear glass text',
    note: 'White text on wallpaper-facing surfaces, with pale text-2 for secondary content',
  },
  {
    token: '--ds-clear-glass-border',
    label: 'Clear glass border',
    note: 'A subtle 12% white border, increased to 22% on hover',
  },
  {
    token: '--ds-clear-glass-rim',
    label: 'Clear glass rim',
    note: 'Directional reflection, with light and sheen for local and static highlights',
  },
  {
    token: '--ds-clear-glass-veil-bg',
    label: 'Clear glass lock veil',
    note: 'A single light gradient, opaque with reduced transparency',
  },
  {
    token: '--ds-on-accent',
    label: 'On-accent text',
    note: 'Unified foreground for primary buttons, steps, and today',
  },
  {
    token: '--ds-desktop-foreground',
    label: 'Desktop icon text',
    note: 'Fixed foreground on the wallpaper, independent of artwork brightness',
  },
  {
    token: '--ds-icon-image-bg',
    label: 'Image icon backdrop',
    note: 'Transparent image icon backdrop; supports a custom color, unused in transparent mode',
  },
  {
    token: '--ds-shade',
    label: 'Darkening blend',
    note: 'Fixed blend color for primary button hover; mix it with color-mix for translucent black',
  },
  {
    token: '--ds-highlight',
    label: 'Highlight blend',
    note: 'Pairs with --ds-shade for highlight rims and translucent white on dark backings',
  },
  {
    token: '--ds-glass-ink',
    label: 'Glass dark backing',
    note: 'Inputs, account cards, and veil gradients on lock screens and glass panels',
  },
  { token: '--ds-glass-ink-soft', label: 'Glass dark backing (soft)', note: 'Gradient end paired with --ds-glass-ink' },
  { token: '--ds-window-close', label: 'macOS close', note: 'Platform fixed red' },
  { token: '--ds-window-minimize', label: 'macOS minimize', note: 'Platform fixed yellow' },
  { token: '--ds-window-maximize', label: 'macOS maximize', note: 'Platform fixed green' },
  { token: '--ds-window-close-hover', label: 'Windows close hover', note: 'Platform fixed danger background' },
  { token: '--ds-theme-swatch-light', label: 'Light theme preview', note: 'Static preview for the theme picker' },
  { token: '--ds-theme-swatch-dark', label: 'Dark theme preview', note: 'Static preview for the theme picker' },
  { token: '--ds-theme-swatch-auto', label: 'Auto theme preview', note: 'Static preview split between light and dark' },
  {
    token: '--ds-wallpaper-sequoia',
    label: 'Sequoia fallback',
    note: 'Matched fallback gradient behind the default layered abstract Sequoia wallpaper',
  },
  {
    token: '--ds-wallpaper-sonoma',
    label: 'Sonoma fallback',
    note: 'Matched fallback gradient behind the layered abstract Sonoma wallpaper',
  },
  {
    token: '--ds-wallpaper-aurora',
    label: 'Aurora fallback',
    note: 'Matched fallback gradient behind the layered abstract Aurora wallpaper',
  },
  {
    token: '--ds-wallpaper-dusk',
    label: 'Dusk fallback',
    note: 'Matched fallback gradient behind the layered abstract Dusk wallpaper',
  },
  { token: '--accent', label: 'Accent', note: 'Primary actions, selection, focus' },
  {
    token: '--ds-accent-blue',
    label: 'Preset blue',
    note: 'Accent preset from the original site; also the default of --accent',
  },
  { token: '--ds-accent-purple', label: 'Preset purple', note: 'Desktop Control Center accent' },
  { token: '--ds-accent-pink', label: 'Preset pink', note: 'Desktop Control Center accent' },
  { token: '--ds-accent-orange', label: 'Preset orange', note: 'Desktop Control Center accent' },
  { token: '--ds-accent-green', label: 'Preset green', note: 'Desktop Control Center accent' },
  { token: '--ds-accent-cyan', label: 'Preset cyan', note: 'Desktop Control Center accent' },
  { token: '--ds-accent-gray', label: 'Preset gray', note: 'Desktop Control Center accent' },
  { token: '--bg-panel', label: 'Panel background', note: 'Inputs, panels, table rows' },
  { token: '--bg-win', label: 'Window background', note: 'Page background, table headers, sidebar' },
  { token: '--hover', label: 'Hover background', note: 'List items and buttons on hover' },
  { token: '--border', label: 'Border', note: 'Dividers and control borders' },
  { token: '--text', label: 'Body text', note: 'Headings and body copy' },
  { token: '--text-2', label: 'Secondary text', note: 'Descriptions, placeholders, table headers' },
  { token: '--ds-success', label: 'Success', note: 'Tag / Notice success' },
  { token: '--ds-chart-blue', label: 'Chart blue', note: 'Fixed blue chart color' },
  { token: '--ds-chart-green', label: 'Chart green', note: 'Fixed green chart color' },
  {
    token: '--ds-workflow-complete',
    label: 'Workflow complete',
    note: 'Keeps todo.css completion marks and sub-task progress color',
  },
  { token: '--ds-warning', label: 'Warning', note: 'Tag / Notice warning' },
  { token: '--ds-danger', label: 'Danger', note: 'Tag / Notice danger, delete' },
  { token: '--ds-file-icon', label: 'File icon gray', note: 'File color in file collections and file management' },
  { token: '--ds-file-folder', label: 'Folder blue', note: 'Folder color in file collections and file management' },
  { token: '--ds-danger-soft', label: 'Danger (soft)', note: 'Delete / failure hint text in file management' },
  { token: '--ds-danger-bright', label: 'Danger (bright)', note: 'Danger border and text on the account page' },
  { token: '--ds-danger-text', label: 'Danger text', note: 'Deep red failure hint text on the account page' },
  { token: '--ds-success-text', label: 'Success text', note: 'Deep green success hint text on the account page' },
  { token: '--ds-tone-blue', label: 'Status blue', note: 'Type tag background / border in file management' },
  { token: '--ds-tone-blue-text', label: 'Status blue text', note: 'Type tag text in file management (light theme)' },
  {
    token: '--ds-tone-blue-light',
    label: 'Status blue text (soft)',
    note: 'Type tag text in file management (dark theme)',
  },
  { token: '--ds-tone-green', label: 'Status green', note: 'Type tag background / border in file management' },
  { token: '--ds-tone-green-text', label: 'Status green text', note: 'Type tag text in file management (light theme)' },
  {
    token: '--ds-tone-green-light',
    label: 'Status green text (soft)',
    note: 'Type tag text in file management (dark theme)',
  },
  { token: '--ds-tone-red', label: 'Status red', note: 'Failure tags in file management' },
  { token: '--ds-tone-amber', label: 'Reminder amber', note: 'Due reminder background for todo items' },
  { token: '--ds-tone-amber-text', label: 'Reminder amber text', note: 'Due reminder text for todo items' },
  {
    token: '--ds-tone-amber-text-soft',
    label: 'Reminder amber text (muted)',
    note: 'Secondary due reminder text for todo items',
  },
  {
    token: '--ds-tone-gray',
    label: 'Neutral gray dot',
    note: 'Fallback gray when a todo task lacks a secondary text token',
  },
  { token: '--ds-checker-dark', label: 'Checker dark', note: 'Checkerboard for transparent image previews' },
  { token: '--ds-checker-darker', label: 'Preview backdrop', note: 'Dark backdrop of the image preview' },
  { token: '--ds-switch-thumb', label: 'Switch thumb', note: 'White thumb from the native settings switch' },
  { token: '--ds-preview-bg', label: 'Image preview base', note: 'Dark translucent background from the file preview' },
  {
    token: '--ds-preview-text',
    label: 'Image preview text',
    note: 'Toolbar, buttons, and status use white foreground',
  },
  {
    token: '--ds-crop-grid',
    label: 'Crop guides',
    note: 'Keeps the 20% white guides from the native cover cropper; backdrop stays on preview tokens',
  },
  { token: '--ds-dialog-overlay', label: 'Dialog scrim', note: 'Keeps the original 18% black scrim' },
  { token: '--ds-dialog-danger', label: 'Dialog danger action', note: 'Keeps the original red confirm button' },
  {
    token: '--ds-dialog-on-action',
    label: 'Dialog button text',
    note: 'White foreground for primary and danger actions',
  },
  {
    token: '--ds-selection-bg',
    label: 'Soft selection background',
    note: 'Shared by pickers, model options, AI actions, and reference cards',
  },
  {
    token: '--ds-selection-border',
    label: 'Selection border',
    note: 'Accent mixed with neutral border; hover keeps selection semantics',
  },
  { token: '--ds-input-border-hover', label: 'Input hover border', note: 'Neutral; keeps the thin border' },
  { token: '--ds-input-border-focus', label: 'Input focus border', note: 'Neutral; avoids thick blue rings' },
  { token: '--ds-note-yellow', label: 'Yellow note', note: 'Original note paper color, maintained per theme' },
  { token: '--ds-note-blue', label: 'Blue note', note: 'Shared by paper and color options' },
  { token: '--ds-note-green', label: 'Green note', note: 'Shared by paper and color options' },
  { token: '--ds-note-pink', label: 'Pink note', note: 'Shared by paper and color options' },
  { token: '--ds-note-white', label: 'White note', note: 'Neutral paper color under the theme' },
  {
    token: '--ds-liquid-glass-bg',
    label: 'Liquid glass base',
    note: 'Clear translucent tint for cards, trees, groups, columns, and shell bars (MenuBar, Dock, Taskbar, Mode bar)',
  },
  {
    token: '--ds-liquid-glass-bg-strong',
    label: 'Liquid glass regular base',
    note: 'Text-bearing tint for Start menu, popovers, context menus, toasts, lock countdown, Dock sorting, favorites, and filter bars',
  },
  {
    token: '--ds-liquid-glass-card',
    label: 'Liquid glass inner card',
    note: 'Crisp elevated glass fill for bookmark cards, task cards, sign-in inputs, and active method tabs',
  },
  {
    token: '--ds-liquid-glass-bg-soft',
    label: 'Liquid glass soft base',
    note: 'Airy translucent tint for nested groups, Start menu footer, and add-triggers',
  },
  {
    token: '--ds-liquid-glass-track-bg',
    label: 'Liquid glass track base',
    note: 'Recessed contrast well for segmented controls inside glass popovers',
  },
  {
    token: '--ds-liquid-glass-chip-bg',
    label: 'Liquid glass chip base',
    note: 'Chip and pill surface for header controls, Start search pill, popover controls, inline notifications, and hover states',
  },
  {
    token: '--ds-liquid-glass-chip-border',
    label: 'Liquid glass chip border',
    note: 'Subtle translucent stroke for secondary header controls, chips, and dial rings inside glass cards',
  },
  {
    token: '--ds-liquid-glass-active-bg',
    label: 'Liquid glass active pill base',
    note: 'High-contrast luminous glass pill for selected segmented options and active theme cards',
  },
  {
    token: '--ds-liquid-glass-text',
    label: 'Liquid glass primary text',
    note: 'White on dark-theme cards, sign-in surfaces, and shell bars. Dense panels use the theme foreground',
  },
  {
    token: '--ds-liquid-glass-text-2',
    label: 'Liquid glass secondary text',
    note: 'Pale gray on wallpaper-facing surfaces; filled controls and paper use their theme foreground',
  },
  {
    token: '--ds-liquid-glass-text-shadow',
    label: 'Liquid glass text shadow',
    note: 'Soft dark glyph shadow for white text, disabled by accessibility contrast preferences',
  },
  {
    token: '--ds-liquid-glass-active-text',
    label: 'Liquid glass active text',
    note: 'Theme foreground on selected pills, using system highlight text in forced colors',
  },
  {
    token: '--ds-liquid-glass-border',
    label: 'Liquid glass specular border',
    note: 'Delicate translucent rim stroke for glass surfaces',
  },
  {
    token: '--ds-liquid-glass-border-hover',
    label: 'Liquid glass hover border',
    note: 'Softly brightened specular rim stroke on hover',
  },
  {
    token: '--ds-liquid-glass-rim',
    label: 'Liquid glass rim',
    note: '145deg directional reflections on a 1px masked edge suggest glass thickness',
  },
  {
    token: '--ds-liquid-glass-light',
    label: 'Liquid glass local highlight',
    note: 'Theme-aware color for pointer-local card edge lighting',
  },
  {
    token: '--ds-liquid-glass-sheen',
    label: 'Liquid glass surface reflection',
    note: 'Static top reflection on shell bars, Dock, and text panels, inherited through --ds-shell-glass-sheen',
  },
  {
    token: '--ds-liquid-glass-veil-bg',
    label: 'Liquid glass lock veil',
    note: 'Single dimming gradient behind a light foreground, opaque when reduced transparency is requested',
  },
  {
    token: '--ds-liquid-glass-lock-bg',
    label: 'Liquid glass lock card',
    note: 'Account area fill for the default card layout. The fullscreen layout uses one screen-wide veil',
  },
];

interface Metric {
  token: string;
  value: string;
  use: string;
}

const metrics: Metric[] = [
  { token: '--ds-space-none', value: '0px', use: 'No spacing' },
  { token: '--ds-space-xs', value: '4px', use: 'Compact spacing' },
  { token: '--ds-space-sm', value: '8px', use: 'Action group spacing' },
  { token: '--ds-space-md', value: '12px', use: 'Default layout spacing' },
  { token: '--ds-space-lg', value: '16px', use: 'Field and content groups' },
  { token: '--ds-space-xl', value: '24px', use: 'Large group spacing' },
  { token: '--ds-space-xxl', value: '32px', use: 'Loose layout spacing' },
  { token: '--ds-resize-hit-size', value: '8px', use: 'Hit size of split resize handles' },
  { token: '--ds-statistic-value-size', value: '28px', use: 'Statistic value font size' },
  { token: '--ds-drawer-sm', value: '320px', use: 'Small drawer size' },
  { token: '--ds-drawer-md', value: '420px', use: 'Default drawer size' },
  { token: '--ds-drawer-lg', value: '640px', use: 'Large drawer size' },
  { token: '--ds-control-md', value: '32px', use: 'Default button height' },
  { token: '--ds-control-sm', value: '28px', use: 'Small and icon buttons' },
  { token: '--ds-field-height', value: '34px', use: 'Minimum height for inputs and selects' },
  {
    token: '--ds-radius-scale',
    value: '1',
    use: 'Radius scale set by the skin; every pixel radius is multiplied by it',
  },
  {
    token: '--ds-shadow-strength',
    value: '1',
    use: 'Shadow strength set by the skin; drop-shadow opacity is multiplied by it',
  },
  { token: '--ds-radius-xs', value: '4px × radius scale', use: 'Tag and checkbox radius' },
  { token: '--ds-radius-sm', value: '7px × radius scale', use: 'Button and input radius' },
  { token: '--ds-radius-md', value: '9px × radius scale', use: 'Panel and list item radius' },
  { token: '--ds-radius-lg', value: 'Same as --radius (12px × radius scale)', use: 'Window and card radius' },
  { token: '--ds-radius-xl', value: '16px × radius scale', use: 'Dialog, notification, and large card radius' },
  { token: '--ds-radius-xxl', value: '20px × radius scale', use: 'Dock, sign-in card, and other large panel radius' },
  { token: '--ds-switch-width', value: '32px', use: 'Settings switch track width' },
  { token: '--ds-switch-height', value: '20px', use: 'Settings switch track height' },
  { token: '--ds-switch-thumb-size', value: '16px', use: 'Settings switch thumb size' },
  {
    token: '--ds-switch-thumb-shadow',
    value: '0 1px 2px rgba(0, 0, 0, .18)',
    use: 'Thumb shadow of the native settings switch',
  },
  { token: '--ds-range-track-height', value: '6px', use: 'Track height of quality and zoom sliders' },
  { token: '--ds-range-thumb-size', value: '18px', use: 'Outer size of slider thumbs' },
  {
    token: '--ds-picker-shadow',
    value: 'Two soft neutral shadows',
    use: 'Date / time panels and model menus; varies with the theme',
  },
  {
    token: '--ds-widget-shadow',
    value: '0 8px 26px rgba(0, 0, 0, .16) with an inner highlight',
    use: 'Base shadow for paper and theme panels. Thin frosted cards use --ds-frosted-overlay-shadow',
  },
  {
    token: '--ds-liquid-glass-filter',
    value: 'blur(10px) saturate(110%) brightness(.96)',
    use: 'Thin material for dark-theme wallpaper-facing cards, shell bars, navigation, and boards',
  },
  {
    token: '--ds-clear-glass-filter / -strong / -soft / -veil-filter',
    value: 'blur(6px) / blur(14px) / blur(3px) / blur(1px)',
    use: 'Main surfaces, text panels, light controls, and fullscreen locks. Shell and lock variables inherit these filters. Reduced transparency or increased contrast disables them',
  },
  {
    token: '--ds-liquid-glass-filter-strong',
    value: 'blur(22px) saturate(110%)',
    use: 'Text-rich menus, Control Center, calendar, notifications, and Dock sorting, inherited through --ds-shell-glass-backdrop-strong',
  },
  {
    token: '--ds-liquid-glass-filter-soft',
    value: 'blur(4px) saturate(120%)',
    use: 'Lightweight search, favorites, tooltips, and secondary controls. Nested content uses light fills to avoid stacking backdrop filters',
  },
  {
    token: '--ds-liquid-glass-veil-filter',
    value: 'blur(3px) saturate(125%)',
    use: 'One lock-screen veil. Desktop maps --ds-lock-fullscreen-bg / --ds-lock-fullscreen-backdrop to its fullscreen surface',
  },
  {
    token: '--ds-liquid-glass-shadow',
    value: 'Tight elevation + directional inner reflections',
    use: 'Primary surfaces and shell panels use different reflection strengths along their top, bottom, and side edges',
  },
  {
    token: '--ds-liquid-glass-shadow-sm',
    value: 'Soft elevation + top and bottom reflections',
    use: 'Subtle glass elevation and top sheen for search bars, favorites, Start menu search pill, Dock tooltips, bookmark cards, and task cards',
  },
  {
    token: '--ds-drag-shadow',
    value: '0 16px 32px rgba(0, 0, 0, .25)',
    use: 'Keeps todo.css drag card and workflow column preview shadows',
  },
  {
    token: '--ds-app-icon-brightness',
    value: '1',
    use: 'Graphics render at 100% color in desktop mode, matching the original site; tags, focus, and selection stay independent',
  },
  {
    token: 'Font sizes',
    value: '12 / 13 / 14 / 28px',
    use: 'Tags, buttons, and tables 12; inputs and body 13; headings 14; page titles 28. Visible text stays at 12px or larger',
  },
];

const metricColumns: TableColumn<Metric>[] = [
  { key: 'token', header: 'Token', width: '26%', render: (m) => <code className="docs-code-inline">{m.token}</code> },
  { key: 'value', header: 'Value', width: '24%' },
  { key: 'use', header: 'Purpose' },
];

export function TokensEn() {
  return (
    <div className="docs-content">
      <header className="docs-stack">
        <Title>Design tokens</Title>
        <Lead>
          Tokens define colors, radii, spacing, type sizes, and shadows in one place, and every component shares the
          same theme. Click the theme button in the menu bar or switch light / dark in the Control Center and the
          swatches follow.
        </Lead>
      </header>

      <h2 className="docs-section-title">Colors</h2>
      <div className="docs-grid">
        {colors.map((c) => (
          <div key={c.token} className="docs-swatch">
            <div className="docs-swatch-color" style={{ background: `var(${c.token})` }} />
            <strong>{c.label}</strong>
            <span>
              <code className="docs-code-inline">{c.token}</code>
            </span>
            <span>{c.note}</span>
          </div>
        ))}
      </div>

      <h2 className="docs-section-title">Sizing, radius, and font sizes</h2>
      <Panel flush>
        <Table wrap caption="Sizing tokens" columns={metricColumns} rows={metrics} rowKey={(m) => m.token} />
      </Panel>

      <h2 className="docs-section-title">Focus and theming</h2>
      <Panel>
        <ul className="docs-list">
          <li>
            Buttons and navigation keep their own keyboard focus cues; checkboxes and switches outline only the control,
            not the whole row.
          </li>
          <li>
            Text inputs, search, message input, and selects keep a single neutral thin border without native black
            outlines, inset strokes, or focus shadows; composite controls express focus with their outer frame.
          </li>
          <li>
            Selection background, selection border, and menu shadows are recomputed at theme boundaries; nested light
            and dark never inherit the outer background.
          </li>
          <li>
            Reduced transparency, increased contrast, or missing backdrop filters use coordinated theme backgrounds and
            text for outer surfaces, inner cards, and inputs. Reduced motion keeps highlights static.
          </li>
          <li>
            On Windows, press Win+U and open Accessibility → Visual effects to adjust transparency and animation. Hosts
            can read <code className="docs-code-inline">useVisualEffectsPreferences()</code> to provide contextual help.
          </li>
          <li>
            Themes switch through the root element <code className="docs-code-inline">data-theme="light | dark"</code>;
            the default is light.
          </li>
          <li>
            All rules live in <code className="docs-code-inline">@layer ds</code>; for cascade behavior with native
            pages see
            <Tag tone="muted">Conventions</Tag>.
          </li>
        </ul>
      </Panel>
    </div>
  );
}
