import { useId, useRef } from 'react';
import { prismCubeSlices, type PrismMaterial } from './prismCubeData';
import { useSceneState } from './useSceneState';

/*
 * 「光境棱镜（sonoma）」纯矢量 3D 魔方动态壁纸层：与静态 preset-sonoma-{day,night}.svg 共享 3D 投影路径。
 * 整颗魔方轻盈悬浮、上/中/下三层独立呼吸展开透出能量核心、外围精密轨道环缓慢逆向旋转并伴有流光脉冲，
 * 底部投影随魔方高度同步缩放；随 [data-theme="dark"] 平滑淡入淡出，减弱动态或后台时自动暂停。
 */

const CX = 1280;
const CY = 678;

interface MaterialStyle {
  top: readonly [string, string];
  right: readonly [string, string];
  left: readonly [string, string];
  innerTop: readonly [string, string];
  innerRight: readonly [string, string];
  innerLeft: readonly [string, string];
  stroke: string;
  strokeOp: number;
  opacity?: number;
}

interface PrismPalette {
  bg: readonly [string, string, string, string];
  haloCenter: readonly [string, string, string];
  beamA: string;
  beamB: string;
  beamC: string;
  ringStroke: string;
  floorShadow: string;
  coreGlow: readonly [string, string, string];
  titanium: MaterialStyle;
  glass: MaterialStyle;
  accent: MaterialStyle;
  sheen: string;
  sheenOp: number;
  vig: readonly [string, number];
}

const palettes: Record<'day' | 'night', PrismPalette> = {
  day: {
    bg: ['#2f5885', '#5a8ab8', '#9ec2de', '#648db3'],
    haloCenter: ['#ffffff', '#a8dcff', '#c9b8f5'],
    beamA: '#a6e3ff',
    beamB: '#e3c4ff',
    beamC: '#ffe0b8',
    ringStroke: '#eef7ff',
    floorShadow: '#153052',
    coreGlow: ['#ffffff', '#7ce0ff', '#a88cff'],
    titanium: {
      top: ['#eef5fc', '#c7d9ea'],
      right: ['#c4d6e8', '#8da8c4'],
      left: ['#8da7c4', '#5c7899'],
      innerTop: ['#f7fbff', '#d5e4f2'],
      innerRight: ['#d2e2f2', '#9fb8d1'],
      innerLeft: ['#9db6d1', '#6b87a8'],
      stroke: '#ffffff',
      strokeOp: 0.65,
    },
    glass: {
      top: ['#ffffff', '#ccecff'],
      right: ['#d9f0ff', '#8bc4eb'],
      left: ['#b5daf5', '#6aa3d4'],
      innerTop: ['#ffffff', '#dff5ff'],
      innerRight: ['#eaf7ff', '#a6d5f5'],
      innerLeft: ['#cce8fc', '#82b8e3'],
      stroke: '#ffffff',
      strokeOp: 0.88,
      opacity: 0.86,
    },
    accent: {
      top: ['#e6faff', '#8ee3ff'],
      right: ['#c9c2ff', '#7aa2f7'],
      left: ['#86d4fa', '#7f72e0'],
      innerTop: ['#f2fdff', '#a8ebff'],
      innerRight: ['#dfd6ff', '#98b4fc'],
      innerLeft: ['#a6e0fc', '#9888eb'],
      stroke: '#ffffff',
      strokeOp: 0.94,
      opacity: 0.92,
    },
    sheen: '#ffffff',
    sheenOp: 0.38,
    vig: ['#142c4a', 0.22],
  },
  night: {
    bg: ['#040814', '#09152e', '#102247', '#060d1f'],
    haloCenter: ['#4de8ff', '#4f6bff', '#9d4edd'],
    beamA: '#38e8ff',
    beamB: '#a855f7',
    beamC: '#f472b6',
    ringStroke: '#78d5ff',
    floorShadow: '#010308',
    coreGlow: ['#e6ffff', '#22d3ee', '#8b5cf6'],
    titanium: {
      top: ['#364c6e', '#1c2b45'],
      right: ['#21324f', '#101a2e'],
      left: ['#142038', '#09101f'],
      innerTop: ['#415b82', '#233554'],
      innerRight: ['#283c5e', '#142138'],
      innerLeft: ['#192845', '#0b1426'],
      stroke: '#7cc4ff',
      strokeOp: 0.34,
    },
    glass: {
      top: ['#59c8f5', '#20558f'],
      right: ['#387ed6', '#162d66'],
      left: ['#254b8c', '#101f47'],
      innerTop: ['#8ce0ff', '#2b6cb0'],
      innerRight: ['#4f9cf0', '#1d3c82'],
      innerLeft: ['#3363b0', '#152b5e'],
      stroke: '#9ee8ff',
      strokeOp: 0.68,
      opacity: 0.84,
    },
    accent: {
      top: ['#7cf5ff', '#2dd4bf'],
      right: ['#a78bfa', '#6366f1'],
      left: ['#38bdf8', '#7c3aed'],
      innerTop: ['#b8fbff', '#4ce8d5'],
      innerRight: ['#c4b5fd', '#818cf8'],
      innerLeft: ['#67d3fc', '#935cfa'],
      stroke: '#e0f7ff',
      strokeOp: 0.88,
      opacity: 0.9,
    },
    sheen: '#d6f8ff',
    sheenOp: 0.28,
    vig: ['#01030a', 0.48],
  },
};

