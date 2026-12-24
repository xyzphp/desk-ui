import { useId, useRef } from 'react';
import { duskSilkRibbons, type SilkRibbonSpec } from './duskSilkData';
import { useSceneState } from './useSceneState';

/*
 * 「流光绸影（dusk）」纯矢量动态壁纸层：与静态 preset-dusk-{day,night}.svg 共享同一套几何路径。
 * 仅动画 transform / opacity / stroke-dashoffset，由 GPU 合成器执行；
 * 随 [data-theme="dark"] 平滑交叉淡入淡出，在减弱动态或页面隐藏时自动暂停。
 */

interface BackdropColors {
  bg: readonly [string, string, string, string];
  glow1: readonly [string, string, string];
  glow2: readonly [string, string];
  vig: readonly [string, number];
}

const dayBackdrop: BackdropColors = {
  bg: ['#2a64b8', '#5d94d6', '#b88ec2', '#d4938c'],
  glow1: ['#ffd5b8', '#e3a6c8', '#5d94d6'],
  glow2: ['#4e94e6', '#2a64b8'],
  vig: ['#142347', 0.22],
};

const nightBackdrop: BackdropColors = {
  bg: ['#050b1c', '#0d183d', '#22133d', '#160c29'],
  glow1: ['#c94652', '#592278', '#0d183d'],
  glow2: ['#1f499c', '#050b1c'],
  vig: ['#020512', 0.42],
};

function SilkVariantSvg({
  variant,
  prefix,
  ribbons,
}: {
  variant: 'day' | 'night';
  prefix: string;
  ribbons: readonly SilkRibbonSpec[];
}) {
  const isNight = variant === 'night';
  const back = isNight ? nightBackdrop : dayBackdrop;
  const p = `${prefix}-${variant}`;

  return (
    <svg
      className="ds-dusk-silk-svg"
      data-kind={variant}
      viewBox="0 0 2560 1440"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <filter id={`${p}-shf`} x="-20%" y="-5%" width="140%" height="110%">
          <feGaussianBlur stdDeviation="24" />
        </filter>
        <filter id={`${p}-bvf`} x="-15%" y="-5%" width="130%" height="110%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="2560" y2="1440" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={back.bg[0]} />
          <stop offset="46%" stopColor={back.bg[1]} />
          <stop offset="82%" stopColor={back.bg[2]} />
          <stop offset="100%" stopColor={back.bg[3]} />
        </linearGradient>
        <radialGradient id={`${p}-g1`} cx="1280" cy="680" r="940" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={back.glow1[0]} stopOpacity={isNight ? 0.56 : 0.72} />
          <stop offset="50%" stopColor={back.glow1[1]} stopOpacity={isNight ? 0.3 : 0.28} />
          <stop offset="100%" stopColor={back.glow1[2]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-g2`} cx="450" cy="350" r="870" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={back.glow2[0]} stopOpacity={isNight ? 0.46 : 0.52} />
          <stop offset="100%" stopColor={back.glow2[1]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-vig`} cx="1280" cy="720" r="1540" gradientUnits="userSpaceOnUse">
          <stop offset="54%" stopColor={back.vig[0]} stopOpacity="0" />
          <stop offset="100%" stopColor={back.vig[0]} stopOpacity={back.vig[1]} />
        </radialGradient>

        {ribbons.map((ribbon) => {
          const pal = isNight ? ribbon.night : ribbon.day;
          const i = ribbon.index;
          return (
            <g key={ribbon.id}>
              <linearGradient
                id={`${p}-bd${i}`}
                x1={ribbon.bodyGrad.x1}
                y1={ribbon.bodyGrad.y1}
                x2={ribbon.bodyGrad.x2}
                y2={ribbon.bodyGrad.y2}
                gradientUnits="userSpaceOnUse"
              >
                {pal.stops.map(([offset, color, opacity]) => (
                  <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
                ))}
              </linearGradient>
              <linearGradient id={`${p}-rm${i}`} x1="0" y1="0" x2="0" y2="1440" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={pal.rim[0]} stopOpacity={Math.round(pal.rim[1] * 25) / 100} />
                <stop offset="28%" stopColor={pal.rim[0]} stopOpacity={pal.rim[1]} />
                <stop offset="68%" stopColor={pal.rim[0]} stopOpacity={Math.round(pal.rim[1] * 85) / 100} />
                <stop offset="100%" stopColor={pal.rim[0]} stopOpacity={Math.round(pal.rim[1] * 22) / 100} />
              </linearGradient>
              <clipPath id={`${p}-cp${i}`}>
                <path d={ribbon.bodyD} />
              </clipPath>
            </g>
          );
        })}
      </defs>

      <rect width="2560" height="1440" fill={`url(#${p}-bg)`} />
      <rect width="2560" height="1440" fill={`url(#${p}-g2)`} />
      <rect className="ds-silk-glow" width="2560" height="1440" fill={`url(#${p}-g1)`} />

      {ribbons.map((ribbon) => {
        const pal = isNight ? ribbon.night : ribbon.day;
        const i = ribbon.index;
        return (
          <g key={ribbon.id} className="ds-silk-band" data-band={i}>
            <path
              d={ribbon.shadowCurveD}
              fill="none"
              stroke={pal.shadow[0]}
              strokeWidth={Math.round(ribbon.shadowW * 5.6) / 10}
              strokeOpacity={pal.shadow[1]}
              filter={`url(#${p}-shf)`}
            />
            <path d={ribbon.bodyD} fill={`url(#${p}-bd${i})`} />
            <g clipPath={`url(#${p}-cp${i})`}>
              <path
                d={ribbon.bevelCurveD}
                fill="none"
                stroke={pal.bevel[0]}
                strokeWidth={Math.round(ribbon.bevelW * 6.5) / 10}
                strokeOpacity={Math.round(pal.bevel[1] * 65) / 100}
                filter={`url(#${p}-bvf)`}
              />
            </g>
            <path
              d={ribbon.rimD}
              fill="none"
              stroke={`url(#${p}-rm${i})`}
              strokeWidth={ribbon.rimW}
              strokeLinecap="round"
            />
            {ribbon.shimmer && (
              <path
                className="ds-silk-glint"
                data-band={i}
                d={ribbon.rimD}
                fill="none"
                stroke={pal.rim[0]}
                strokeWidth={ribbon.rimW + 1.4}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}

      <rect width="2560" height="1440" fill={`url(#${p}-vig)`} />
    </svg>
  );
}

/** 「流光绸影（dusk）」纯矢量动态层：丝绸叠片随 GPU 合成器缓慢起伏流动，脊线流光轻盈游走。 */
export function DuskSilkScene({ animated = true }: { animated?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { night, play } = useSceneState(root, animated);
  const uid = useId().replace(/:/g, '');

  return (
    <div
      ref={root}
      className="ds-dusk-silk"
      data-night={night || undefined}
      data-play={play || undefined}
      aria-hidden="true"
    >
      <SilkVariantSvg variant="day" prefix={uid} ribbons={duskSilkRibbons} />
      <SilkVariantSvg variant="night" prefix={uid} ribbons={duskSilkRibbons} />
    </div>
  );
}
