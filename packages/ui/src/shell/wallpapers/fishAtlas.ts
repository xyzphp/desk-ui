import type { AquariumSpecies as Species } from './aquarium';
import { anatomy, gillColor, jawColor } from './ReefFish';

// Shared per species. Keep separate pivot points for the tail and pectoral fin.
const rowHeight = 240;
const width = 544;
export type FishPainter = ReturnType<typeof painter>;
export function prepareFishAtlas(svg: SVGSVGElement, species: readonly Species[], night: boolean,
  ready: (draw: FishPainter) => void) {
  const defs = svg.querySelector('defs');
  const prefix = defs?.firstElementChild?.id.replace(/-volume$/, '');
  if (!defs || !prefix || !species.length) return;
  const height = rowHeight * species.length;
  const rows = species.map((type, index) => {
    const id = `${prefix}-${type}`;
    return `<g transform="translate(0 ${index * rowHeight + 120})">
      <use href="#${id}-body" x="88"/><use href="#${id}-front" x="272"/>
      <use href="#${id}-tail" x="424"/><use href="#${id}-fin" x="520"/></g>`;
  });
  const definitions = new XMLSerializer().serializeToString(defs);
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${definitions}${rows.join('')}</svg>`;
  const image = svg.ownerDocument.createElement('img');
  image.onload = () => {
    const sheet = svg.ownerDocument.createElement('canvas');
    sheet.width = width;
    sheet.height = height;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;
    if (night) ctx.filter = 'brightness(.86) saturate(1.06)';
    ctx.drawImage(image, 0, 0);
    ready(painter(sheet, species));
  };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  return () => { image.onload = null; };
}

function painter(sheet: HTMLCanvasElement, species: readonly Species[]) {
  const offsets = new Map(species.map((type, i) => [type, rowHeight * i]));
  return (ctx: CanvasRenderingContext2D, type: Species, heading: number, beat: number, breath: number, open: number) => {
    const y = offsets.get(type)!;
    const aspect = Math.abs(heading);
    if (aspect < .24) {
      ctx.translate(heading * 20, 0);
      ctx.scale(1 + aspect * .55, 1);
      ctx.drawImage(sheet, 208, y, 128, 240, -64, -120, 128, 240);
      return;
    }
    ctx.scale(Math.sign(heading) * (.13 + .87 * aspect), 1);
    const sweep = Math.sin(beat * Math.PI * 2);
    const flap = Math.sin(beat * Math.PI * 2 - 1.2);
    ctx.save();
    ctx.translate(-67, 0);
    ctx.rotate(sweep * Math.PI / 20);
    ctx.scale(1 - sweep * sweep * .34, 1);
    ctx.drawImage(sheet, 336, y + 48, 112, 144, -88, -72, 112, 144);
    ctx.restore();
    ctx.drawImage(sheet, 0, y, 208, 240, -88, -120, 208, 240);
    const h = anatomy[type][0];
    const dx = -open * 3 + Math.sin(breath * 4) * 1.6;
    ctx.beginPath();
    ctx.moveTo(59 + dx, -h * .3);
    ctx.quadraticCurveTo(43 + dx, 1, 64 + dx, h * .56);
    ctx.strokeStyle = gillColor;
    ctx.globalAlpha = .45;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(46, 3);
    ctx.rotate(flap * Math.PI / 12);
    ctx.scale(.8 + .2 * flap, .76 - .2 * flap);
    ctx.drawImage(sheet, 448, y + 96, 96, 80, -72, -24, 96, 80);
    ctx.restore();
    if (open) {
      ctx.beginPath();
      ctx.moveTo(97, 3);
      ctx.quadraticCurveTo(106, -open * 4, 109, 0);
      ctx.quadraticCurveTo(111, open * 6, 106, open * 8);
      ctx.quadraticCurveTo(101, open * 7, 97, 3);
      ctx.closePath();
      ctx.fillStyle = jawColor;
      ctx.fill();
      ctx.strokeStyle = anatomy[type][5];
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  };
}
