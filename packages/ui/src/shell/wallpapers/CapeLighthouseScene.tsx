import { useId, useRef } from 'react';
import {
  lighthouseCloudBanks,
  lighthouseClouds,
  lighthouseCrescentMoon,
  lighthouseGlints,
  lighthouseRipples,
  lighthouseStars,
  lighthouseTrees,
  lighthouseWaves,
} from './lighthouseData';
import { useSceneState } from './useSceneState';

/*
 * 「海角灯塔」纯矢量动态壁纸层：与静态 SVG 共享同一套几何路径。
 * 仅动画 transform / opacity（云层漂移、灯塔光束缓扫、海浪轻涌、水光闪烁、海鸥滑翔、繁星微闪），
 * 随 [data-theme="dark"] 平滑过渡，在减弱动态或页面隐藏时自动暂停。
 */

const HORIZON = 892;
const RAIL_X = [1248, 1258, 1269, 1280, 1291, 1302, 1312] as const;
/* 6 animated soaring seagulls: [x, y, scale, flightTrackIndex] */
const FLYING_BIRDS: readonly (readonly [number, number, number, number])[] = [
  [1045, 385, 1.05, 0],
  [1120, 342, 0.85, 1],
  [1455, 405, 0.92, 2],
  [1535, 438, 0.72, 3],
  [860, 325, 0.78, 4],
  [1710, 360, 0.82, 5],
];

interface Palette {
  sky: readonly [string, string, string, string];
  orbHalo: readonly [string, string];
  orbDisc: string;
  cloudTop: string;
  cloudMid: string;
  cloudBot: string;
  farCliff: readonly [string, string];
  sea: readonly [string, string, string, string];
  waveCols: readonly (readonly [string, string])[];
  waveCrest: string;
  glint: string;
  reflCol: string;
  ripple: string;
  foam: string;
  rockDeep: string;
  rockDark: string;
  rockMid: string;
  rockLit: string;
  rockWarm: string;
  grassDark: string;
  grassMid: string;
  grassLit: string;
  treeDark: string;
  treeLit: string;
  towerWhiteLit: string;
  towerWhiteMid: string;
  towerWhiteDark: string;
  towerRedLit: string;
  towerRedMid: string;
  towerRedDark: string;
  roofLit: string;
  roofDark: string;
  cottageWallLit: string;
  cottageWallDark: string;
  iron: string;
  lanternCore: string;
  beamColor: string;
  winGlow: string;
  bird: string;
  sail: string;
  vig: readonly [string, number];
}

