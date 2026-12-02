// Lectura en vivo del estado de la tira (la rellena Choreography en cada frame)
export default function HeatState({ className = "", big = false }: { className?: string; big?: boolean }) {
  return (
    <div data-heat-state className={className} aria-live="polite">
      <div className="statebar mb-3"><i /><i /><i /></div>
      <div className="flex items-baseline gap-3">
        <span data-frac className={big ? "display text-5xl text-mute" : "text-sm text-mute"}>0/3</span>
        <span data-label className={big ? "display text-6xl md:text-7xl" : "display text-3xl"}>EN FRÍO</span>
      </div>
    </div>
  );
}
