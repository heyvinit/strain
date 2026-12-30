'use client'

export const SPORTS = [
  { key: 'running',   label: 'Running',    icon: '🏃' },
  { key: 'hyrox',     label: 'Hyrox',      icon: '🏋️' },
  { key: 'hybrid',    label: 'Hybrid race', icon: '🔥' },
  { key: 'triathlon', label: 'Triathlon',  icon: '🏁' },
  { key: 'swimming',  label: 'Swimming',  icon: '🏊' },
  { key: 'ocr',       label: 'OCR',        icon: '💪' },
  { key: 'cycling',   label: 'Cycling',    icon: '🚴' },
  { key: 'other',     label: 'Other',      icon: '🏅' },
] as const

export type SportKey = typeof SPORTS[number]['key']

export const SPORT_DISTANCES: Record<SportKey, { label: string; value: string }[]> = {
  running:   [
    { label: 'Marathon', value: 'Marathon (42.2km)' },
    { label: 'Half', value: 'Half Marathon (21.1km)' },
    { label: '10K', value: '10K' },
    { label: '5K', value: '5K' },
    { label: 'Other', value: 'Other' },
  ],
  hyrox:     [
    { label: 'Singles', value: 'Singles' },
    { label: 'Doubles', value: 'Doubles' },
    { label: 'Pro', value: 'Pro' },
    { label: 'Relay', value: 'Relay' },
    { label: 'Other', value: 'Other' },
  ],
  hybrid: [
    { label: 'Singles', value: 'Singles' },
    { label: 'Doubles', value: 'Doubles' },
    { label: 'Relay', value: 'Relay' },
    { label: 'Other', value: 'Other' },
  ],
  triathlon: [
    { label: 'Full / Ironman', value: 'Full Ironman (140.6mi)' },
    { label: '70.3 / Half', value: 'Ironman 70.3' },
    { label: 'Olympic', value: 'Olympic Distance' },
    { label: 'Sprint', value: 'Sprint' },
    { label: 'Other', value: 'Other' },
  ],
  swimming: [
    { label: '2K', value: '2K' }, { label: '5K', value: '5K' },
    { label: '10K', value: '10K' }, { label: '20K', value: '20K' },
    { label: 'Other', value: 'Other' },
  ],
  ocr: [
    { label: '3K', value: '3K' },
    { label: '5K', value: '5K' },
    { label: '8-10K', value: '8-10K' },
    { label: '12-15K', value: '12-15K' },
    { label: '20K+', value: '20K+' },
    { label: 'Other', value: 'Other' },
  ],
  cycling: [
    { label: '50K', value: '50K' },
    { label: '100K', value: '100K' },
    { label: 'Gran Fondo', value: 'Gran Fondo' },
    { label: 'Century', value: 'Century (160km)' },
    { label: 'Other', value: 'Other' },
  ],
  other: [
    { label: 'Other', value: 'Other' },
  ],
}

// ─── Shared input helpers ──────────────────────────────────────────────────────

export function Field({
  label, value, onChange, placeholder = '', type = 'text', optional = false,
}: {
  label: string; value: string; onChange: (v: string) => void
  placeholder?: string; type?: string; optional?: boolean
}) {
  return (
    <label className="block">
      <span className="flex items-center gap-1 text-xs font-semibold mb-1.5" style={{ color: '#666' }}>
        {label}
        {optional && <span className="normal-case font-normal tracking-normal" style={{ color: '#666' }}>optional</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
        style={{ background: '#F5F5F5', color: '#111', border: '1px solid #EBEBEB' }}
      />
    </label>
  )
}

export function SportPicker({ value, onChange }: { value: SportKey; onChange: (s: SportKey) => void }) {
  return (
    <div>
      <label className="text-xs font-semibold block mb-1.5" style={{ color: '#666' }}>
        Sport / Event type
      </label>
      <div className="grid grid-cols-3 gap-2">
        {SPORTS.map(s => (
          <button
            key={s.key}
            type="button"
            onClick={() => onChange(s.key)}
            aria-pressed={value === s.key}
            className="flex flex-col items-center gap-1 py-3 rounded-2xl text-xs font-semibold transition-all"
            style={{
              background: value === s.key ? '#111' : '#F5F5F5',
              color: value === s.key ? 'white' : '#666',
              border: '1px solid',
              borderColor: value === s.key ? '#111' : '#EBEBEB',
            }}
          >
            <span className="text-base leading-none">{s.icon}</span>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function DistancePicker({ sport, value, customValue, onSelect, onCustom }: {
  sport: SportKey; value: string; customValue: string
  onSelect: (v: string) => void; onCustom: (v: string) => void
}) {
  const options = SPORT_DISTANCES[sport]
  return (
    <div>
      <label className="text-xs font-semibold block mb-1.5" style={{ color: '#666' }}>
        {sport === 'hyrox' || sport === 'hybrid' ? 'Format' : sport === 'triathlon' ? 'Distance / Format' : 'Distance'}
      </label>
      <div className="flex flex-wrap gap-2 mb-2">
        {options.map(d => (
          <button
            key={d.value}
            type="button"
            onClick={() => onSelect(d.value)}
            aria-pressed={value === d.value}
            className="min-h-11 px-4 rounded-xl text-sm font-semibold transition-all"
            style={{
              background: value === d.value ? '#111' : '#F5F5F5',
              color: value === d.value ? 'white' : '#666',
              border: '1px solid',
              borderColor: value === d.value ? '#111' : '#EBEBEB',
            }}
          >
            {d.label}
          </button>
        ))}
      </div>
      {value === 'Other' && (
        <input
          value={customValue}
          onChange={e => onCustom(e.target.value)}
          placeholder="e.g. 8K, 15K, 50K"
          className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
          style={{ background: '#F5F5F5', color: '#111', border: '1px solid #EBEBEB' }}
        />
      )}
    </div>
  )
}
