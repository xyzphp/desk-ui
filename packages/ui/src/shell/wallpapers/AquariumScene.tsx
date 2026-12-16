import { useEffect, useId, useMemo, useRef, type RefObject } from 'react';
import { prepareFishAtlas, type FishPainter } from './fishAtlas';
import dayImage from './assets/aquarium-day.webp';
import { FishDefinitions, ReefFish, bindFish } from './ReefFish';
import nightImage from './assets/aquarium-night.webp';
import { defaultAquariumOptions, type AquariumOptions, type AquariumSpecies as Species, type AquariumSprites } from './aquarium';
import { breathBubble, breathDuration, bubbleOrigin, mouthPose } from './fishMotion';
import { onWallpaperBlank } from './pointerScope';
import { coverFit, lcg, sceneHeight as H, sceneWidth as W, useCoverFit, useSceneState } from './useSceneState';

// Vector fish share the motion model with host-provided sprite sheets.
const noSprites: AquariumSprites = {};
const frames = 10;
const cellW = 290;
const cellH = 268;
/** 图集里蓝倒吊头朝左，其余都朝右。 */
const facing = (type: Species) => (type === 'blue_tang' ? -1 : 1);

interface Fish {
  type: Species;
  size: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  moveSpeed: number;
  goalX: number;
  goalY: number;
  flip: number;
  phase: number;
  freq: number;
  tailPhase: number;
  /** 0 远景、1 中景、2 近景。 */
  depth: 0 | 1 | 2;
  limitY: number;
  scared: number;
  pitch: number;
  stroke: number;
  breath: number;
  puff: number;
}

interface Bubble {
  lane: number;
  x: number;
  y: number;
  r: number;
  v: number;
  phase: number;
  drift: number;
  alpha: number;
}

/** 点击或呼吸产生的气泡，离开鱼嘴时还有一小段向前的速度。 */
interface Burst extends Omit<Bubble, 'lane'> {
  top: number;
  kick?: number;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  a: number;
  phase: number;
}

interface World {
  /** 绘制顺序：先远后近，同层先小后大。 */
  fish: Fish[];
  bubbles: Bubble[];
  bursts: Burst[];
  motes: Mote[];
  runtime: number;
  selection: string;
}

