export function FormSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-28 animate-pulse rounded bg-muted" />
          <div className="h-11 animate-pulse rounded-xl bg-muted" />
        </div>
      ))}
    </div>
  );
}
