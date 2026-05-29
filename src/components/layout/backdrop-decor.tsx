export function BackdropDecor() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute -top-40 left-1/2 size-[760px] -translate-x-1/2 rounded-full bg-primary/12 blur-3xl dark:bg-primary/20" />
      <div className="absolute right-[-10%] top-[40%] size-[480px] rounded-full bg-accent/40 blur-3xl dark:bg-primary/10" />
      <div className="absolute bottom-[-20%] left-[-8%] size-[420px] rounded-full bg-primary/8 blur-3xl dark:bg-primary/12" />
    </div>
  );
}
