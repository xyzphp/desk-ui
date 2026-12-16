import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { bindFish, FishDefinitions, ReefFish } from './ReefFish';

it('keeps a single opaque silhouette through a full turn', () => {
  const { container } = render(
    <svg>
      <FishDefinitions prefix="reef" species={['blue_tang']} />
      <ReefFish prefix="reef" type="blue_tang" />
    </svg>,
  );
  const fish = container.querySelector<SVGGElement>('[data-fish]')!;
  const pose = bindFish(fish);
  for (const heading of [1, 0.37, 0.15, 0, -0.1, -0.42, -1]) {
    pose(50, 30, 0.5, 0, heading, 0.2, 1, 0);
    const visible = [...fish.children].filter((layer) => layer.getAttribute('display') !== 'none');
    expect(visible).toHaveLength(1);
    expect(Number(fish.getAttribute('opacity') ?? 1)).toBe(1);
    expect(Number(visible[0]!.getAttribute('opacity') ?? 1)).toBe(1);
    if (!heading) expect(visible[0]).toHaveAttribute('data-front');
    if (Math.abs(heading) === 1) expect(visible[0]).toHaveAttribute('data-side');
  }
});
