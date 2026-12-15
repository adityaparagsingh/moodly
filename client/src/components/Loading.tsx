export function LoadingScreen({ message = 'Loading something cute...' }: { message?: string }) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 text-lavender-dark">
      <div className="text-5xl animate-bounce">🐱</div>
      <p className="font-semibold text-ink/70">{message}</p>
    </div>
  );
}
