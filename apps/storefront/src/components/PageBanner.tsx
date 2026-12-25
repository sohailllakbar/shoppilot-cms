import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { WidePhoto } from "./StorePhoto";

/** The slim title band at the top of inner pages: title, breadcrumb, optional photo. */
export function PageBanner({
  title,
  current,
  parent,
  description,
  image,
  mobileImage,
  children
}: {
  title: ReactNode;
  /** Breadcrumb label for this page. Defaults to the title. */
  current?: ReactNode;
  parent?: { label: string; to: string } | null;
  description?: string;
  image?: string;
  /** Used on phones in place of `image`. */
  mobileImage?: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate overflow-hidden bg-[#0b0b0d] text-white">
      {image ? (
        <>
          {/* It lies under a dark layer, so a phone needs no sharper one. */}
          <WidePhoto src={image} phoneSrc={mobileImage} sizes="(max-width: 639px) 60vw, 100vw" alt="" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-slate-950/60" />
        </>
      ) : null}
      <div className={`mx-auto flex max-w-[1500px] flex-col items-center justify-center px-4 text-center sm:px-6 ${image ? "min-h-48 py-8 sm:min-h-64" : "py-7 sm:py-10"}`}>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-4xl">{title}</h1>
        <nav aria-label="Breadcrumb" className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-xs text-white/70 sm:text-sm">
          <Link to="/" className="py-1 hover:text-white">Home</Link>
          <span aria-hidden="true">/</span>
          {parent ? (
            <>
              <Link to={parent.to} className="py-1 hover:text-white">{parent.label}</Link>
              <span aria-hidden="true">/</span>
            </>
          ) : null}
          <span aria-current="page" className="text-white">{current ?? title}</span>
        </nav>
        {description ? <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-6 text-white/75">{description}</p> : null}
        {children}
      </div>
    </header>
  );
}
