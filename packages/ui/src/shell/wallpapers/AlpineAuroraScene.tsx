import { Fragment, useId, useRef } from 'react';
import { auroraCurtains, auroraMotes, auroraStars } from './auroraData';
import { useSceneState } from './useSceneState';

/*
 * 纯极光特效（「雪境极光」预设）纯矢量动态壁纸层：与静态 SVG 共享同一套参数化 3D S 形折叠极光路径。
 * 仅动画 transform / opacity / stroke-dashoffset（3 层立体极光帷幕起伏摇曳、4 组磁力线垂直光柱错拍明灭、
 * 沿折叠下缘游走的翡翠能量流光、极地冰晶飘散与极夜繁星流星），在减弱动态或页面隐藏时自动暂停。
 */

const RAY_GROUPS = [0, 1, 2, 3] as const;
const MOTE_GROUPS = [0, 1, 2] as const;

type CurtainPalette = readonly [string, string, string, string, number];
type AmbientStop = readonly [string, number];

interface Palette {
  sky: readonly [string, string, string, string];
  ambient: readonly [AmbientStop, AmbientStop, AmbientStop];
  curtains: readonly [CurtainPalette, CurtainPalette, CurtainPalette];
  rimGlow: string;
  coreLine: string;
  mote: string;
  vig: readonly [string, number];
}

const palettes: Record<'day' | 'night', Palette> = {
  day: {
    sky: ['#12336e', '#2157a3', '#498fcd', '#b8dcf0'],
    ambient: [
      ['#24f7ba', 0.34],
      ['#8b5cf6', 0.28],
      ['#24d6ff', 0.28],
    ],
    curtains: [
      ['#1cf5b0', '#24d8ff', '#8454ff', '#dd5eff', 0.68],
      ['#2effbe', '#22e4ff', '#9254ff', '#ed5eff', 0.9],
      ['#18f0aa', '#26dcf5', '#7e5eff', '#c966ff', 0.78],
    ],
    rimGlow: '#6effd8',
    coreLine: '#d6fff4',
    mote: '#f5fdff',
    vig: ['#0b224a', 0.2],
  },
  night: {
    sky: ['#02040e', '#040c1f', '#071730', '#030b1a'],
    ambient: [
      ['#1ef7a4', 0.28],
      ['#a44dff', 0.26],
      ['#18d4ff', 0.2],
    ],
    curtains: [
      ['#1ef7a0', '#18d8f5', '#994aff', '#f052d6', 0.8],
      ['#36ffb6', '#22eaff', '#b84dff', '#ff56d8', 1],
      ['#24f7a6', '#1ce0f5', '#8f52ff', '#d952ff', 0.9],
    ],
    rimGlow: '#5effca',
    coreLine: '#ccfff0',
    mote: '#b8ffef',
    vig: ['#010208', 0.48],
  },
};

