import { Link } from "react-router-dom";
import { logoSource } from "./StorePhoto";

/** The logo of the store, or its name. */
export function BrandLink({ settings, isInMiddle = false }: { settings: { storeName: string; logo: string; headerLogoEnabled: boolean; headerStoreNameEnabled: boolean }; isInMiddle?: boolean }) {
  const logo = settings.headerLogoEnabled ? settings.logo : "";
  return (
    <Link to="/" className={`flex min-h-11 min-w-0 items-center justify-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${isInMiddle ? "" : "lg:justify-start"}`}>
      {logo ? <img src={logoSource(logo)} alt={settings.storeName} className="max-h-11 max-w-[130px] shrink-0 object-contain sm:max-w-56 lg:max-h-12" /> : null}
      {/* Without a logo the name is the logo. A long one takes two lines instead of being cut off. */}
      {!logo || settings.headerStoreNameEnabled ? (
        <span className={`heading line-clamp-2 min-w-0 text-center text-[1.15rem] leading-[1.25] sm:text-xl sm:leading-[1.25] ${isInMiddle ? "lg:max-w-xl lg:text-[1.75rem] lg:leading-[1.35]" : "lg:max-w-60 lg:text-start lg:text-[1.375rem]"} ${logo ? "hidden sm:block" : ""}`}>{settings.storeName}</span>
      ) : null}
    </Link>
  );
}
