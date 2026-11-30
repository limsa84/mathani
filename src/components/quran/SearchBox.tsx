export function SearchBox({ defaultValue = "", autoFocus = false, size = "md" }: { defaultValue?: string; autoFocus?: boolean; size?: "md" | "lg" }) {
  return (
    <form action="/explorer/recherche" method="get" role="search" className="flex w-full gap-2">
      <label htmlFor="q" className="sr-only">Rechercher un mot, une racine, un verset</label>
      <input
        id="q"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder="Un mot (رحمة), une racine (ر ح م ou rHm), un verset (2:255), une sourate (Maryam)…"
        className={`input flex-1 ${size === "lg" ? "!py-3 !text-base" : ""}`}
        autoComplete="off"
        dir="auto"
      />
      <button className="btn btn-primary" type="submit">Rechercher</button>
    </form>
  );
}
