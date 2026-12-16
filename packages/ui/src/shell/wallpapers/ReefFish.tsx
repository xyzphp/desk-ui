import type { AquariumSpecies as Species } from './aquarium';

// The snout is at (108,0), the peduncle at (-67,0). Heights vary independently of length.
export const anatomy: Record<Species, [number, number, number, string, string, string, string]> = {
  // half height, eye X/Y, dorsal, flank, belly, fin
  clownfish: [49, 79, -14, '#87331e', '#fa7021', '#ffbf6c', '#ed6a1d'],
  blue_tang: [59, 71, -20, '#152e66', '#236ade', '#70c0fa', '#ffda4c'],
  yellow_tang: [67, 69, -26, '#cd7e0e', '#ffe232', '#fff2a2', '#f4ce2e'],
  butterflyfish: [67, 65, -18, '#c56f19', '#ffe099', '#fffce1', '#efab34'],
  chromis: [38, 77, -12, '#0e6072', '#34cec8', '#d2f2e9', '#83d4cc'],
  cardinalfish: [33, 79, -9, '#72223a', '#d84a40', '#ffcbac', '#ff9890'],
  damselfish: [46, 76, -15, '#132365', '#3064df', '#6794f8', '#ffca28'],
  yellow_goby: [24, 81, -16, '#ae7124', '#efbf42', '#fff4ae', '#ffcc4f'],
  wrasse: [29, 80, -10, '#14495f', '#47ba99', '#cbf2c0', '#3cacaf'],
  anthias_pink: [37, 80, -10, '#ac3049', '#fb6886', '#ffcea5', '#fc894f'],
};

export const gillColor = '#082736';
export const jawColor = '#331727';
const round = 'M-70 -9 C-34 -14 -25 -49 25 -50 Q81 -53 104 -7 L108 0 Q101 16 71 31 C23 62 -16 34 -42 16 L-70 9Z';
const disk = 'M-70 -8 C-35 -13 -38 -55 14 -59 Q57 -65 81 -25 Q93 -4 108 0 Q107 6 95 7 C63 18 46 59 6 48 C-38 39 -34 12 -70 8Z';
const spindle = 'M-70 -10 C-33 -13 31 -71 89 -24 Q102 -15 108 0 Q100 9 86 20 C30 63 -38 12 -70 9Z';
const tang = 'M-70 -8 Q-51 -10 -24 -35 C3 -58 52 -62 78 -31 L108 0 Q94 5 79 23 C21 60 -17 26 -40 15 L-70 8Z';
const goby = 'M-70 -9 Q3 -17 60 -41 Q76 -56 88 -33 L108 0 C72 72 18 26 -70 10Z';
const longnose = 'M-70 -10 C-38 -17 -36 -53 5 -54 Q53 -56 73 -23 Q81 -7 108 0 L107 4 Q84 3 66 26 C1 85 -35 25 -70 7Z';
const fork = 'M6 -6 Q-18 -16 -57 -43 Q-36 -10 -36 0 Q-36 11 -57 43 Q-24 15 6 6Z';
const fan = 'M6 -7 C-17 -10 -32 -36 -45 -31 C-62 -25 -62 22 -47 30 C-34 37 -13 10 6 7Z';
const patterns: Partial<Record<Species, string>> = {
  clownfish: 'M52 -56 Q37 -34 41 -12 T54 51 M-12 -45 Q-1 -17 -14 -7 T-13 38 M-56 -20 Q-49 0 -57 18',
  butterflyfish: 'M51 -64 Q73 -27 69 26 M-8 -65 Q19 -35 13 53 M-41 -39 Q-16 0 -30 40',
  cardinalfish: 'M-71 -1 Q10 -18 108 -6 M-60 4 Q15 7 82 16',
  wrasse: 'M-70 -2 Q12 -35 82 -12 T108 -2 M-57 2 Q-20 -8 29 1 T95 5 M-31 13 Q0 8 29 20 T85 15',
};