interface Pointer {
  inside: boolean;
  x: number;
  y: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const random = (min: number, max: number) => min + Math.random() * (max - min);
const bubbleLanes = [170, 285, 424, 1272, 1410, 1505];

/** 初始布局用固定种子，静止画面每次相同；之后的游动目标才用 Math.random。 */
function createSchool(species: readonly Species[], count: number) {
  const rnd = lcg(52091);
  const rand = (min: number, max: number) => min + rnd() * (max - min);
  const fish: Fish[] = [];
  const add = (type: Species, depth: 0 | 1 | 2, size: number, x: number, y: number, speed: number) => {
    const sign = rnd() > 0.5 ? 1 : -1;
    const far = depth === 0;
    const limitY = far ? 520 : depth === 2 ? 800 : 700;
    fish.push({
      type,
      size,
      x,
      y,
      vx: sign * speed,
      vy: rand(-5, 5),
      moveSpeed: speed,
      goalX: clamp(x + sign * rand(far ? 220 : 300, far ? 520 : 760), 80, W - 80),
      goalY: clamp(y + rand(far ? -90 : -140, far ? 90 : 140), 95, limitY),
      flip: sign * facing(type),
      phase: rand(0, 10),
      freq: rand(0.75, 1.35),
      tailPhase: rand(0, 10),
      depth,
      limitY,
      scared: 0,
      pitch: 0,
      stroke: rnd(),
      breath: -rand(0.35, 5.5),
      puff: 0,
    });
  };
  // Species determine the depth and size, including a host selection containing one species.
  const columns = Math.min(6, count);
  for (let i = 0; i < count; i++) {
    const type = species[i % species.length]!;
    const depth = type === 'clownfish' ? 2 : ['cardinalfish', 'chromis', 'anthias_pink', 'damselfish'].includes(type) ? 0 : 1;
    const x = W / 2 + ((i % columns) - (columns - 1) / 2) * 240 + rand(-90, 90);
    const y = depth === 0 ? rand(130, 420) : depth === 2 ? rand(480, 770) : rand(270, 620);
    const size = depth === 0 ? rand(0.22, 0.4) : depth === 2 ? rand(0.68, 0.96) : rand(0.4, 0.66);
    add(type, depth, size, x, y, rand(22, 40));
  }
  fish.sort((a, b) => a.depth - b.depth || a.size - b.size);
  // Give a prominent fish an early breath, even with just one fish selected.
  const lead = fish.at(-1);
  if (lead) lead.breath = -0.55;
  return fish;
}

function createBubbles(count: number): Bubble[] {
  const rnd = lcg(35971);
  const rand = (min: number, max: number) => min + rnd() * (max - min);
  return Array.from({ length: count }, (_, i) => {
    const lane = bubbleLanes[i % bubbleLanes.length]!;
    return {
      lane,
      x: lane + rand(-45, 45),
      y: rand(-60, H + 70),
      r: rand(2, 9),
      v: rand(19, 53),
      phase: rand(0, 6.28),
      drift: rand(4, 17),
      alpha: rand(0.2, 0.57),
    };
  });
}

function createWorld(): World {
  const rnd = lcg(61283);
  const rand = (min: number, max: number) => min + rnd() * (max - min);
  const motes: Mote[] = Array.from({ length: 72 }, () => ({
    x: rand(0, W),
    y: rand(0, H),
    r: rand(0.4, 1.6),
    a: rand(0.08, 0.3),
    phase: rand(0, 7),
  }));
  return { fish: [], bubbles: [], bursts: [], motes, runtime: 0, selection: '' };
}

function newGoal(f: Fish, forced?: number) {
  const dir = forced || (Math.random() > 0.5 ? 1 : -1);
  const minDist = f.depth === 0 ? 180 : f.depth === 2 ? 320 : 260;
  const maxDist = f.depth === 0 ? 460 : f.depth === 2 ? 760 : 620;
  f.goalX = clamp(f.x + dir * random(minDist, maxDist), 80, W - 80);
  if (Math.abs(f.goalX - f.x) < 140) f.goalX = clamp(f.x - dir * random(minDist * 0.8, maxDist * 0.92), 80, W - 80);
  const yShift = f.depth === 0 ? 90 : f.depth === 2 ? 170 : 130;
  f.goalY = clamp(f.y + random(-yShift, yShift), 95, f.limitY);
}

/** 指针附近的避让半径：近景鱼更早察觉。 */
const reach = (f: Fish) => (f.depth === 0 ? 120 : f.depth === 2 ? 185 : 155) + f.size * 90;

function moveFish(f: Fish, dt: number, pointer: Pointer, school: Fish[]) {
  const dx = f.goalX - f.x;
  const dy = f.goalY - f.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist < 95) newGoal(f);
  // A short propulsive stroke followed by a longer coast. Bend the route, not the sprite's height.
  f.stroke = (f.stroke + dt * f.freq * (f.depth === 0 ? 0.47 : 0.32)) % 1;
  const thrust = f.stroke < 0.38 ? Math.sin(f.stroke * Math.PI / 0.38) : 0;
  const speed = f.moveSpeed * (0.61 + 1.55 * thrust + f.scared * 1.3);
  f.phase += dt * f.freq * 0.63;
  const bend = Math.sin(f.phase) * Math.min(0.38, dist / 720);
  let wishX = (dx - dy * bend) / dist * speed;
  let wishY = (dy + dx * bend) / dist * speed;
  f.tailPhase = (f.tailPhase + dt * f.freq * (0.46 + thrust * 1.25 + f.scared * 1.6)) % 1;
  // Steer around neighbours in the same depth plane. Distant shoals turn together.
  for (const other of school) {
    if (other === f || other.depth !== f.depth) continue;
    const gapX = other.x - f.x;
    const gapY = other.y - f.y;
    if (Math.abs(gapX) > 200 || Math.abs(gapY) > 95) continue;
    const clearance = (f.size + other.size) * 94;
    const distance = Math.hypot(gapX, gapY * 1.6);
    if (distance < clearance) {
      const avoid = (1 - distance / clearance) * f.moveSpeed;
      wishY -= Math.sign(gapY || gapX) * avoid;
      wishX -= Math.sign(gapX) * avoid * 0.45;
    } else if (f.depth === 0 && f.vx * other.vx > 0) {
      wishY += (other.vy - wishY) * 0.12;
    }
  }
  if (pointer.inside) {
    const px = f.x - pointer.x;
    const py = f.y - pointer.y;
    const d = Math.hypot(px, py) || 1;
    const radius = reach(f);
    if (d < radius) {
      const strength = Math.pow(1 - d / radius, 1.15) * f.moveSpeed * 3.8;
      wishX += (px / d) * strength;
      wishY += (py / d) * strength;
      f.scared = Math.min(1, f.scared + dt * 3.3);
      if (d < 85) newGoal(f, px >= 0 ? 1 : -1);
    }
  }
  f.scared = Math.max(0, f.scared - dt * 0.45);
  // 速度向量同时决定位移与朝向，逐渐转向。
  const steer = Math.min(1, dt * (f.scared ? 4.4 : 1.6));
  f.vx += (wishX - f.vx) * steer;
  f.vy += (wishY - f.vy) * steer;
  if (f.x < 90 && f.vx < 0) f.vx += (90 - f.x) * dt * 5;
  if (f.x > W - 90 && f.vx > 0) f.vx -= (f.x - (W - 90)) * dt * 5;
  if (f.y < 105 && f.vy < 0) f.vy += (105 - f.y) * dt * 4;
  if (f.y > f.limitY && f.vy > 0) f.vy -= (f.y - f.limitY) * dt * 4;
  const turning = f.vx * f.flip * facing(f.type) < 0;
  f.x = clamp(f.x + (turning ? 0 : f.vx) * dt, 32, W - 32);
  f.y = clamp(f.y + (f.vy + (turning ? Math.cos(f.phase) * 28 : 0)) * dt, 50, H - 50);
  if (f.x < 55 || f.x > W - 55 || f.y < 70 || f.y > f.limitY + 30) newGoal(f);
  // 只有横向速度真正反向时才翻转图集。
  let sign = Math.sign(f.vx);
  if (Math.abs(f.vx) < 6) sign = Math.sign(f.flip * facing(f.type)) || 1;
  const required = sign * facing(f.type);
  f.flip += clamp(required - f.flip, -dt * 4.2, dt * 4.2);
  const pitch = clamp(Math.atan2(f.vy, Math.abs(f.vx) + 12) * sign, -0.34, 0.34);
  f.pitch += (pitch - f.pitch) * Math.min(1, dt * 4);
  const previous = f.breath;
  // Defer until the mouth faces out again without restarting the entire waiting period.
  f.breath = turning || Math.abs(f.flip) < 1 ? Math.min(-0.12, previous + dt) : previous + dt;
  f.puff = breathBubble(previous, f.breath, f.size);
  if (f.breath >= breathDuration) f.breath = -random(3.8, 8.5);
}

