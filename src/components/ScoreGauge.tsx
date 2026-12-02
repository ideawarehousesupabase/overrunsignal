import { scoreTone, TONE_HEX } from './ui'

// Semi-circular 0–100 gauge; the confidence band is drawn as a lighter arc.
const R = 80
const CX = 100
const CY = 96

function point(value: number): [number, number] {
  const angle = Math.PI * (1 - value / 100)
  return [CX + R * Math.cos(angle), CY - R * Math.sin(angle)]
}

function arc(from: number, to: number) {
  const [x1, y1] = point(from)
  const [x2, y2] = point(to)
  return `M ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2}`
}

export default function ScoreGauge({ score, band, size = 220 }: { score: number; band: [number, number]; size?: number }) {
  const color = TONE_HEX[scoreTone(score)]
  return (
    <svg viewBox="0 0 200 122" width={size} role="img" aria-label={`Overrun Exposure Score ${score} out of 100, confidence band ${band[0]} to ${band[1]}`}>
      <path d={arc(0, 100)} stroke="#e2e8f0" strokeWidth="16" fill="none" strokeLinecap="round" />
      <path d={arc(band[0], band[1])} stroke={color} strokeOpacity="0.25" strokeWidth="16" fill="none" />
      <path d={arc(0, Math.max(score, 0.5))} stroke={color} strokeWidth="6" fill="none" strokeLinecap="round" />
      <text x={CX} y={CY - 12} textAnchor="middle" fontSize="36" fontWeight="700" fill="#0f172a">{score}</text>
      <text x={CX} y={CY + 10} textAnchor="middle" fontSize="10" fill="#64748b">band {band[0]}–{band[1]}</text>
      <text x={CX - R} y={CY + 20} textAnchor="middle" fontSize="9" fill="#94a3b8">0</text>
      <text x={CX + R} y={CY + 20} textAnchor="middle" fontSize="9" fill="#94a3b8">100</text>
    </svg>
  )
}