const palettes: Record<'day' | 'night', Palette> = {
  day: {
    sky: ['#1b569e', '#3e86c7', '#86bee0', '#f5cfa6'],
    orbHalo: ['#fff6df', '#ffd194'],
    orbDisc: '#fff8e8',
    cloudTop: '#fff7ec',
    cloudMid: '#f0dfd5',
    cloudBot: '#b6cee6',
    farCliff: ['#5585b0', '#739ec4'],
    sea: ['#4a9bc7', '#2979ab', '#1a5a8c', '#103c66'],
    waveCols: [
      ['#59acd4', '#388bbf'],
      ['#4396c4', '#2672a6'],
      ['#2e7fb3', '#1b5a8f'],
      ['#1e679c', '#134675'],
      ['#135082', '#0c335c'],
    ],
    waveCrest: '#dff4ff',
    glint: '#fff3d6',
    reflCol: '#ffe6bd',
    ripple: '#b8e3fa',
    foam: '#f5fbff',
    rockDeep: '#3e4c63',
    rockDark: '#55647a',
    rockMid: '#8a828c',
    rockLit: '#c9a185',
    rockWarm: '#e6c2a1',
    grassDark: '#2a6652',
    grassMid: '#438c67',
    grassLit: '#79b578',
    treeDark: '#1d4d42',
    treeLit: '#327058',
    towerWhiteLit: '#fffaf2',
    towerWhiteMid: '#e8e0d8',
    towerWhiteDark: '#99abc2',
    towerRedLit: '#e85b4d',
    towerRedMid: '#cc423b',
    towerRedDark: '#822f3a',
    roofLit: '#db5046',
    roofDark: '#852e38',
    cottageWallLit: '#fdf4e8',
    cottageWallDark: '#b3bfd1',
    iron: '#203145',
    lanternCore: '#fff6cf',
    beamColor: '#fff5d6',
    winGlow: '#ffcf6e',
    bird: '#2c547d',
    sail: '#fff7eb',
    vig: ['#0f2847', 0.16],
  },
  night: {
    sky: ['#040a1c', '#091938', '#112f57', '#1d4870'],
    orbHalo: ['#a8d8ff', '#3270ad'],
    orbDisc: '#f0f8ff',
    cloudTop: '#315882',
    cloudMid: '#1c3961',
    cloudBot: '#0d203d',
    farCliff: ['#0a1b36', '#112c4f'],
    sea: ['#113559', '#0a2342', '#061730', '#030d1f'],
    waveCols: [
      ['#143d63', '#0c2847'],
      ['#0f3154', '#081f3a'],
      ['#0b2644', '#06162d'],
      ['#071c36', '#041022'],
      ['#041226', '#020a18'],
    ],
    waveCrest: '#63b0db',
    glint: '#ffd98c',
    reflCol: '#ffbe66',
    ripple: '#4b8cb8',
    foam: '#88c2e3',
    rockDeep: '#070f1d',
    rockDark: '#0f1c30',
    rockMid: '#1c304a',
    rockLit: '#324e6e',
    rockWarm: '#4c6c8c',
    grassDark: '#0a2029',
    grassMid: '#133740',
    grassLit: '#24585c',
    treeDark: '#06151f',
    treeLit: '#102c38',
    towerWhiteLit: '#b5d4eb',
    towerWhiteMid: '#5c7c9e',
    towerWhiteDark: '#182840',
    towerRedLit: '#cf5a53',
    towerRedMid: '#80303d',
    towerRedDark: '#2b1426',
    roofLit: '#b84b47',
    roofDark: '#331729',
    cottageWallLit: '#7d9ebd',
    cottageWallDark: '#1b2b42',
    iron: '#07101f',
    lanternCore: '#fff7d4',
    beamColor: '#ffe08a',
    winGlow: '#ffba42',
    bird: '#1a3659',
    sail: '#5e82a6',
    vig: ['#020612', 0.44],
  },
};

