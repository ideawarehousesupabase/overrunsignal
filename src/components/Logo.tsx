export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className={`flex items-center gap-2 text-lg font-bold ${light ? 'text-white' : 'text-slate-900'}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="14" width="4" height="8" rx="1" fill={light ? '#94a3b8' : '#64748b'} />
        <rect x="10" y="9" width="4" height="13" rx="1" fill={light ? '#cbd5e1' : '#475569'} />
        <rect x="18" y="3" width="4" height="19" rx="1" fill="#f59e0b" />
      </svg>
      OverrunSignal
    </div>
  )
}
