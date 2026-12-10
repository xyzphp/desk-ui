import { describe, expect, it } from 'vitest';

const fsSpec = 'node:fs';
const { existsSync, readFileSync } = (await import(/* @vite-ignore */ fsSpec)) as {
  existsSync: (path: string) => boolean;
  readFileSync: (path: string, encoding: 'utf8') => string;
};
const cssPath = existsSync('src/primitives/Button.css')
  ? 'src/primitives/Button.css'
  : 'packages/ui/src/primitives/Button.css';
const styles = readFileSync(cssPath, 'utf8');

function ruleBody(selector: string) {
  return styles.split(`${selector} {`)[1]?.split('}')[0] ?? '';
}

describe('button hover surfaces', () => {
  it('retains the theme surface beneath default and danger hover colors', () => {
    expect(ruleBody('.ds-button:where(:hover):where(:not(:disabled))')).toContain(
      'background: linear-gradient(var(--hover), var(--hover)), var(--bg-panel);',
    );
    expect(ruleBody('.ds-button--danger:hover:not(:disabled)')).toContain(
      'background: color-mix(in srgb, var(--ds-danger) 8%, var(--bg-panel));',
    );
  });

  it('keeps quiet hover translucent and preserves pressed and focus styling', () => {
    expect(ruleBody('.ds-button--quiet:where(:hover):where(:not(:disabled))')).toContain('background: var(--hover);');
    expect(ruleBody('.ds-button[aria-pressed="true"]')).toContain('background: var(--ds-selection-bg);');
    expect(ruleBody('.ds-button:focus-visible')).toContain('outline: 2px solid var(--ds-focus-ring);');
  });
});
