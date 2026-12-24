import { lazy, Suspense } from 'react';

/*
 * 渐变预设的动态层，只由 Desktop 渲染，不单独导出；画作场景壁纸见 wallpapers/。
 * 所有运动都是 transform / opacity / stroke-dashoffset 的 CSS 动画，颜色来自 tokens.css 的壁纸光斑令牌。
 */

const DuskSilkScene = lazy(() =>
  import('./wallpapers/DuskSilkScene').then(({ DuskSilkScene: Scene }) => ({ default: Scene })),
);
const PrismCubeScene = lazy(() =>
  import('./wallpapers/PrismCubeScene').then(({ PrismCubeScene: Scene }) => ({ default: Scene })),
);
const AlpineAuroraScene = lazy(() =>
  import('./wallpapers/AlpineAuroraScene').then(({ AlpineAuroraScene: Scene }) => ({ default: Scene })),
);
const CapeLighthouseScene = lazy(() =>
  import('./wallpapers/CapeLighthouseScene').then(({ CapeLighthouseScene: Scene }) => ({ default: Scene })),
);

/** 渐变预设的流动层：纯矢量预设启用按需动态 SVG，其余预设使用柔光光斑与轻薄色带。 */
export function WallpaperFlow({ name }: { name?: string }) {
  if (name === 'sequoia') {
    return (
      <Suspense fallback={null}>
        <DuskSilkScene animated />
      </Suspense>
    );
  }
  if (name === 'sonoma') {
    return (
      <Suspense fallback={null}>
        <PrismCubeScene animated />
      </Suspense>
    );
  }
  if (name === 'aurora') {
    return (
      <Suspense fallback={null}>
        <AlpineAuroraScene animated />
      </Suspense>
    );
  }
  if (name === 'dusk') {
    return (
      <Suspense fallback={null}>
        <CapeLighthouseScene animated />
      </Suspense>
    );
  }
  return (
    <div className="ds-wallpaper-flow" aria-hidden="true">
      <span className="ds-wf-blob" />
      <span className="ds-wf-blob" />
      <span className="ds-wf-blob" />
      <span className="ds-wf-ribbon" />
      <span className="ds-wf-ribbon" />
    </div>
  );
}
