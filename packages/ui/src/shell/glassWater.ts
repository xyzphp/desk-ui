/**
 * The current carries three crossing swells to the right and slightly down.
 * Their crests bend and overtake each other as they travel.
 */
export function waterHeight(x: number, y: number, seconds: number) {
  const u = x + 6 * Math.sin(0.035 * x - 0.102 * y + 0.39 * seconds);
  const v =
    y + 6.2 * Math.sin(0.064 * x + 0.042 * y - 0.61 * seconds) + 3.8 * Math.sin(0.09 * x - 0.053 * y + 0.72 * seconds);
  return (
    4.9 * Math.sin(0.083 * u + 0.192 * v - 0.25 * seconds) +
    2.15 * Math.sin(0.265 * v - 0.078 * u + 0.65 * seconds) +
    1.4 * Math.sin(0.185 * u - 0.168 * v - 0.81 * seconds)
  );
}

/** A one-pixel apron lets every sample use the same centred differences, including the edges. */
export function waterField(width: number, height: number) {
  const stride = width + 2;
  const heights = new Float32Array(stride * (height + 2));
  return (seconds: number, pixels: Uint8ClampedArray) => {
    for (let row = 0; row < height + 2; row += 1) {
      const y = row - 3.5 * seconds;
      for (let column = 0; column < stride; column += 1) {
        heights[row * stride + column] = waterHeight(column - 13 * seconds, y, seconds);
      }
    }

    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        const i = (row + 1) * stride + column + 1;
        const left = heights[i - 1]!;
        const right = heights[i + 1]!;
        const top = heights[i - stride]!;
        const bottom = heights[i + stride]!;
        const twiceHeight = 2 * heights[i]!;
        // Refracted rays converge at folds of the surface. Estimate the area of a
        // refracted pixel from the curvature; a small area concentrates the light.
        const depth = 3.5;
        const xx = depth * (left + right - twiceHeight);
        const yy = depth * (top + bottom - twiceHeight);
        const xy =
          (depth / 4) *
          (heights[i + stride + 1]! - heights[i + stride - 1]! - heights[i - stride + 1]! + heights[i - stride - 1]!);
        const area = (1 + xx) * (1 + yy) - xy * xy;
        const focus = 1 / (1 + 5 * area * area);
        const light = focus - 0.32 + 0.11 * (right - left + bottom - top);
        const offset = (row * width + column) * 4;
        const shade = light > 0 ? 255 : 0;
        pixels[offset] = shade;
        pixels[offset + 1] = shade;
        pixels[offset + 2] = shade;
        pixels[offset + 3] = Math.min(72, 64 * Math.abs(light));
      }
    }
  };
}
