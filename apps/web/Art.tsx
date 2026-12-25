const letters: Record<string, number[]> = {
  B: [30, 17, 17, 30, 17, 17, 30],
  D: [30, 17, 17, 17, 17, 17, 30],
  P: [30, 17, 17, 30, 16, 16, 16],
  T: [31, 4, 4, 4, 4, 4, 4],
  a: [0, 0, 14, 1, 15, 17, 15],
  b: [16, 16, 30, 17, 17, 17, 30],
  c: [0, 0, 15, 16, 16, 16, 15],
  d: [1, 1, 15, 17, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 15],
  i: [4, 0, 12, 4, 4, 4, 14],
  k: [16, 16, 18, 20, 24, 20, 18],
  l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 21, 21],
  n: [0, 0, 30, 17, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14],
  p: [0, 0, 30, 17, 17, 30, 16, 16],
  r: [0, 0, 23, 24, 16, 16, 16],
  t: [4, 4, 31, 4, 4, 4, 3],
  v: [0, 0, 17, 17, 17, 10, 4],
  y: [0, 0, 17, 17, 17, 15, 1, 14],
}
export function PixelText({ text }: { text: string }) {
  let x = 0,
    path = ''
  for (const c of text) {
    const shift = 'ilt'.includes(c) ? 1 : 0
    letters[c]?.forEach((r, y) => {
      for (let i = 0; i < 5; i++)
        if (r & (16 >> i)) path += 'M' + (x + i - shift) + ' ' + y + 'h1.14v1.08h-1.14z'
    })
    x += c === ' ' ? 4 : 6 - shift
  }
  return (
    <svg role="img" aria-label={text} viewBox={'0 0 ' + x + ' 8'}>
      <path d={path} fill="currentColor" />
    </svg>
  )
}

// A small pixel scene built on a 160 × 84 grid.
const sparks = [
  [10, 39],
  [57, 12],
  [124, 9],
  [150, 45],
  [142, 66],
  [29, 19],
  [77, 24],
  [14, 65],
  [104, 76],
  [68, 69],
]
export function Workshop() {
  return (
    <svg className="station" viewBox="0 0 160 84" aria-hidden shapeRendering="crispEdges">
      <defs>
        <pattern width="4" height="4" id="vents" patternUnits="userSpaceOnUse">
          <path d="M0 0h2v2H0" fill="#111a1d" />
        </pattern>
        <pattern width="5" height="3" id="keys" patternUnits="userSpaceOnUse">
          <path d="M0 0h4v2H0" fill="#758282" />
        </pattern>
        <linearGradient id="screen" x2="0" y2="1">
          <stop stopColor="#133e32" />
          <stop offset="1" stopColor="#0a201d" />
        </linearGradient>
      </defs>
      {sparks.map(([x, y], i) => (
        <path
          key={x}
          transform={'translate(' + x + ' ' + y + ') scale(' + (i % 3 === 0 ? 1 : 0.6) + ')'}
          fill={i % 2 ? '#fcaf38' : '#76ecad'}
          d="M-2 0h2v-2h1v2h2v1h-2v2H0V1h-2z"
        />
      ))}
      <path fill="#05090a" d="M20 60h126v5h-10v4h-25v2H74v6H31v-4H15v-6h5z" />
      <g fill="none" strokeWidth="2">
        <path stroke="#4d5a59" d="M33 53H20v4H9v5h19m89-17h23v6h12v8h-18v4h-9" />
        <path stroke="#d98021" d="M105 59v6h16v2h5v5h-6v2H93v-2h-7v-8H65" />
        <path stroke="#faba48" strokeWidth="1" d="M105 59v6h16v2h5v5h-6v2H93v-2h-7v-8H65" />
      </g>
      <path fill="#0a1013" d="M79 15h48v3h5v3h4v41h-6v4H80z" />
      <path fill="#69827e" d="M80 14h43v2h5v2h4v2H87v-2h-4v-2h-3z" />
      <path fill="#39494c" d="M87 16h36v1h4v1H91v-1h-4z" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={'translate(0 ' + i * 15 + ')'}>
          <path fill="#344449" d="M124 16h4v2h4v2h3v12h-3v-1h-4v-2h-4z" />
          <path fill="#516267" d="M124 16h4v2h4v2h3v2h-5v-2h-3v-2h-3z" />
          <path fill="#152124" d="M128 22h1v6h-1zm2 1h1v6h-1zm2 1h1v6h-1z" />
          <path fill="#586d70" d="M80 15h44v14H80z" />
          <path fill="#93ada8" d="M80 15h44v1H81v12h-1z" />
          <path fill="#10191d" d="M82 17h40v10H82z" />
          <path fill="url(#vents)" d="M84 18h20v8H84z" />
          <path fill="#354345" d="M85 19h16v1H85zm0 3h16v1H85zm0 3h16v1H85z" />
          <path fill="#63ed95" d="M107 20h2v2h-2zm4 0h2v2h-2z" />
          <path fill={i === 1 ? '#ffaf29' : '#73f8a0'} d="M116 20h4v2h-4z" />
          <path fill="#305c48" d="M107 24h6v1h-6zm9 0h4v1h-4z" />
          <path fill="#232f34" d="M80 28h44v2H80z" />
        </g>
      ))}
      <path fill="#0a0f11" d="M29 27h44v2h6v3h4v4h3v24h-3v4H27V30h2z" />
      <path fill="#435359" d="M31 28h42v2h5v3h4v3h2v22h-3v3H71V33H31z" />
      <path fill="#7d9290" d="M31 28h42v2h5v2H35v-2h-4z" />
      <path fill="#1b282c" d="M75 38h2v12h-2zm4 2h2v11h-2z" />
      <path fill="#8fa19c" d="M30 29h40v2h3v28h-3v3H30v-2h-2V31h2z" />
      <path fill="#536769" d="M29 32h42v28H29z" />
      <path fill="#28393d" d="M31 33h38v22H31z" />
      <path fill="#061312" d="M34 34h31v1h2v16h-2v2H34v-2h-2V36h2z" />
      <path fill="url(#screen)" d="M35 35h29v2h2v13h-2v2H35v-1h-2V37h2z" />
      <path
        fill="#6dff9d"
        d="M40 38h3v2h3v2h3v3h-3v2h-3v2h-3v-3h3v-2h2v-1h-2v-2h-3zm11 8h9v3h-9z"
      />
      <path fill="#1d3033" d="M32 57h12v1H32zm30-1h6v3h-6z" />
      <path fill="#ffaf24" d="M63 57h4v1h-4z" />
      <path fill="#617474" d="M32 63h37v2h5v2h4v5H25v-5h4v-2h3z" />
      <path fill="#354549" d="M25 70h53v3H25z" />
      <path fill="#bac6b9" d="M31 64h39v1H31zm-5 5h50v1H26z" />
      <path fill="#2b383a" d="M31 65h39v2h4v2H28v-2h3z" />
      <path fill="url(#keys)" d="M31 65h39v2h4v2H28v-2h3z" />
      <path fill="#97a9a3" d="M43 68h15v1H43z" />
      <path fill="#f4a52e" d="M67 67h6v2h-6z" />
    </svg>
  )
}
