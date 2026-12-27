import type { ReactNode } from "react";
import { useAnswer, type Category } from "../lib/storefront";
import { WidePhoto } from "./StorePhoto";

/** Sign in, create an account and new passwords: the form on one half, a photo of the store's own on the other. */
export function AuthFrame({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  const photo = useAnswer<{ items?: Category[] }>("/api/categories?page=1&limit=6&isActive=true")?.items?.find((category) => category.coverImage)?.coverImage;
  return (
    <div className={photo ? "lg:grid lg:min-h-[calc(100vh-var(--header-height,5rem))] lg:grid-cols-2" : ""}>
      <div className="flex items-center justify-center px-5 py-10 sm:py-16">
        <div className="w-full max-w-[420px]">
          <h1 className="heading text-[2rem] leading-tight sm:text-[2.5rem]">{title}</h1>
          {text ? <p className="mt-2 text-pretty text-[15px] leading-6 text-slate-600">{text}</p> : null}
          <div className="mt-7">{children}</div>
        </div>
      </div>
      {photo ? (
        <div className="relative hidden overflow-hidden bg-slate-100 lg:block">
          <WidePhoto src={photo} sizes="50vw" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_25%]" />
        </div>
      ) : null}
    </div>
  );
}
