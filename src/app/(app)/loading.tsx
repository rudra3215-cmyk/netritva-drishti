export default function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-80 animate-pulse rounded bg-panel-2" />
      <div className="grid grid-cols-5 gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-panel-2" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-lg bg-panel-2" />
    </div>
  );
}