const MATERIALS: readonly Exclude<PrismMaterial, 'core'>[] = ['titanium', 'glass', 'accent'];
const FACES = ['top', 'right', 'left'] as const;

function PrismVariantSvg({ variant, prefix }: { variant: 'day' | 'night'; prefix: string }) {
  const isNight = variant === 'night';
  const P = palettes[variant];
  const p = `${prefix}-${variant}`;

  return (
    <svg
      className="ds-prism-svg"
      data-kind={variant}
      viewBox="0 0 2560 1440"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <filter id={`${p}-blg`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="32" />
        </filter>
        <filter id={`${p}-bmd`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="2560" y2="1440" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.bg[0]} />
          <stop offset="46%" stopColor={P.bg[1]} />
          <stop offset="76%" stopColor={P.bg[2]} />
          <stop offset="100%" stopColor={P.bg[3]} />
        </linearGradient>
        <radialGradient id={`${p}-sh`} cx={CX} cy={CY} r="760" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.haloCenter[0]} stopOpacity={isNight ? 0.34 : 0.62} />
          <stop offset="36%" stopColor={P.haloCenter[1]} stopOpacity={isNight ? 0.22 : 0.32} />
          <stop offset="68%" stopColor={P.haloCenter[2]} stopOpacity={0.12} />
          <stop offset="100%" stopColor={P.bg[1]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-cg`} cx={CX} cy={CY} r="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.coreGlow[0]} stopOpacity={isNight ? 0.92 : 0.72} />
          <stop offset="42%" stopColor={P.coreGlow[1]} stopOpacity={isNight ? 0.56 : 0.34} />
          <stop offset="100%" stopColor={P.coreGlow[2]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-fs`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor={P.floorShadow} stopOpacity={isNight ? 0.85 : 0.42} />
          <stop offset="56%" stopColor={P.floorShadow} stopOpacity={isNight ? 0.4 : 0.16} />
          <stop offset="100%" stopColor={P.floorShadow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${p}-ba`} x1="1280" y1="680" x2="2260" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.beamA} stopOpacity={isNight ? 0.34 : 0.38} />
          <stop offset="100%" stopColor={P.beamA} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${p}-bb`} x1="1280" y1="680" x2="320" y2="260" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.beamB} stopOpacity={isNight ? 0.3 : 0.32} />
          <stop offset="100%" stopColor={P.beamB} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${p}-bc`} x1="1280" y1="680" x2="2100" y2="1180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.beamC} stopOpacity={isNight ? 0.24 : 0.28} />
          <stop offset="100%" stopColor={P.beamC} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${p}-rf`} x1="760" y1="180" x2="1800" y2="1180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.ringStroke} stopOpacity={isNight ? 0.44 : 0.56} />
          <stop offset="50%" stopColor={P.ringStroke} stopOpacity={isNight ? 0.14 : 0.2} />
          <stop offset="100%" stopColor={P.ringStroke} stopOpacity={isNight ? 0.38 : 0.5} />
        </linearGradient>
        <radialGradient id={`${p}-vig`} cx="1280" cy="720" r="1540" gradientUnits="userSpaceOnUse">
          <stop offset="56%" stopColor={P.vig[0]} stopOpacity="0" />
          <stop offset="100%" stopColor={P.vig[0]} stopOpacity={P.vig[1]} />
        </radialGradient>

        {MATERIALS.map((mat) => {
          const m = P[mat];
          return (
            <g key={mat}>
              {FACES.map((face) => {
                const [c0, c1] = m[face];
                const [ic0, ic1] =
                  face === 'top' ? m.innerTop : face === 'right' ? m.innerRight : m.innerLeft;
                return (
                  <g key={face}>
                    <linearGradient id={`${p}-${mat}-${face}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={c0} />
                      <stop offset="100%" stopColor={c1} />
                    </linearGradient>
                    <linearGradient id={`${p}-${mat}-${face}-in`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={ic0} />
                      <stop offset="100%" stopColor={ic1} />
                    </linearGradient>
                  </g>
                );
              })}
            </g>
          );
        })}
      </defs>

      <rect width="2560" height="1440" fill={`url(#${p}-bg)`} />
      <rect className="ds-prism-halo" width="2560" height="1440" fill={`url(#${p}-sh)`} />

      {/* Breathing Volumetric Prismatic Light Shafts */}
      <g className="ds-prism-beams" filter={`url(#${p}-blg)`}>
        <polygon points="1280,678 2380,40 2560,290 1280,678" fill={`url(#${p}-ba)`} />
        <polygon points="1280,678 180,90 0,340 1280,678" fill={`url(#${p}-bb)`} />
        <polygon points="1280,678 2420,1040 2180,1360 1280,678" fill={`url(#${p}-bc)`} />
      </g>

      {/* Precision Rotating Concentric Orbital Rings & Traveling Pulse Arcs */}
      <g fill="none" stroke={`url(#${p}-rf)`}>
        <circle
          className="ds-prism-ring-cw"
          cx={CX}
          cy={CY}
          r="365"
          strokeWidth="1.2"
          strokeDasharray="140 28 14 28"
        />
        <circle className="ds-prism-ring-ccw" cx={CX} cy={CY} r="485" strokeWidth="1" strokeDasharray="260 60" />
        <circle cx={CX} cy={CY} r="630" strokeWidth="0.9" opacity="0.55" />
        <ellipse
          cx={CX}
          cy={CY}
          rx="560"
          ry="188"
          transform={`rotate(-16 ${CX} ${CY})`}
          strokeWidth="1.1"
          opacity="0.65"
        />
        <ellipse
          className="ds-prism-orbit-spark"
          cx={CX}
          cy={CY}
          rx="560"
          ry="188"
          transform={`rotate(-16 ${CX} ${CY})`}
          stroke={P.ringStroke}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx="520"
          ry="172"
          transform={`rotate(20 ${CX} ${CY})`}
          strokeWidth="1"
          opacity="0.48"
        />
        <ellipse
          className="ds-prism-orbit-spark"
          data-alt="1"
          cx={CX}
          cy={CY}
          rx="520"
          ry="172"
          transform={`rotate(20 ${CX} ${CY})`}
          stroke={P.beamA}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Outer Precision Crosshairs */}
      <g stroke={P.ringStroke} strokeOpacity={isNight ? 0.34 : 0.42} strokeWidth="1.2">
        <line x1={CX} y1="165" x2={CX} y2="195" />
        <line x1={CX} y1="1162" x2={CX} y2="1192" />
        <line x1="635" y1={CY} x2="665" y2={CY} />
        <line x1="1895" y1={CY} x2="1925" y2={CY} />
      </g>

      {/* Floating Floor Shadow Responding to Levitating Cube Height */}
      <g className="ds-prism-shadow">
        <ellipse cx={CX} cy="1116" rx="285" ry="62" fill={`url(#${p}-fs)`} />
        <ellipse
          cx={CX}
          cy="1114"
          rx="165"
          ry="30"
          fill={P.haloCenter[1]}
          opacity={isNight ? 0.28 : 0.22}
          filter={`url(#${p}-bmd)`}
        />
      </g>

      {/* Levitating 3x3x3 Rubik's Prism Cube with 3 Independently Breathing Horizontal Slices! */}
      <g className="ds-prism-cube">
        {prismCubeSlices.map(({ sliceIdx, cubies }) => (
          <g key={sliceIdx} className="ds-prism-slice" data-slice={sliceIdx}>
            {cubies.map((cubie) => {
              if (cubie.mat === 'core') {
                return (
                  <circle
                    key={cubie.id}
                    className="ds-prism-core"
                    cx={CX}
                    cy={CY}
                    r="150"
                    fill={`url(#${p}-cg)`}
                    opacity={isNight ? 0.94 : 0.76}
                  />
                );
              }
              const m = P[cubie.mat];
              const isGlossy = cubie.mat === 'glass' || cubie.mat === 'accent';
              return (
                <g key={cubie.id} opacity={m.opacity}>
                  {cubie.faces.map((f) => (
                    <g key={f.face}>
                      <path
                        d={f.outerD}
                        fill={`url(#${p}-${cubie.mat}-${f.face})`}
                        stroke={m.stroke}
                        strokeOpacity={m.strokeOp}
                        strokeWidth="1.25"
                        strokeLinejoin="round"
                      />
                      <path d={f.innerD} fill={`url(#${p}-${cubie.mat}-${f.face}-in)`} />
                      {isGlossy && <path d={f.sheenD} fill={P.sheen} opacity={P.sheenOp} />}
                      <path
                        d={f.specEdgeD}
                        fill="none"
                        stroke={m.stroke}
                        strokeOpacity={Math.round(m.strokeOp * 90) / 100}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </g>
                  ))}
                </g>
              );
            })}
          </g>
        ))}
      </g>

      <rect width="2560" height="1440" fill={`url(#${p}-vig)`} />
    </svg>
  );
}

/** 「光境棱镜（sonoma）」纯矢量 3D 魔方动态层：整颗魔方悬浮、三层魔方切片独立呼吸、外围轨道流光巡游。 */
export function PrismCubeScene({ animated = true }: { animated?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { night, play } = useSceneState(root, animated);
  const uid = useId().replace(/:/g, '');

  return (
    <div
      ref={root}
      className="ds-prism-scene"
      data-night={night || undefined}
      data-play={play || undefined}
      aria-hidden="true"
    >
      <PrismVariantSvg variant="day" prefix={uid} />
      <PrismVariantSvg variant="night" prefix={uid} />
    </div>
  );
}
