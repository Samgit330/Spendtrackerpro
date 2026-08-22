/**
 * Auth shell. Landing-page surface, so it gets the full treatment:
 * asymmetric split (form left / photographic panel right), real imagery
 * (picsum seed, grayscale to hold the single-accent palette), no fake
 * screenshots, no decorative strips.
 */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-[1fr_1.1fr]">
      {/* Form column */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-10 flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-base font-bold text-stone-950">
              L
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Ledgerline</span>
          </div>

          <h1 className="text-3xl font-semibold leading-tight tracking-tight">{title}</h1>
          <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-muted">{subtitle}</p>

          <div className="mt-8">{children}</div>

          <p className="mt-6 text-sm text-muted">{footer}</p>
        </div>
      </div>

      {/* Photographic column */}
      <div className="relative hidden overflow-hidden lg:block">
        <img
          src="https://picsum.photos/seed/ledgerline-desk/1400/1800?grayscale"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-stone-950/40" />
        <p className="absolute bottom-10 left-10 max-w-sm text-2xl font-medium leading-snug tracking-tight text-stone-50">
          Every rupee accounted for,
          <br />
          without the spreadsheet ache.
        </p>
      </div>
    </div>
  );
}