function Markings({ type }: { type: Species }) {
  if (type === 'blue_tang') return <g>
    <path fill="#101f46" d="M-77 -13 Q-40 -7 -26 -46 L10 -56 Q44 -48 80 -17 C13 -41 38 22 -67 12Z" />
    <path fill="#3b83e8" d="M-32 -14 C-14 -39 24 -37 19 -23 C14 -10 -35 -1 -32 -14" />
    <path fill="#ffdc53" d="M-76 -10 L-43 1 L-76 10Z" />
  </g>;
  if (type === 'damselfish') return <path fill="#ffcd31" d="M-75 -24 L-38 -20 Q-23 1 -42 25 H-75Z" />;
  if (type === 'yellow_tang') return <path fill="#fffbcf" d="M-60 0 Q-47 -4 -39 1 L-55 3Z" />;
  if (type === 'yellow_goby') return <g fill="#a3edfa" opacity=".85">
    {Array.from({ length: 33 }, (_, i) => <ellipse key={i} cx={-39 + i % 11 * 12} cy={Math.floor(i / 11) * 18 - 23 + 5 * Math.sin(i)} rx={3} ry={4} />)}
  </g>;
  if (type === 'anthias_pink') return <path fill="#ffb451" d="M-56 -10 Q50 -31 107 -7 L91 -60 H-40Z" />;
  const d = patterns[type];
  if (!d) return null;
  const bands = type === 'clownfish' || type === 'butterflyfish';
  return <g fill="none">
    {bands && <path d={d} stroke="#192536" strokeWidth={type === 'clownfish' ? 25 : 14} />}
    <path d={d} stroke={type === 'wrasse' ? '#ee6081' : '#fff9e2'} strokeWidth={type === 'clownfish' ? 18 : 4} />
  </g>;
}

