import { describe, expect, it } from 'vitest';

const fsSpec = 'node:fs';
const { existsSync, readFileSync } = (await import(/* @vite-ignore */ fsSpec)) as {
  existsSync: (path: string) => boolean;
  readFileSync: (path: string, encoding: 'utf8') => string;
};
const cssPath = existsSync('src/styles/base.css') ? 'src/styles/base.css' : 'packages/ui/src/styles/base.css';
const styles = readFileSync(cssPath, 'utf8');

describe('shared scrollbar appearance', () => {
  it('uses the same size and radius tokens for native and third-party scrollbars', () => {
    expect(styles).toContain('width: var(--ds-scrollbar-size)');
    expect(styles).toContain('border: var(--ds-scrollbar-inset) solid transparent');
    expect(styles).toContain('.ds-scrollbar-thumb::after');
    expect(styles).toContain('inset: var(--ds-scrollbar-inset)');
    expect(styles.match(/border-radius: var\(--ds-scrollbar-radius\)/g)).toHaveLength(2);
  });

  it('keeps the adapter transparent to pointer interaction and supports high contrast', () => {
    expect(styles).toContain('pointer-events: none');
    expect(styles).toContain('.ds-scrollbar-thumb:is(:hover, .active)::after');
    expect(styles).toMatch(
      /\.ds-scrollbar-thumb:is\(:hover,\s*\.active\)::after\s*\{\s*background:\s*CanvasText;\s*\}/,
    );
  });
});