/** SVG 鱼群与 Canvas 气泡共用一条时间线，兼容宿主提供的鱼类图集。 */
function useAquarium(
  root: RefObject<HTMLDivElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  play: boolean,
  night: boolean,
  density: number,
  options: AquariumOptions,
  spriteSources: AquariumSprites,
  vectors: RefObject<SVGSVGElement | null>,
  school: readonly Fish[],
) {
  const worldRef = useRef<World | null>(null);
  const atlasRef = useRef<{ key: string; draw: FishPainter } | null>(null);
  const imagesRef = useRef(new Map<Species, HTMLImageElement>());

  useEffect(() => {
    const scene = root.current;
    const canvas = canvasRef.current;
    const view = canvas?.ownerDocument.defaultView;
    const context = canvas?.getContext('2d', { alpha: true });
    if (!scene || !canvas || !view || !context || !density) return;
    const world = (worldRef.current ??= createWorld());
    const selection = options.fishSpecies.join('|');
    if (world.selection !== selection || world.fish.length !== options.fishCount) {
      world.fish = school.map((fish) => ({ ...fish }));
      world.selection = selection;
      world.bursts = [];
    }
    if (world.bubbles.length !== options.bubbleDensity) {
      world.bubbles = createBubbles(options.bubbleDensity);
      world.bursts = [];
    }
    const svg = vectors.current;
    const atlasKey = selection + night;
    let atlas = svg && atlasRef.current?.key === atlasKey ? atlasRef.current.draw : undefined;
    const planes = [0, 1, 2].map(depth => world.fish.filter(f => f.depth === depth));
    const layers = vectors.current ? Array.from(vectors.current.querySelectorAll<SVGGElement>('[data-fish]'), bindFish) : undefined;
    const images = imagesRef.current;
    for (const type of [...images.keys()]) {
      if (!spriteSources[type]) images.delete(type);
    }
    for (const [type, src] of Object.entries(spriteSources) as [Species, string][]) {
      if (images.get(type)?.getAttribute('src') === src) continue;
      const image = canvas.ownerDocument.createElement('img');
      image.decoding = 'async';
      image.src = src;
      images.set(type, image);
    }
    const bubbleScale = options.bubbleSize / 100;
    const pointer: Pointer = { inside: false, x: W / 2, y: H / 2 };
    canvas.width = Math.round(W * density);
    canvas.height = Math.round(H * density);
    let frame = 0;
    let lastTime = 0;
    const target = options.performanceMode === 'eco' ? 20 : options.performanceMode === 'smooth' ? 45 : 30;
    let fps = target;
    let nextFrame = 0;
    let slow = 0;
    let stable = 0;
    let distantTime = 0;

    const drawFish = (f: Fish, dt: number, index: number) => {
      const vector = layers?.[index];
      const image = images.get(f.type);
      if (!vector && (!image?.complete || !image.naturalWidth)) return;
      const mouth = mouthPose(f.type, play ? f.breath : 0, !!vector);
      const heading = f.flip * facing(f.type);
      if (dt && f.puff && options.bubbleDensity && world.bursts.length < 64) {
        const origin = bubbleOrigin(vector ? { ...f, flip: heading } : f, mouth);
        world.bursts.push({
          ...origin, r: f.puff, v: random(68, 83) + f.puff * 2, phase: -world.runtime * 2.2,
          kick: f.vx + heading * random(45, 65), drift: random(3, 8), alpha: 0.94, top: origin.y - random(170, 260),
        });
      }
      if (vector) {
        if (atlas) {
          context.save();
          context.translate(f.x, f.y);
          context.rotate(f.pitch);
          context.scale(f.size, f.size);
          atlas(context, f.type, heading, f.tailPhase, f.phase, mouth.open);
          context.restore();
          return;
        }
        vector(f.x, f.y, f.size, f.pitch, heading, f.tailPhase, f.phase, mouth.open);
        return;
      }
      if (!image) return;
      const cell = Math.floor(f.tailPhase * frames) % frames;
      const isRedrawnButterflyfish = f.type === 'butterflyfish';
      const sourceCellW = isRedrawnButterflyfish ? image.naturalWidth / frames : cellW;
      // 新图集留有上下透明留白，按鱼体所在区域裁切，避免压扁主体。
      const sourceY = isRedrawnButterflyfish ? image.naturalHeight * 0.4 : 0;
      const sourceH = isRedrawnButterflyfish ? image.naturalHeight * 0.21 : cellH;
      const drawW = isRedrawnButterflyfish ? 250 : cellW;
      const drawH = isRedrawnButterflyfish ? 210 : cellH;
      context.save();
      context.translate(f.x, f.y);
      context.rotate(f.pitch);
      const width = Math.sign(f.flip || 1) * (0.24 + 0.76 * Math.abs(f.flip));
      context.scale(f.size * width, f.size);
      context.drawImage(image, cell * sourceCellW, sourceY, sourceCellW, sourceH, -drawW / 2, -drawH / 2, drawW, drawH);
      if (f.breath > 0 && play) {
        context.beginPath();
        context.ellipse(mouth.x - facing(f.type) * 3, mouth.y, 5.2, 4.8 * mouth.open, 0, 0, Math.PI * 2);
        context.fillStyle = 'rgba(48,21,37,.85)';
        context.fill();
        context.strokeStyle = 'rgba(255,225,177,.55)';
        context.lineWidth = 1.2;
        context.stroke();
      }
      context.restore();
    };
    const renderBubble = (context: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, fromMouth: boolean) => {
      const gradient = context.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.1, x, y, r * 1.12);
      gradient.addColorStop(0, `rgba(255,255,255,${alpha * .86})`);
      gradient.addColorStop(0.55, night ? `rgba(125,169,255,${alpha * .16})` : `rgba(193,246,255,${alpha * .14})`);
      gradient.addColorStop(0.9, night ? `rgba(153,199,255,${alpha * 0.7})` : `rgba(215,254,255,${alpha * 0.7})`);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
      if (fromMouth) {
        context.strokeStyle = `rgba(5,62,96,${alpha * .52})`;
        context.lineWidth = 1.5;
        context.stroke();
        context.strokeStyle = `rgba(220,252,255,${alpha * .9})`;
        context.lineWidth = .85;
        context.stroke();
      }
      context.strokeStyle = `rgba(243,255,255,${alpha * (fromMouth ? 1 : .52)})`;
      context.lineWidth = fromMouth ? 1.6 : .9;
      context.beginPath();
      context.arc(x - r * 0.2, y - r * 0.3, r * 0.5, 3.35, 5.0);
      context.stroke();
    };
    // Quantize the radius only for the cached highlight and rim, not for placement or fade.
    const bubbleTiles = new Map<number, HTMLCanvasElement>();
    const drawBubble = (x: number, y: number, r: number, alpha: number, fromMouth = false) => {
      const radius = Math.max(1, Math.round(r));
      const key = fromMouth ? -radius : radius;
      let tile = bubbleTiles.get(key);
      if (!tile) {
        tile = scene.ownerDocument.createElement('canvas');
        tile.width = tile.height = (radius + 2) * 4;
        const brush = tile.getContext('2d');
        if (!brush) return renderBubble(context, x, y, r, alpha, fromMouth);
        brush.scale(2, 2);
        renderBubble(brush, radius + 2, radius + 2, radius, 1, fromMouth);
        bubbleTiles.set(key, tile);
      }
      const half = r * (radius + 2) / radius;
      context.globalAlpha = alpha;
      context.drawImage(tile, x - half, y - half, half * 2, half * 2);
      context.globalAlpha = 1;
    };
    const drawAtmosphere = (dt: number) => {
      const t = world.runtime;
      for (const b of world.bubbles) {
        b.y -= b.v * dt;
        if (b.y < -20) {
          b.y = H + random(10, 95);
          b.x = b.lane + random(-60, 60);
        }
        drawBubble(b.x + Math.sin(t * 0.8 + b.phase + b.y * 0.009) * b.drift, b.y, b.r * bubbleScale, b.alpha);
      }
      for (let i = world.bursts.length - 1; i >= 0; i--) {
        const b = world.bursts[i]!;
        b.y -= b.v * dt;
        if (b.kick !== undefined) {
          b.x += b.kick * dt;
          b.kick *= Math.exp(-3.4 * dt);
        }
        const fade = clamp((b.y - b.top) / 70, 0, 1);
        if (!fade) {
          world.bursts.splice(i, 1);
          continue;
        }
        drawBubble(b.x + Math.sin(t * 2.2 + b.phase) * b.drift, b.y, b.r * bubbleScale, b.alpha * fade, b.kick !== undefined);
      }
      for (const p of world.motes) {
        const x = p.x + Math.sin(t * 0.4 + p.phase) * 12;
        const y = p.y + Math.cos(t * 0.26 + p.phase) * 9;
        context.fillStyle = night ? `rgba(151,214,255,${p.a * 0.68})` : `rgba(231,251,246,${p.a * 0.75})`;
        context.fillRect(x, y, p.r, p.r);
      }
    };
    const paint = (dt: number) => {
      context.setTransform(density, 0, 0, density, 0, 0);
      context.clearRect(0, 0, W, H);
      if (dt) {
        world.runtime += dt;
        distantTime += dt;
        const updateDistant = distantTime >= 1 / 16 || pointer.inside;
        for (const f of world.fish) {
          if (!f.depth && !updateDistant) {
            f.puff = 0;
            continue;
          }
          moveFish(f, f.depth ? dt : distantTime, pointer, planes[f.depth]!);
        }
        if (updateDistant) distantTime = 0;
      }
      // 夜里鱼略微压暗，与深夜画作的亮度一致。
      context.filter = night && !atlas ? 'brightness(.88) saturate(1.06)' : 'none';
      for (let i = 0; i < world.fish.length; i++) drawFish(world.fish[i]!, dt, i);
      context.filter = 'none';
      drawAtmosphere(dt);
    };
    const step = (now: number) => {
      frame = view.requestAnimationFrame(step);
      if (now + .5 < nextFrame) return;
      const interval = 1000 / fps;
      const elapsed = lastTime ? now - lastTime : 0;
      lastTime = now;
      nextFrame = nextFrame && now - nextFrame < interval ? nextFrame + interval : now + interval;
      const started = view.performance.now();
      paint(Math.min(.1, elapsed / 1000));
      // Require sustained pressure and recover slowly to avoid oscillation.
      if (elapsed > interval * 1.65 || view.performance.now() - started > interval * .6) {
        stable = 0;
        if (++slow >= 5) {
          fps = fps > 30 ? 30 : fps > 20 ? 20 : 15;
          slow = 0;
        }
      } else {
        slow = Math.max(0, slow - 1);
        if (++stable >= fps * 5) {
          fps = Math.min(target, fps < 20 ? 20 : fps < 30 ? 30 : 45);
          stable = 0;
        }
      }
    };

    // 图集加载完成前先画出气泡与微粒；静止时每张图集到位后补画一帧。
    const loaded = () => {
      if (!play) paint(0);
    };
    for (const image of images.values()) image.addEventListener('load', loaded);
    if (svg) svg.style.display = atlas ? 'none' : '';
    const cancelAtlas = svg && !atlas && play ? prepareFishAtlas(svg, options.fishSpecies, night, draw => {
      atlasRef.current = { key: atlasKey, draw };
      atlas = draw;
      svg.style.display = 'none';
      paint(0);
    }) : undefined;
    paint(0);

    const toStage = (event: PointerEvent) => {
      const rect = scene.getBoundingClientRect();
      const fit = coverFit(rect.width, rect.height);
      if (!fit.scale) return null;
      return {
        x: clamp((event.clientX - rect.left - fit.x) / fit.scale, 0, W),
        y: clamp((event.clientY - rect.top - fit.y) / fit.scale, 0, H),
      };
    };
    // 指针在界面元素（窗口、图标、菜单、Dock、登录卡片等）上时鱼不躲避。
    const move = (event: PointerEvent) => {
      const p = onWallpaperBlank(scene, event.target) ? toStage(event) : null;
      pointer.inside = !!p;
      if (p) Object.assign(pointer, p);
    };
    const leave = () => {
      pointer.inside = false;
    };
    const out = (event: PointerEvent) => {
      if (!event.relatedTarget) leave();
    };
    const press = (event: PointerEvent) => {
      if (event.button !== 0 || event.isPrimary === false || !onWallpaperBlank(scene, event.target)) return;
      const p = toStage(event);
      if (!p) return;
      Object.assign(pointer, p, { inside: true });
      for (const f of world.fish) {
        const px = f.x - p.x;
        const d = Math.hypot(px, f.y - p.y);
        if (d > reach(f) * 1.4) continue;
        f.scared = 1;
        newGoal(f, px >= 0 ? 1 : -1);
      }
      for (let i = 0; i < 7 && options.bubbleDensity > 0 && world.bursts.length < 42; i++) {
        world.bursts.push({
          x: p.x + random(-14, 14),
          y: p.y + random(-6, 6),
          r: random(2, 6.5),
          v: random(70, 125),
          phase: random(0, 6.28),
          drift: random(2, 7),
          alpha: random(0.35, 0.6),
          top: p.y - random(150, 290),
        });
      }
    };

    if (play) {
      frame = view.requestAnimationFrame(step);
      view.addEventListener('pointermove', move, { passive: true });
      view.addEventListener('pointerdown', press, { passive: true });
      view.addEventListener('pointerout', out, { passive: true });
      view.addEventListener('blur', leave);
    }
    return () => {
      cancelAtlas?.();
      if (frame) view.cancelAnimationFrame(frame);
      for (const image of images.values()) image.removeEventListener('load', loaded);
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerdown', press);
      view.removeEventListener('pointerout', out);
      view.removeEventListener('blur', leave);
    };
  }, [root, canvasRef, play, night, density, options, spriteSources, vectors, school]);
}

