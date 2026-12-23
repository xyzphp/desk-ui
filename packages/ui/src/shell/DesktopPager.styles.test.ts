import { describe, expect, it } from 'vitest';

const fsSpec = 'node:fs';
const { existsSync, readFileSync } = (await import(/* @vite-ignore */ fsSpec)) as {
  existsSync: (path: string) => boolean;
  readFileSync: (path: string, encoding: 'utf8') => string;
};
const cssPath = existsSync('src/shell/DesktopPager.css')
  ? 'src/shell/DesktopPager.css'
  : 'packages/ui/src/shell/DesktopPager.css';
const styles = readFileSync(cssPath, 'utf8');

function ruleBody(selector: string) {
  return styles.split(`${selector} {`)[1]?.split('}')[0] ?? '';
}

describe('desktop pager selection', () => {
  it('rings the selected card or group without replacing the shadow of its material', () => {
    const body = ruleBody('.ds-pager-cell[data-selected] > :is(.ds-desktop-card, .ds-widget-frame, .ds-pager-folder)');
    expect(body).toContain('outline: 2px solid var(--accent);');
    expect(body).not.toContain('box-shadow');
  });
});
