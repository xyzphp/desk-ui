import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { createRef, useRef, type CSSProperties } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function loadWith(
  supports: boolean | ((property: string, value: string) => boolean),
  userAgent: string,
  brands?: string[],
) {
  vi.stubGlobal('CSS', { supports: typeof supports === 'function' ? supports : () => supports });
  vi.stubGlobal('navigator', {
    userAgent,
    ...(brands ? { userAgentData: { brands: brands.map((brand) => ({ brand })) } } : {}),
  });
  return import('./useGlassRefraction');
}

function mockLenses() {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const drawn: ImageData[] = [];
  const context = {
    createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    putImageData: (image: ImageData) => drawn.push(image),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,');
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
  return drawn;
}

describe('glass refraction support', () => {
  it('only treats Chromium engines as able to render SVG backdrop filters', async () => {
    expect((await loadWith(true, 'Mozilla/5.0', ['Chromium', 'Google Chrome'])).supportsGlassRefraction()).toBe(true);
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0', ['Microsoft Edge'])).supportsGlassRefraction()).toBe(true);
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 Chrome/140.0 Safari/537.36')).supportsGlassRefraction()).toBe(true);
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 Chrome/140.0 Safari/537.36', [])).supportsGlassRefraction()).toBe(true);
    vi.resetModules();
    expect(
      (await loadWith(true, 'Mozilla/5.0 Chrome/140.0 Safari/537.36', ['Not-A.Brand'])).supportsGlassRefraction(),
    ).toBe(true);
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 HeadlessChrome/140.0 Safari/537.36')).supportsGlassRefraction()).toBe(
      true,
    );
    vi.resetModules();
    expect(
      (
        await loadWith(
          (property) => property === '-webkit-backdrop-filter',
          'Mozilla/5.0 Chrome/140.0 Safari/537.36',
        )
      ).supportsGlassRefraction(),
    ).toBe(true);
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 Version/18.0 Safari/605.1.15')).supportsGlassRefraction()).toBe(false);
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 (iPhone) CriOS/140.0 Safari/604.1')).supportsGlassRefraction()).toBe(
      false,
    );
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 (iPhone) EdgiOS/140.0 Safari/604.1')).supportsGlassRefraction()).toBe(
      false,
    );
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 Firefox/140.0', ['Firefox'])).supportsGlassRefraction()).toBe(false);
    vi.resetModules();
    expect((await loadWith(true, 'Mozilla/5.0 Chrome/70.0 Safari/537.36 Edge/18.18362')).supportsGlassRefraction()).toBe(
      false,
    );
    vi.resetModules();
    expect((await loadWith(false, 'Mozilla/5.0 Chrome/140.0')).supportsGlassRefraction()).toBe(false);
  });

  it('leaves the CSS glass untouched where refraction cannot render', async () => {
    const { useGlassRefraction, withRefraction } = await import('./useGlassRefraction');
    const target = createRef<HTMLDivElement>();
    render(<div ref={target} />);
    const { result } = renderHook(() => useGlassRefraction(target, { enabled: true, pointer: true }));
    expect(result.current).toMatchObject({ supported: false, active: false, style: undefined });
    const style = { opacity: 0.5 };
    expect(withRefraction(style, result.current)).toBe(style);
  });

  it('separates blur from the other filters, including nested calc()', async () => {
    const { withoutBlur } = await import('./glassSupport');
    expect(withoutBlur('blur(calc(4px + var(--x, 0px))) saturate(135%)')).toBe('saturate(135%)');
    expect(withoutBlur('saturate(112%) blur(6px) brightness(.9)')).toBe('saturate(112%)  brightness(.9)');
    expect(withoutBlur('blur(4px)')).toBe('');
  });

  it('bends every side of a floating panel even while it is off-screen', async () => {
    vi.resetModules();
    await loadWith(true, 'Mozilla/5.0 Chrome/140.0', ['Chromium']);
    const drawn = mockLenses();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(window.innerWidth + 50, 100, 200, 200));
    const { useGlassRefraction } = await import('./useGlassRefraction');
    const Panel = ({ attached }: { attached: boolean }) => {
      const root = useRef<HTMLDivElement>(null);
      useGlassRefraction(root, { enabled: true, highlight: 0, attached });
      return <div ref={root} style={{ '--ds-refraction-surface': 'blur(4px)' } as CSSProperties} />;
    };
    const rightEdge = (image: ImageData) => image.data[((image.height / 2) * image.width + image.width - 1) * 4];
    render(<Panel attached />);
    expect(rightEdge(drawn.at(-1)!)).toBe(128);
    render(<Panel attached={false} />);
    expect(rightEdge(drawn.at(-1)!)).toBeLessThan(40);
  });

  it('refracts the softened wallpaper under a tap, reuses the wave map and restores the resting lens', async () => {
    const { useGlassRefraction } = await loadWith(true, 'Chrome/140.0');
    const { useGlassGlint } = await import('./useGlassGlint');
    const drawn = mockLenses();
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    let frame: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frame = callback;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => { frame = undefined; });
    const tick = (time: number) => {
      const callback = frame;
      frame = undefined;
      act(() => callback!(time));
    };
    function Panel({ water = true }: { water?: boolean }) {
      const root = useRef<HTMLDivElement>(null);
      const panel = useRef<HTMLDivElement>(null);
      useGlassGlint(root, true, water);
      const { style } = useGlassRefraction(panel, { enabled: true, attached: false, highlight: 0, dispersion: 0 });
      return (
        <div ref={root} className="ds-desktop">
          <div
            ref={panel}
            className="ds-desktop-card"
            data-liquid-panel
            style={{ ...style, '--ds-refraction-surface': 'blur(4px)' } as CSSProperties}
          >
            <input defaultValue="Draft" />
          </div>
        </div>
      );
    }
    const view = render(<Panel />);
    const input = view.getByRole('textbox');
    vi.spyOn(input.parentElement!, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 10, 100, 100));
    const filter = document.querySelector('filter')!;
    const blur = filter.querySelector('[result="blurred"]')!;
    const centre = filter.querySelector('feMergeNode[in="blurred"]')!;
    expect(centre).toBeInTheDocument();
    expect(blur.getAttribute('in')).toBe('SourceGraphic');
    const tap = (pointerType = 'touch') =>
      fireEvent.pointerDown(input, { pointerType, button: 0, isPrimary: true, clientX: 45, clientY: 60 });
    tap();
    const now = window.performance.now();
    tick(now + 16);
    const image = filter.querySelector('[result="wave"]')!;
    const width = Number(image.getAttribute('width'));
    expect(Number(image.getAttribute('x')) + width / 2).toBeCloseTo(50, 0);
    expect(blur.getAttribute('in')).toBe('SourceGraphic');
    expect(filter.querySelector('[result="flow"]')).toHaveAttribute('in', 'blurred');
    expect(centre).toHaveAttribute('in', 'water');
    expect(filter.querySelector('[result="bent"]')?.getAttribute('in')).toBe('SourceGraphic');
    expect(Number(filter.querySelector('[result="flow"]')?.getAttribute('scale'))).toBeGreaterThan(0);
    fireEvent.pointerLeave(input.parentElement!, { pointerType: 'touch' });
    tick(now + 400);
    expect(Number(image.getAttribute('width'))).toBeGreaterThan(width);
    expect(centre).toHaveAttribute('in', 'water');
    tick(now + 1600);
    expect(frame).toBeUndefined();
    expect(centre).toHaveAttribute('in', 'blurred');
    expect(filter.querySelector('[result="wave"]')).toBeNull();
    const count = drawn.length;
    tap('mouse');
    tick(window.performance.now() + 16);
    expect(centre).toHaveAttribute('in', 'water');
    fireEvent.pointerLeave(input.parentElement!, { pointerType: 'mouse' });
    tick(window.performance.now() + 330);
    expect(centre).toHaveAttribute('in', 'blurred');
    expect(frame).toBeUndefined();
    tap();
    tick(window.performance.now() + 16);
    expect(centre).toHaveAttribute('in', 'water');
    expect(drawn).toHaveLength(count);
    view.rerender(<Panel water={false} />);
    expect(centre).toHaveAttribute('in', 'blurred');
    expect(filter.querySelector('[result="wave"]')).toBeNull();
    tap();
    expect(frame).toBeUndefined();
    expect(view.getByRole('textbox')).toBe(input);
    view.unmount();
    expect(filter.isConnected).toBe(false);
    expect(frame).toBeUndefined();
  });
});
