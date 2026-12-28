import { t, tn } from "@shoppilot/shared";

const star = "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z";

export function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={t("{rating} out of 5 stars", { rating })} className="inline-flex">
      {[1, 2, 3, 4, 5].map((value) => (
        <svg key={value} aria-hidden="true" viewBox="0 0 24 24" className={`h-4 w-4 ${value <= Math.round(rating) ? "fill-amber-400" : "fill-slate-200"}`}><path d={star} /></svg>
      ))}
    </span>
  );
}

/** Five stars to tap. `name` keeps the stars of two products on one page apart. */
export function StarChoice({ label, name, value, onChange, isLabelHidden = false }: { label: string; name: string; value: number; onChange: (rating: number) => void; isLabelHidden?: boolean }) {
  return (
    <fieldset>
      <legend className={isLabelHidden ? "sr-only" : "mb-1 text-[15px] text-slate-950"}>{label}</legend>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((rating) => (
          <label key={rating} className="relative cursor-pointer rounded-control p-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-slate-950">
            <input type="radio" name={name} value={rating} checked={value === rating} onChange={() => onChange(rating)} className="sr-only" />
            <span className="sr-only">{tn(rating, "{n} star", "{n} stars")}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-8 w-8 ${rating <= value ? "fill-amber-400 text-amber-400" : "fill-none text-slate-500"}`} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d={star} /></svg>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