export function AquariumScene({
  animated,
  options = defaultAquariumOptions,
  spriteSources,
  overlayOnly = false,
}: {
  animated: boolean;
  options?: AquariumOptions;
  spriteSources?: AquariumSprites;
  overlayOnly?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { night, play } = useSceneState(root, animated);
  const fit = useCoverFit(root);
  const id = `ds-aq-${useId().replace(/[^\w-]/g, '')}`;
  const vectors = useRef<SVGSVGElement>(null);
  const { fishSpecies, fishCount } = options;
  const school = useMemo(() => createSchool(fishSpecies, fishCount), [fishSpecies, fishCount]);
  const density = Math.min(fit.density, options.performanceMode === 'eco' ? .75 : options.performanceMode === 'smooth' ? 2 : 1.25);
  useAquarium(root, canvas, play, night, density, options, spriteSources ?? noSprites, vectors, school);

  return (
    <div
      ref={root}
      className="ds-aquarium"
      data-night={night || undefined}
      data-play={play || undefined}
      aria-hidden="true"
    >
      <div className="ds-aq-stage" style={{ transform: `translate(-50%, -50%) scale(${fit.scale || 1})` }}>
        {!overlayOnly && <img className="ds-aq-backdrop" data-kind="day" src={dayImage} alt="" draggable={false} />}
        {!overlayOnly && <img className="ds-aq-backdrop" data-kind="night" src={nightImage} alt="" draggable={false} />}
        <div className="ds-aq-sun-glow" />
        <div className="ds-aq-night-glow" />
        <svg className="ds-aq-rays" viewBox={`0 0 ${W} ${H}`} focusable="false">
          <defs>
            <linearGradient id={`${id}-ray`} x1="0" x2="0.3" y1="0" y2="1">
              <stop stopColor="#edffff" stopOpacity=".80" />
              <stop offset=".4" stopColor="#ccfdff" stopOpacity=".12" />
              <stop offset="1" stopColor="#ccfdff" stopOpacity="0" />
            </linearGradient>
            <filter id={`${id}-blur`}>
              <feGaussianBlur stdDeviation="18" />
            </filter>
          </defs>
          <g filter={`url(#${id}-blur)`} fill={`url(#${id}-ray)`}>
            <path d="M700,-30 754,-30 990,775 900,775Z" opacity=".30" />
            <path d="M850,-30 888,-30 1100,700 1025,700Z" opacity=".22" />
            <path d="M475,-30 516,-30 680,710 615,710Z" opacity=".18" />
          </g>
        </svg>
        {!spriteSources && (
          <svg ref={vectors} className="ds-aq-fish" viewBox={`0 0 ${W} ${H}`} focusable="false">
            <FishDefinitions prefix={id} species={options.fishSpecies} />
            {school.map((f, index) => <ReefFish key={index} type={f.type} prefix={id} />)}
          </svg>
        )}
        <canvas ref={canvas} className="ds-aq-canvas" />
        <div className="ds-aq-vignette" />
      </div>
    </div>
  );
}