function FishArt({ type, prefix }: { type: Species; prefix: string }) {
  const [h, ex, ey, back, flank, belly, fin] = anatomy[type];
  const diskShape = type === 'yellow_tang' || type === 'butterflyfish';
  const outline: Partial<Record<Species, string>> = { blue_tang: tang, yellow_goby: goby, butterflyfish: longnose };
  const shape = outline[type] ?? (diskShape ? disk : h >= 46 ? round : spindle);
  const tail = ['clownfish', 'yellow_goby', 'wrasse'].includes(type) ? fan :
    diskShape || type === 'blue_tang' ? 'M4 -7 Q-18 -14 -48 -32 Q-44 1 -48 32 Q-18 14 4 7Z' : fork;
  const fins = diskShape ? 'M-61 -6 C-50 -61 -12 -82 38 -50 L17 -17Z M-58 6 Q-39 69 20 48 L2 20Z' :
    'M-63 -8 Q-59 -46 -20 -40 Q12 -80 60 -36 L10 -15Z M-53 9 Q-40 52 -10 26 L4 12Z';
  const edge = type === 'clownfish' || type === 'blue_tang' ? '#132639' : fin;
  const id = `${prefix}-${type}`;
  const iris = type === 'cardinalfish' ? 1.04 : type === 'yellow_goby' ? .68 : .81;
  const skin = `url(#${id}-skin)`;
  const membrane = `url(#${id}-membrane)`;
  return <>
    <linearGradient id={`${id}-skin`} x2="0" y2="1">
      <stop stopColor={back} /><stop offset=".19" stopColor={flank} /><stop offset=".54" stopColor={flank} />
      <stop offset=".88" stopColor={belly} /><stop offset="1" stopColor={back} />
    </linearGradient>
    <linearGradient id={`${id}-membrane`} x2="1" y2=".4">
      <stop stopColor={belly} /><stop offset=".42" stopColor={fin} /><stop offset="1" stopColor={back} />
    </linearGradient>
    <clipPath id={`${id}-tail-cut`}><path d={tail} /></clipPath>
    <g id={`${id}-tail`}>
      <path d={tail} fill={membrane} stroke={edge} strokeWidth={type === 'clownfish' ? 4 : 1.5} />
      <g clipPath={`url(#${id}-tail-cut)`}>
        {Array.from({ length: 17 }, (_, i) => <path key={i} d={`M2 0 L-60 ${i * 6 - 48}`} stroke="#fff5d6" strokeOpacity=".36" strokeWidth=".85" />)}
      </g>
    </g>
    <clipPath id={`${id}-cut`}><path d={shape} /></clipPath>
    <clipPath id={`${id}-fins-cut`}><path d={fins} /></clipPath>
    <g id={`${id}-body`}>
      <g transform={`scale(1 ${h / 50})`}>
        <path d={fins} fill={membrane} stroke={edge} strokeWidth="2" />
        <g clipPath={`url(#${id}-fins-cut)`} stroke={belly} strokeOpacity=".33">
          {Array.from({ length: 15 }, (_, i) => {
            const x = -45 + i * 5.2;
            return <path key={i} d={`M${x + 11} -17 L${x} -70`} />;
          })}
        </g>
        <path d="M25 24 Q24 47 -9 64 Q-1 47 0 24Z" fill={membrane} />
        <path d={shape} fill={skin} />
        <g clipPath={`url(#${id}-cut)`}>
          <Markings type={type} />
          <path d={shape} fill={`url(#${prefix}-volume)`} />
          <path d="M-60 -5 C-16 -34 35 -48 89 -16 Q2 -56 -60 -5" fill="#efffff" opacity=".28" />
          <path d="M-51 9 Q34 22 86 8 Q46 54 -51 9" fill={belly} opacity=".18" />
          <path d={shape} fill={`url(#${prefix}-scales)`} opacity=".16" />
          <path d="M-45 -10 Q31 -60 87 -19 Q22 -41 -45 -10" fill="#e0fdff" opacity=".16" />
          <path d="M-58 -2 Q9 -17 66 -5" fill="none" stroke="#edffff" strokeOpacity=".23" />
        </g>
      </g>
      <use href={`#${prefix}-eye`} transform={`translate(${ex} ${ey}) scale(${iris})`} />
      <path d="M96 3 Q100 1 108 0" fill="none" stroke="#481e23" strokeOpacity=".72" strokeWidth="1.5" />
    </g>
    <g id={`${id}-fin`}>
      <path d="M0 0 C-14 -9 -38 1 -45 17 Q-35 35 -15 23 Q1 13 0 0" fill={membrane} stroke={edge} strokeOpacity=".72" strokeWidth="2" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M-1 1 Q-16 ${i} ${-37 + i * 3} ${8 + i * 3}`} fill="none" stroke="#fffadc" strokeOpacity=".34" />)}
    </g>
    <g id={`${id}-front`}>
      <path d={`M0 ${-h} Q39 ${-h/5} 16 ${h*.69} Q0 ${h*1.22} -16 ${h*.69} Q-39 ${-h/5} 0 ${-h}`} fill={skin} />
      {type === 'clownfish' && <path d="M-20 -21 Q0 -44 20 -21 Q0 -66 -20 -21" fill="#f8f4e6" />}
      <ellipse rx="21" ry={h * .79} fill={`url(#${prefix}-volume)`} />
      <use href={`#${prefix}-eye`} transform={`translate(-22 ${ey}) scale(.64 .89)`} />
      <use href={`#${prefix}-eye`} transform={`translate(22 ${ey}) scale(.64 .89)`} />
      <path d="M-7 4 Q0 3 7 4" fill="none" stroke="#582f32" strokeWidth="2" />
      <path d="M-20 6 Q-38 5 -51 19 Q-37 28 -20 14 M20 6 Q38 5 51 19 Q37 28 20 14" fill={membrane} />
    </g>
  </>;
}

export function FishDefinitions({ prefix, species }: { prefix: string; species: readonly Species[] }) {
  return <defs>
    <radialGradient id={`${prefix}-volume`} cx=".54" cy=".34" r=".66">
      <stop stopColor="#e1fcff" stopOpacity=".26" /><stop offset=".45" stopColor="#0a546a" stopOpacity="0" />
      <stop offset=".87" stopColor="#002446" stopOpacity=".35" /><stop offset="1" stopColor="#001b36" stopOpacity=".6" />
    </radialGradient>
    <pattern id={`${prefix}-scales`} width="9" height="8" patternUnits="userSpaceOnUse">
      <path d="M1 0 Q6 2 1 4 Q6 6 1 8 M6 -2 Q11 0 6 2 Q11 4 6 6 Q11 8 6 10" fill="none" stroke="#ceffff" strokeWidth=".48" />
    </pattern>
    <g id={`${prefix}-eye`}>
      <circle r="10.3" fill="none" stroke="#fff3b2" strokeWidth=".9" strokeOpacity=".43" />
      <circle r="9.4" fill="#142530" opacity=".62" />
      <circle r="8" fill="#ffc35b" /><circle r="6.7" fill="#05192b" />
      <ellipse cx="2.2" cy="-2.9" rx="2.45" ry="1.9" fill="#ebffff" />
      <circle cx="-2.5" cy="4" r=".95" fill="#8fc7d6" />
    </g>
    {species.map((type) => <FishArt key={type} type={type} prefix={prefix} />)}
  </defs>;
}

export function ReefFish({ prefix, type }: { prefix: string; type: Species }) {
  const id = `${prefix}-${type}`;
  const h = anatomy[type][0];
  return <g data-fish={type}>
    <g data-side="">
      <use data-tail="" href={`#${id}-tail`} transform="translate(-67 0)" />
      <use href={`#${id}-body`} />
      <path data-gill="" d={`M59 ${-h * .3} Q43 1 64 ${h * .56}`} stroke={gillColor} strokeOpacity=".45" strokeWidth="2" fill="none" />
      <use data-fin="" href={`#${id}-fin`} transform="translate(46 3)" />
      <path data-jaw="" fill={jawColor} stroke={anatomy[type][5]} strokeWidth="1.3" />
    </g>
    <use data-front="" href={`#${id}-front`} display="none" />
  </g>;
}

// Cache layer handles once. The physics loop moves existing SVG nodes without re-rendering React per frame.
export function bindFish(node: SVGGElement) {
  const part = (name: string) => node.querySelector<SVGElement>(`[data-${name}]`)!;
  const side = part('side');
  const front = part('front');
  const tail = part('tail');
  const gill = part('gill');
  const fin = part('fin');
  const jaw = part('jaw');
  let previousHeading: number | undefined;
  let previousOpen: number | undefined;
  return (x: number, y: number, size: number, pitch: number, heading: number, beat: number, breath: number, open: number) => {
    node.setAttribute('transform', `translate(${x} ${y}) rotate(${pitch * 180 / Math.PI}) scale(${size})`);
    // Keep one solid silhouette throughout the turn. Cross-fading exposes fish swimming behind it.
    const aspect = Math.abs(heading);
    const facingCamera = aspect < 0.24;
    if (heading !== previousHeading) {
      if (previousHeading === undefined || facingCamera !== (Math.abs(previousHeading) < 0.24)) {
        side.setAttribute('display', facingCamera ? 'none' : 'inline');
        front.setAttribute('display', facingCamera ? 'inline' : 'none');
      }
      if (facingCamera) {
        front.setAttribute('transform', `translate(${heading * 20} 0) scale(${1 + aspect * .55} 1)`);
      } else {
        side.setAttribute('transform', `scale(${Math.sign(heading) * (.13 + .87 * aspect)} 1)`);
      }
      previousHeading = heading;
    }
    if (facingCamera) return;
    const sweep = Math.sin(beat * Math.PI * 2);
    const flap = Math.sin(beat * Math.PI * 2 - 1.2);
    tail.setAttribute('transform', `translate(-67 0) rotate(${sweep * 9}) scale(${1 - sweep * sweep * .34} 1)`);
    fin.setAttribute('transform', `translate(46 3) rotate(${flap * 15}) scale(${.8 + .2 * flap} ${.76 - .2 * flap})`);
    gill.setAttribute('transform', `translate(${-open * 3 + Math.sin(breath * 4) * 1.6} 0)`);
    if (open !== previousOpen) {
      if (open) jaw.setAttribute('d', `M97 3 Q106 ${-open * 4} 109 0 Q111 ${open * 6} 106 ${open * 8} Q101 ${open * 7} 97 3Z`);
      else jaw.removeAttribute('d');
      previousOpen = open;
    }
  };
}
