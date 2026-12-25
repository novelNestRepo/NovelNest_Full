export default function PageLoader({ label = "Finding your page..." }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-5 min-h-64 text-muted-foreground">
      <div className="nest-loader" aria-hidden>
        <i />
        <i />
      </div>
      {label}
    </div>
  );
}
