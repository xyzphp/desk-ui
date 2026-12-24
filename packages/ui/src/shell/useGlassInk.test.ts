import { expect, it } from 'vitest';
import { backgroundURL } from './useGlassInk';

it('reads the picture of a built-in wallpaper', () => {
  expect(backgroundURL('url("/assets/preset-dusk-day.svg"), linear-gradient(red, blue)', 256, 144)).toBe(
    '/assets/preset-dusk-day.svg',
  );
});

it('draws a gradient background as a picture', () => {
  const source = backgroundURL('linear-gradient(155deg, rgb(60, 122, 201) 0%, rgb(217, 159, 152) 100%)', 256, 144)!;
  const svg = new DOMParser().parseFromString(
    decodeURIComponent(source.split(',').slice(1).join(',')),
    'image/svg+xml',
  );
  expect(svg.documentElement.getAttribute('height')).toBe('144');
  expect(svg.querySelector('div')!.getAttribute('style')).toContain('linear-gradient(155deg, rgb(60, 122, 201) 0%');
});

it('leaves plain colours to the caller', () => {
  expect(backgroundURL('none', 256, 144)).toBeUndefined();
});
