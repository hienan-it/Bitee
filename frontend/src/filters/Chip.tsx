/** A toggle button for one filter value; `aria-pressed` tells screen readers its state. */
export function Chip({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={
        'min-h-11 rounded-full border px-4 text-sm ' +
        (selected ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white text-gray-800')
      }
    >
      {label}
    </button>
  )
}
