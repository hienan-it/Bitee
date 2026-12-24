/** A spinner with a short label, announced to screen readers while something loads. */
export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-8 text-gray-500">
      <span
        aria-hidden="true"
        className="size-8 animate-spin rounded-full border-4 border-gray-200 border-t-gray-600 motion-reduce:animate-none"
      />
      <p>{label}</p>
    </div>
  )
}
