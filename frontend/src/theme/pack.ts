export type Palette = { bg:string; text:string; accent:string }
export type ThemePack = {
  version: number; name:string; light:Palette; dark:Palette; step:number
  tone:'light'|'dark'; material:'glass'|'paper'; motion:'system'|'off'
  desktop?:string; mobile?:string
}

export const packBackdrop = (p:ThemePack, tone=p.tone) => {
  const {bg,accent} = p[tone]
  return p.material === 'glass'
    ? `radial-gradient(ellipse at 80% 35%, ${accent}88, transparent 50%), linear-gradient(130deg, ${bg} 35%, ${accent}38)`
    : `linear-gradient(115deg, ${bg} 40%, ${accent}24 40% 65%, ${accent}48 65% 80%, ${accent}65 80%)`
}