function AuroraVariantSvg({ variant, prefix }: { variant: 'day' | 'night'; prefix: string }) {
  const isNight = variant === 'night';
  const P = palettes[variant];
  const p = `${prefix}-${variant}`;

  return (
    <svg
      className="ds-aurora-svg"
      data-kind={variant}
      viewBox="0 0 2560 1440"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <filter id={`${p}-sheet`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="16 8" />
        </filter>
        <filter id={`${p}-ray`} x="-30%" y="-15%" width="160%" height="130%">
          <feGaussianBlur stdDeviation="3.4 1.6" />
        </filter>
        <filter id={`${p}-rim`} x="-20%" y="-25%" width="140%" height="150%">
          <feGaussianBlur stdDeviation="16 9" />
        </filter>
        <filter id={`${p}-core`} x="-15%" y="-20%" width="130%" height="140%">
          <feGaussianBlur stdDeviation="6.5 4" />
        </filter>
        <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0%" stopColor={P.sky[0]} />
          <stop offset="36%" stopColor={P.sky[1]} />
          <stop offset="70%" stopColor={P.sky[2]} />
          <stop offset="100%" stopColor={P.sky[3]} />
        </linearGradient>
        <radialGradient id={`${p}-amb0`} cx="1320" cy="700" r="1050" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.ambient[0][0]} stopOpacity={P.ambient[0][1]} />
          <stop offset="56%" stopColor={P.ambient[2][0]} stopOpacity={Math.round(P.ambient[2][1] * 50) / 100} />
          <stop offset="100%" stopColor={P.sky[1]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-amb1`} cx="1120" cy="360" r="960" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.ambient[1][0]} stopOpacity={P.ambient[1][1]} />
          <stop offset="100%" stopColor={P.sky[0]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-amb2`} cx="1640" cy="940" r="880" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.ambient[2][0]} stopOpacity={P.ambient[2][1]} />
          <stop offset="100%" stopColor={P.sky[2]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-vig`} cx="1280" cy="720" r="1580" gradientUnits="userSpaceOnUse">
          <stop offset="56%" stopColor={P.vig[0]} stopOpacity="0" />
          <stop offset="100%" stopColor={P.vig[0]} stopOpacity={P.vig[1]} />
        </radialGradient>
        <linearGradient id={`${p}-lfade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="14%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="86%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${p}-lmask`}>
          <rect x="0" y="0" width="2560" height="1440" fill={`url(#${p}-lfade)`} />
        </mask>
        {P.curtains.map(([cBot, cMid, cTop, cRose, op], idx) => (
          <Fragment key={idx}>
            <linearGradient id={`${p}-ac${idx}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor={cBot} stopOpacity={op} />
              <stop offset="18%" stopColor={cBot} stopOpacity={Math.round(op * 88) / 100} />
              <stop offset="40%" stopColor={cMid} stopOpacity={Math.round(op * 62) / 100} />
              <stop offset="68%" stopColor={cTop} stopOpacity={Math.round(op * 42) / 100} />
              <stop offset="86%" stopColor={cRose} stopOpacity={Math.round(op * 22) / 100} />
              <stop offset="100%" stopColor={cRose} stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${p}-ar${idx}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor={P.coreLine} stopOpacity={isNight ? 0.96 : 0.78} />
              <stop offset="12%" stopColor={cBot} stopOpacity={isNight ? 0.84 : 0.64} />
              <stop offset="38%" stopColor={cMid} stopOpacity={isNight ? 0.54 : 0.42} />
              <stop offset="72%" stopColor={cTop} stopOpacity={isNight ? 0.28 : 0.22} />
              <stop offset="100%" stopColor={cRose} stopOpacity="0" />
            </linearGradient>
          </Fragment>
        ))}
      </defs>

      <rect width="2560" height="1440" fill={`url(#${p}-sky)`} />
      <rect className="ds-au-amb" data-amb="0" width="2560" height="1440" fill={`url(#${p}-amb0)`} />
      <rect className="ds-au-amb" data-amb="1" width="2560" height="1440" fill={`url(#${p}-amb1)`} />
      <rect className="ds-au-amb" data-amb="2" width="2560" height="1440" fill={`url(#${p}-amb2)`} />

      {isNight && (
        <g>
          {auroraStars.map(([x, y, r, op, tw, tint], idx) => (
            <circle
              key={idx}
              className={tw ? 'ds-au-star' : undefined}
              data-tw={tw || undefined}
              cx={x}
              cy={y}
              r={r}
              fill={tint}
              opacity={op}
            />
          ))}
          <line
            className="ds-au-meteor"
            x1="2080"
            y1="110"
            x2="1890"
            y2="215"
            stroke="#f5fbff"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 3 Depth-Layered 3D S-Fold Aurora Borealis Curtains */}
      {auroraCurtains.map((curt) => {
        const isHero = curt.index === 1;
        return (
          <g key={curt.index} className="ds-au-curtain" data-curtain={curt.index}>
            <g filter={`url(#${p}-sheet)`}>
              {curt.sheets.map((sh, sIdx) => (
                <path key={sIdx} d={sh.d} fill={`url(#${p}-ac${curt.index})`} opacity={sh.op} />
              ))}
            </g>
            <g filter={`url(#${p}-ray)`}>
              {RAY_GROUPS.map((grp) => (
                <g key={grp} className="ds-au-rays" data-grp={grp}>
                  {curt.rays
                    .filter((ray) => ray.grp === grp)
                    .map((ray, rIdx) => (
                      <path
                        key={rIdx}
                        d={ray.d}
                        fill={`url(#${p}-ar${curt.index})`}
                        opacity={Math.round(ray.op * (isNight ? 1 : 0.86) * 100) / 100}
                      />
                    ))}
                </g>
              ))}
            </g>
            <g mask={`url(#${p}-lmask)`}>
              <path
                d={curt.leadD}
                fill="none"
                stroke={P.rimGlow}
                strokeWidth={isHero ? 30 : 22}
                strokeOpacity={isNight ? 0.52 : 0.42}
                strokeLinecap="round"
                filter={`url(#${p}-rim)`}
              />
              <path
                d={curt.leadD}
                fill="none"
                stroke={P.coreLine}
                strokeWidth={isHero ? 9 : 6.5}
                strokeOpacity={isNight ? 0.62 : 0.48}
                strokeLinecap="round"
                filter={`url(#${p}-core)`}
              />
              <path
                className="ds-au-energy"
                data-curtain={curt.index}
                d={curt.leadD}
                fill="none"
                stroke={P.coreLine}
                strokeWidth={isHero ? 16 : 11}
                strokeLinecap="round"
                filter={`url(#${p}-rim)`}
              />
            </g>
          </g>
        );
      })}

      {/* Floating polar shimmer motes */}
      <g>
        {MOTE_GROUPS.map((grp) => (
          <g key={grp} className="ds-au-mote" data-grp={grp}>
            {auroraMotes
              .filter((m) => m[4] === grp)
              .map(([x, y, r, op], mIdx) => (
                <circle key={mIdx} cx={x} cy={y} r={r} fill={P.mote} opacity={op} />
              ))}
          </g>
        ))}
      </g>

      <rect width="2560" height="1440" fill={`url(#${p}-vig)`} />
    </svg>
  );
}

/** 纯极光特效纯矢量动态壁纸层：3D S 形折叠极光帷幕起伏摇曳、垂直光柱错拍明灭与能量流光。 */
export function AlpineAuroraScene({ animated = true }: { animated?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { night, play } = useSceneState(root, animated);
  const uid = useId().replace(/:/g, '');

  return (
    <div
      ref={root}
      className="ds-aurora-scene"
      data-night={night || undefined}
      data-play={play || undefined}
      aria-hidden="true"
    >
      <AuroraVariantSvg variant="day" prefix={uid} />
      <AuroraVariantSvg variant="night" prefix={uid} />
    </div>
  );
}