function LighthouseVariantSvg({ variant, prefix }: { variant: 'day' | 'night'; prefix: string }) {
  const isNight = variant === 'night';
  const P = palettes[variant];
  const p = `${prefix}-${variant}`;

  return (
    <svg
      className="ds-lh-svg"
      data-kind={variant}
      viewBox="0 0 2560 1440"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <filter id={`${p}-soft`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id={`${p}-refl`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6 2" />
        </filter>
        <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2={HORIZON} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.sky[0]} />
          <stop offset="44%" stopColor={P.sky[1]} />
          <stop offset="78%" stopColor={P.sky[2]} />
          <stop offset="100%" stopColor={P.sky[3]} />
        </linearGradient>
        <radialGradient id={`${p}-orb`} cx="1395" cy="295" r="360" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.orbHalo[0]} stopOpacity={isNight ? 0.38 : 0.78} />
          <stop offset="34%" stopColor={P.orbHalo[1]} stopOpacity={isNight ? 0.18 : 0.36} />
          <stop offset="100%" stopColor={P.orbHalo[1]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${p}-cb`} x1="0" y1="585" x2="0" y2="810" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.cloudTop} />
          <stop offset="56%" stopColor={P.cloudMid} />
          <stop offset="100%" stopColor={P.cloudBot} />
        </linearGradient>
        <linearGradient id={`${p}-cw`} x1="0" y1="180" x2="0" y2="440" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.cloudTop} />
          <stop offset="100%" stopColor={P.cloudBot} stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={`${p}-sea`} x1="0" y1={HORIZON} x2="0" y2="1440" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.sea[0]} />
          <stop offset="28%" stopColor={P.sea[1]} />
          <stop offset="68%" stopColor={P.sea[2]} />
          <stop offset="100%" stopColor={P.sea[3]} />
        </linearGradient>
        <radialGradient id={`${p}-rc`} cx="0.5" cy="0.22" r="0.48" fx="0.5" fy="0.06">
          <stop offset="0%" stopColor={P.reflCol} stopOpacity={isNight ? 0.34 : 0.42} />
          <stop offset="48%" stopColor={P.reflCol} stopOpacity={isNight ? 0.14 : 0.16} />
          <stop offset="100%" stopColor={P.reflCol} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${p}-tww`} x1="1244" y1="0" x2="1316" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.towerWhiteDark} />
          <stop offset="36%" stopColor={P.towerWhiteMid} />
          <stop offset="72%" stopColor={P.towerWhiteLit} />
          <stop offset="100%" stopColor={P.towerWhiteMid} />
        </linearGradient>
        <linearGradient id={`${p}-twr`} x1="1244" y1="0" x2="1316" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.towerRedDark} />
          <stop offset="36%" stopColor={P.towerRedMid} />
          <stop offset="72%" stopColor={P.towerRedLit} />
          <stop offset="100%" stopColor={P.towerRedMid} />
        </linearGradient>
        <linearGradient id={`${p}-bl`} x1="1280" y1="488" x2="220" y2="395" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.beamColor} stopOpacity="0.62" />
          <stop offset="28%" stopColor={P.beamColor} stopOpacity="0.30" />
          <stop offset="72%" stopColor={P.beamColor} stopOpacity="0.08" />
          <stop offset="100%" stopColor={P.beamColor} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${p}-br`} x1="1280" y1="488" x2="2360" y2="275" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={P.beamColor} stopOpacity="0.66" />
          <stop offset="30%" stopColor={P.beamColor} stopOpacity="0.32" />
          <stop offset="74%" stopColor={P.beamColor} stopOpacity="0.09" />
          <stop offset="100%" stopColor={P.beamColor} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${p}-lg`} cx="1280" cy="488" r="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffbe0" stopOpacity={isNight ? 0.96 : 0.42} />
          <stop offset="24%" stopColor="#ffd978" stopOpacity={isNight ? 0.56 : 0.16} />
          <stop offset="60%" stopColor="#ffb84d" stopOpacity={isNight ? 0.16 : 0.04} />
          <stop offset="100%" stopColor="#ffaa33" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-hg`} cx="1320" cy={HORIZON} r="940" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isNight ? '#3c85b8' : '#ffe3bd'} stopOpacity={isNight ? 0.24 : 0.52} />
          <stop offset="100%" stopColor={isNight ? '#112f57' : '#f5cfa6'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-vig`} cx="1280" cy="720" r="1540" gradientUnits="userSpaceOnUse">
          <stop offset="56%" stopColor={P.vig[0]} stopOpacity="0" />
          <stop offset="100%" stopColor={P.vig[0]} stopOpacity={P.vig[1]} />
        </radialGradient>
        <clipPath id={`${p}-twc`}>
          <path d="M1259,514 L1301,514 L1315,758 L1245,758 Z" />
        </clipPath>
        <clipPath id={`${p}-cbc0`}>
          <rect x="-320" y="540" width="3200" height="212" />
        </clipPath>
        <clipPath id={`${p}-cbc1`}>
          <rect x="-320" y="540" width="3200" height="214" />
        </clipPath>
        <clipPath id={`${p}-cbc2`}>
          <rect x="-320" y="640" width="3200" height="176" />
        </clipPath>
        {P.waveCols.map(([c0, c1], idx) => (
          <linearGradient
            key={idx}
            id={`${p}-wv${idx}`}
            x1="0"
            y1={HORIZON + idx * 105}
            x2="0"
            y2="1440"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={c0} />
            <stop offset="100%" stopColor={c1} />
          </linearGradient>
        ))}
      </defs>

      <rect width="2560" height={HORIZON + 2} fill={`url(#${p}-sky)`} />
      <rect width="2560" height={HORIZON + 2} fill={`url(#${p}-hg)`} />
      <rect className="ds-lh-orb-halo" width="2560" height={HORIZON + 2} fill={`url(#${p}-orb)`} />

      {isNight && (
        <g>
          {lighthouseStars.map(([x, y, r, op, tw], idx) => (
            <circle
              key={idx}
              className={tw ? 'ds-lh-star' : undefined}
              data-tw={tw || undefined}
              cx={x}
              cy={y}
              r={r}
              fill="#edf6ff"
              opacity={op}
            />
          ))}
          <line
            className="ds-lh-meteor"
            x1="1760"
            y1="115"
            x2="1615"
            y2="205"
            stroke="#f5fbff"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}

      {!isNight ? (
        <circle cx="1395" cy="295" r="36" fill={P.orbDisc} />
      ) : (
        <path d={lighthouseCrescentMoon} fill={P.orbDisc} />
      )}

      {/* Drifting coastal clouds */}
      {lighthouseClouds.map((cloud, idx) => (
        <path
          key={idx}
          className="ds-lh-wisp"
          data-group={idx % 3}
          d={cloud.d}
          fill={`url(#${p}-cw)`}
          opacity={isNight ? cloud.opNight : cloud.opDay}
        />
      ))}
      {lighthouseCloudBanks.map((bank, idx) => (
        <g
          key={idx}
          clipPath={`url(#${p}-cbc${idx})`}
          fill={`url(#${p}-cb)`}
          opacity={isNight ? bank.opNight : bank.opDay}
        >
          <g className="ds-lh-bank" data-group={bank.group}>
            {bank.domes.map(([cx, cy, rx, ry], dIdx) => (
              <ellipse key={dIdx} cx={cx} cy={cy} rx={rx} ry={ry} />
            ))}
          </g>
        </g>
      ))}

      {/* Distant headlands */}
      <path d="M-40,896 L-40,840 Q175,808 365,836 Q525,860 700,896 Z" fill={P.farCliff[0]} opacity="0.60" />
      <path d="M1900,896 Q2070,852 2245,826 Q2415,804 2600,836 L2600,896 Z" fill={P.farCliff[1]} opacity="0.58" />

      {/* Rotating 3D Perspective Golden Lighthouse Beams (Night) */}
      {isNight && (
        <g className="ds-lh-beams">
          <polygon points="1280,488 180,295 140,480" fill={`url(#${p}-bl)`} />
          <polygon points="1280,488 2380,175 2430,388" fill={`url(#${p}-br)`} />
          <polygon points="1280,488 320,348 298,426" fill={`url(#${p}-bl)`} opacity="0.56" />
          <polygon points="1280,488 2240,242 2266,330" fill={`url(#${p}-br)`} opacity="0.60" />
        </g>
      )}

      {/* Layered Ocean Swells & Reflections */}
      <rect x="0" y={HORIZON} width="2560" height={1440 - HORIZON} fill={`url(#${p}-sea)`} />
      {lighthouseWaves.map((wv, idx) => (
        <g key={idx} className="ds-lh-wave" data-wave={idx}>
          <path d={wv.fill} fill={`url(#${p}-wv${idx})`} />
          <path
            d={wv.crest}
            fill="none"
            stroke={P.waveCrest}
            strokeWidth={Math.round((1.1 + idx * 0.35) * 10) / 10}
            strokeOpacity={Math.round((0.12 + idx * 0.03) * 100) / 100}
          />
        </g>
      ))}
      <ellipse cx="1338" cy="1175" rx="255" ry="295" fill={`url(#${p}-rc)`} />
      <g opacity={isNight ? 0.24 : 0.2} filter={`url(#${p}-refl)`}>
        <path d="M1030,896 L1084,948 L1176,974 L1280,982 L1392,974 L1484,944 L1540,896 Z" fill={P.rockDeep} />
        <polygon points="1250,978 1310,978 1296,1152 1264,1152" fill={P.towerRedDark} />
        <polygon points="1316,978 1380,978 1372,1022 1320,1022" fill={P.rockDeep} />
      </g>
      <g>
        {lighthouseRipples.map(([x, y, w, h, op], idx) => (
          <rect key={idx} x={x} y={y} width={w} height={h} rx={h * 0.5} fill={P.ripple} opacity={op} />
        ))}
      </g>
      <g>
        {lighthouseGlints.map(([x, y, w, h, op, grp], idx) => (
          <rect
            key={idx}
            className="ds-lh-glint"
            data-group={grp}
            x={x}
            y={y}
            width={w}
            height={h}
            rx={h * 0.5}
            fill={P.glint}
            opacity={op}
          />
        ))}
      </g>
      <g className="ds-lh-foam">
        <ellipse cx="1284" cy="901" rx="284" ry="8" fill={P.foam} opacity={isNight ? 0.32 : 0.68} />
        <ellipse
          cx="1284"
          cy="906"
          rx="322"
          ry="5.5"
          fill="none"
          stroke={P.foam}
          strokeWidth="2.2"
          strokeOpacity={isNight ? 0.22 : 0.44}
        />
        <ellipse cx="1002" cy="898" rx="46" ry="3.8" fill={P.foam} opacity={isNight ? 0.26 : 0.54} />
        <ellipse cx="1568" cy="898" rx="44" ry="3.8" fill={P.foam} opacity={isNight ? 0.26 : 0.54} />
      </g>

      {/* Distant Sailboat */}
      <g className="ds-lh-boat" opacity={isNight ? 0.42 : 0.85}>
        <polygon points="1848,889 1868,889 1864,895 1852,895" fill={P.iron} />
        <polygon points="1858,860 1858,887 1871,887" fill={P.sail} />
        <polygon points="1856,866 1856,887 1848,887" fill={P.sail} opacity="0.78" />
      </g>

      {/* Centered Hero Rocky Island + Keeper's Cottage + Iconic Lighthouse */}
      <g>
        <path d="M968,898 L992,866 L1018,874 L1036,898 Z" fill={P.rockDark} />
        <path d="M1002,870 L1018,874 L1036,898 L1010,898 Z" fill={P.rockLit} />
        <path d="M1536,898 L1556,864 L1584,874 L1602,898 Z" fill={P.rockWarm} />
        <path d="M1536,898 L1556,864 L1562,898 Z" fill={P.rockDark} />
        <path
          d="M1014,900 L1060,836 L1110,784 L1178,754 L1280,744 L1386,750 L1460,780 L1516,838 L1556,900 Z"
          fill={P.rockDeep}
        />
        <path d="M1060,836 L1110,784 L1178,754 L1206,900 L1078,900 Z" fill={P.rockDark} />
        <path d="M1110,784 L1178,754 L1164,846 L1096,884 Z" fill={P.rockMid} opacity="0.72" />
        <path d="M1178,754 L1280,744 L1264,900 L1206,900 Z" fill={P.rockDeep} />
        <path d="M1214,752 L1272,746 L1246,854 L1206,842 Z" fill={P.rockDark} opacity="0.85" />
        <path d="M1280,744 L1386,750 L1432,900 L1264,900 Z" fill={P.rockLit} />
        <path d="M1386,750 L1460,780 L1516,838 L1556,900 L1432,900 Z" fill={P.rockWarm} />
        <path d="M1320,748 L1386,750 L1418,838 L1348,864 Z" fill={P.rockWarm} opacity="0.62" />
        <path d="M1276,826 L1342,814 L1374,900 L1264,900 Z" fill={P.rockMid} opacity="0.52" />

        <path
          d="M1096,792 Q1168,740 1280,736 Q1392,738 1472,784 Q1436,808 1368,796 Q1296,812 1226,796 Q1154,808 1096,792 Z"
          fill={P.grassDark}
        />
        <path
          d="M1136,776 Q1204,740 1286,736 Q1380,738 1450,776 Q1404,790 1344,782 Q1278,794 1210,782 Q1168,788 1136,776 Z"
          fill={P.grassMid}
        />
        <path
          d="M1254,738 Q1338,736 1428,768 Q1380,776 1326,770 Q1282,774 1254,738 Z"
          fill={P.grassLit}
        />
        <path
          d="M1274,756 Q1286,774 1262,794 Q1242,812 1262,844 Q1276,866 1258,898 L1278,898 Q1294,864 1278,838 Q1260,812 1280,794 Q1302,774 1288,756 Z"
          fill={P.rockWarm}
          opacity="0.64"
        />
        <rect x="1264" y="794" width="16" height="3" rx="1" fill={P.rockDark} opacity="0.45" />
        <rect x="1256" y="818" width="16" height="3" rx="1" fill={P.rockDark} opacity="0.45" />
        <rect x="1262" y="844" width="16" height="3" rx="1" fill={P.rockDark} opacity="0.45" />

        {lighthouseTrees.map((tr, idx) => (
          <path key={idx} d={tr.d} fill={tr.lit ? P.treeLit : P.treeDark} />
        ))}

        <polygon points="1316,716 1368,716 1368,756 1316,756" fill={P.cottageWallDark} />
        <polygon points="1340,716 1384,716 1384,756 1340,756" fill={P.cottageWallLit} />
        <polygon points="1308,718 1340,694 1392,718" fill={P.roofDark} />
        <polygon points="1340,694 1392,718 1362,718" fill={P.roofLit} />
        <rect x="1370" y="694" width="8" height="16" fill={P.iron} />
        <rect x="1352" y="728" width="12" height="14" rx="1.5" fill={P.winGlow} />
        <rect x="1369" y="728" width="10" height="14" rx="1.5" fill={P.winGlow} opacity="0.9" />
        {isNight && <circle cx="1362" cy="735" r="26" fill={P.winGlow} opacity="0.28" filter={`url(#${p}-soft)`} />}

        <path d="M1238,756 L1322,756 L1328,768 L1232,768 Z" fill={P.iron} />
        <g clipPath={`url(#${p}-twc)`}>
          <rect x="1240" y="514" width="80" height="248" fill={`url(#${p}-tww)`} />
          <rect x="1240" y="544" width="80" height="44" fill={`url(#${p}-twr)`} />
          <rect x="1240" y="632" width="80" height="48" fill={`url(#${p}-twr)`} />
          <rect x="1240" y="724" width="80" height="36" fill={`url(#${p}-twr)`} />
        </g>
        <line
          x1="1300"
          y1="516"
          x2="1313"
          y2="756"
          stroke="#ffffff"
          strokeOpacity={isNight ? 0.24 : 0.48}
          strokeWidth="2"
        />
        <path d="M1273,756 L1273,736 A7,7 0 0 1 1287,736 L1287,756 Z" fill={P.iron} />
        <rect x="1276" y="688" width="8" height="14" rx="4" fill={isNight ? P.winGlow : P.iron} />
        <rect x="1276" y="600" width="8" height="14" rx="4" fill={isNight ? P.winGlow : P.iron} />

        <polygon points="1248,514 1312,514 1304,524 1256,524" fill={P.iron} opacity="0.65" />
        <rect x="1245" y="508" width="70" height="8" rx="2" fill={P.iron} />
        <line x1="1247" y1="496" x2="1313" y2="496" stroke={P.iron} strokeWidth="2.6" />
        {RAIL_X.map((rx) => (
          <line key={rx} x1={rx} y1="496" x2={rx} y2="510" stroke={P.iron} strokeWidth="2.2" />
        ))}

        <circle className="ds-lh-beacon" cx="1280" cy="488" r="135" fill={`url(#${p}-lg)`} />
        <rect x="1260" y="468" width="40" height="40" fill={P.lanternCore} />
        <circle cx="1280" cy="488" r="13" fill="#ffffff" opacity={isNight ? 0.96 : 0.72} />
        <line x1="1260" y1="468" x2="1260" y2="508" stroke={P.iron} strokeWidth="2.6" />
        <line x1="1273" y1="468" x2="1273" y2="508" stroke={P.iron} strokeWidth="1.8" />
        <line x1="1287" y1="468" x2="1287" y2="508" stroke={P.iron} strokeWidth="1.8" />
        <line x1="1300" y1="468" x2="1300" y2="508" stroke={P.iron} strokeWidth="2.6" />
        <line x1="1260" y1="488" x2="1300" y2="488" stroke={P.iron} strokeWidth="1.6" />

        <path d="M1255,470 Q1280,438 1305,470 Z" fill={P.roofDark} />
        <path d="M1280,444 Q1296,454 1305,470 L1280,470 Z" fill={P.roofLit} />
        <circle cx="1280" cy="442" r="4.5" fill={P.roofLit} />
        <line x1="1280" y1="440" x2="1280" y2="422" stroke={P.iron} strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {!isNight && (
        <g fill="none" stroke={P.bird} strokeLinecap="round" strokeLinejoin="round">
          {FLYING_BIRDS.map(([bx, by, scale, idx]) => (
            <g key={idx} transform={`translate(${bx} ${by}) scale(${scale})`}>
              <g className="ds-lh-bird-fly" data-bird={idx}>
                <g className="ds-lh-bird-wing" data-bird={idx}>
                  <path d="M-26,0 Q-13,-13 0,-2 Q13,-13 26,0" strokeWidth="2.8" />
                </g>
              </g>
            </g>
          ))}
        </g>
      )}

      <rect width="2560" height="1440" fill={`url(#${p}-vig)`} />
    </svg>
  );
}

/** 「海角灯塔」纯矢量动态壁纸层：灯塔光束缓扫、云雾与海浪轻盈流动。 */
export function CapeLighthouseScene({ animated = true }: { animated?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { night, play } = useSceneState(root, animated);
  const uid = useId().replace(/:/g, '');

  return (
    <div
      ref={root}
      className="ds-lighthouse"
      data-night={night || undefined}
      data-play={play || undefined}
      aria-hidden="true"
    >
      <LighthouseVariantSvg variant="day" prefix={uid} />
      <LighthouseVariantSvg variant="night" prefix={uid} />
    </div>
  );
}
