import { t } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { WidePhoto } from "./StorePhoto";

/** The top of an inner page: where you are, the title and, when the owner has one, a wide photo. */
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
  const crumb = image ? "text-white/85 hover:text-white" : "text-slate-600 hover:text-slate-950";
  const where = (
    <nav aria-label={t("Breadcrumb")} className="text-xs sm:text-[13px]">
      <ol className={`flex flex-wrap items-center gap-x-2 ${image ? "" : "justify-center"}`}>
        <li><Link to="/" className={`inline-block py-1 ${crumb}`}>{t("Home")}</Link></li>
        {parent ? (
          <li className="flex items-center gap-x-2">
            <span aria-hidden="true" className="opacity-60">/</span>
            <Link to={parent.to} className={`inline-block py-1 ${crumb}`}>{parent.label}</Link>
          </li>
        ) : null}
        <li className="flex min-w-0 items-center gap-x-2">
          <span aria-hidden="true" className="opacity-60">/</span>
          <span aria-current="page" className="min-w-0 truncate">{current ?? title}</span>
        </li>
      </ol>
    </nav>
  );

  if (!image) {
    return (
      <header className="bg-page text-slate-950">
        <div className="mx-auto flex max-w-[1500px] flex-col items-center px-4 pb-5 pt-5 text-center sm:px-6 sm:pb-8 sm:pt-8 lg:px-10">
          {where}
          <h1 className="heading mt-1.5 text-[1.75rem] leading-tight sm:mt-2 sm:text-[2.5rem]">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-balance text-[15px] leading-6 text-slate-600">{description}</p> : null}
          {children}
        </div>
      </header>
    );
  }

  return (
    <header className="relative isolate overflow-hidden bg-slate-800 text-white">
      {/* Behind words and a shade, two dots per point are enough for a phone. */}
      <WidePhoto src={image} phoneSrc={mobileImage} sizes="(max-width: 639px) 75vw, 100vw" alt="" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_25%]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/30 to-black/10" />
      <div className="mx-auto flex min-h-[13.5rem] max-w-[1500px] flex-col justify-end px-4 pb-5 pt-12 sm:min-h-[20rem] sm:px-6 sm:pb-8 lg:min-h-[24rem] lg:px-10 lg:pb-10">
        {where}
        <h1 className="heading mt-1 max-w-3xl text-[2rem] leading-tight sm:mt-2 sm:text-5xl">{title}</h1>
        {description ? <p className="mt-2 line-clamp-3 max-w-xl text-[15px] leading-6 text-white/90 sm:text-base">{description}</p> : null}
        {children}
      </div>
    </header>
  );
}
