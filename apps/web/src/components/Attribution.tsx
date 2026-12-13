interface AttributionProps {
  updatedAt?: string;
  isStale?: boolean;
}

export function Attribution({ updatedAt, isStale }: AttributionProps) {
  return (
    <footer className="rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 py-3 text-xs text-light-on-surface-variant">
      <p className="font-semibold text-light-on-surface">
        Sumber: MAGMA Indonesia, PVMBG
        {updatedAt ? ` · Diperbarui ${updatedAt}` : ""}
        {isStale ? " · Data Lama" : ""}
      </p>
      <p className="mt-0.5">PHANDU bukan kanal peringatan resmi PVMBG.</p>
    </footer>
  );
}
