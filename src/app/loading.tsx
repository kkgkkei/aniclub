export default function Loading() {
  return (
    <main id="main" className="mx-auto max-w-5xl px-4 py-6">
      <div className="h-11 w-40 animate-pulse rounded-2xl bg-white/10" />
      <div className="mt-4 grid grid-cols-7 gap-2">
        {Array.from({ length: 28 }, (_, index) => (
          <div key={index} className="h-11 animate-pulse rounded-2xl bg-white/5" />
        ))}
      </div>
      <div className="mt-6 aspect-[4/5] animate-pulse rounded-[28px] bg-white/5" />
    </main>
  );
}
