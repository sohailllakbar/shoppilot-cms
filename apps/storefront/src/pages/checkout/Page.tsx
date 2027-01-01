import { inSentence, isGiftCode, type PayToAccount, returnsSummary, shopCountry, t, tMessage, wearsEastern } from "@shoppilot/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AddressFields } from "../../components/AddressFields";
import { type AddressBook, emptyReceiver, isSentTo, plainForm, readAddresses, receiverOf } from "../../lib/address";
import { notifyCartUpdated } from "../../lib/bagEvents";
import { EmptyNote } from "../../components/EmptyNote";
import { LineIcon, type LineIconName } from "../../components/LineIcon";
import { OrderItems } from "../../components/OrderItems";
import { CheckoutPaused } from "../../components/StoreClosed";
import { Notice, TextField } from "../../components/TextField";
import { forgetShopper, getShopperToken, isExpiredShopper } from "../../lib/bag";
import { keepCard, keptCard } from "../../lib/giftCard";
import { formatMoney, getCustomerToken, paymentOptions, requestStorefrontApi, setStorefrontStorageItem, StorefrontApiError, useStoreCurrency, useStoreStatus } from "../../lib/storefront";
import { trackMoment } from "../../lib/tracking";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { SavedAddressText } from "../account/Addresses";
import { emptyDetails, finishDetails, keepTyped, readDetails } from "./details";
import { Gift, giftOf, type GiftSettings } from "./Gift";
import { Codes, EditBagLink, leftToPay, SummaryTotals, type CheckoutItem, type CheckoutSummary } from "./OrderSummary";

type CheckoutOrder = {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: CheckoutItem[];
  deliveryFee: number;
  taxTotal?: number;
  couponCode?: string | null;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
};

type CheckoutSettings = GiftSettings & {
  /** The shop may write once about a bag that was left here. */
  bagRemindersEnabled?: boolean;
  hasGiftCards?: boolean;
  cashOnDeliveryEnabled?: boolean;
  bankTransferEnabled?: boolean;
  bankTransferDetails?: string;
  payTo?: PayToAccount[];
};

const emptySummary: CheckoutSummary = {
  items: [],
  subtotal: 0,
  deliveryFee: 0,
  discount: 0,
  couponCode: null,
  totalAmount: 0,
  cityNeeded: false,
  tax: { lines: [], byCity: false, byPayment: false },
  delivery: { cityNeeded: false, cashOnDelivery: true, estimatedDays: "", problem: "", cities: [] }
};

/** Who orders, once both are complete: a first order can cost less. */
const contactOf = ({ customerEmail, customerPhone }: { customerEmail: string; customerPhone: string }) =>
  /^\S+@\S+\.\S+$/.test(customerEmail.trim()) && customerPhone.replace(/\D/g, "").length >= 7 ? { customerEmail: customerEmail.trim(), customerPhone: customerPhone.trim() } : {};

type UsedCodes = { coupon: string; cards: string[] };
const noCodes: UsedCodes = { coupon: "", cards: [] };

/** One box takes discount codes and gift cards: a second discount code replaces the first, a second card comes on top. */
const withCode = (codes: UsedCodes, typed: string): UsedCodes => {
  const code = typed.trim().toUpperCase();
  if (!code) return codes;
  return isGiftCode(code) ? { ...codes, cards: [...codes.cards.filter((card) => card !== code), code] } : { ...codes, coupon: code };
};
const sentCodes = ({ coupon, cards }: UsedCodes) => ({ couponCode: coupon || undefined, giftCodes: cards.length ? cards : undefined });

const trackedLines = (items: Array<{ product: string; name: string; price: number; quantity: number }>) => items.map(({ product, name, price, quantity }) => ({ id: product, name, price, quantity }));

export default function CheckoutPage() {
  useDocumentMeta({ title: t("Checkout"), noindex: true });
  const navigate = useNavigate();
  useStoreCurrency(); // re-render once the store currency has loaded
  const storeStatus = useStoreStatus();
  const [token, setToken] = useState("");
  const [summary, setSummary] = useState<CheckoutSummary>(emptySummary);
  // Until the first answer nothing is known about the bag, so the page may not call it empty or show Rs 0.
  const [hasSummary, setHasSummary] = useState(false);
  const [settings, setSettings] = useState<CheckoutSettings | null>(null);
  const [typedCode, setTypedCode] = useState("");
  const [codeProblem, setCodeProblem] = useState("");
  const [form, setForm] = useState({ ...emptyDetails, paymentMethod: "cash_on_delivery" });
  const [remember, setRemember] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [signedInAs, setSignedInAs] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  /** What the store found wrong with which field. */
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [refusals, setRefusals] = useState(0);
  const [book, setBook] = useState<AddressBook | null>(null);
  /** One of the addresses in the account, or "" for the one that is typed here. */
  const [chosen, setChosen] = useState("");
  const formBox = useRef<HTMLFormElement>(null);
  /** The shopper was faster than the addresses of the account. What they typed stays. */
  const hasTypedAddress = useRef(false);

  const city = form.city.trim();
  const countries = summary.delivery.countries ?? [];
  const home = countries[0] ?? "";
  /** Empty for the shop's own, and for one that it has stopped sending to: then there is a new choice to make. */
  const country = isSentTo(countries, form.country) && form.country !== home ? form.country : "";
  const methods = paymentOptions(settings).filter((method) => method.value !== "cash_on_delivery" || summary.delivery.cashOnDelivery);
  const paymentMethod = methods.some((method) => method.value === form.paymentMethod) ? form.paymentMethod : methods[0]?.value ?? "";

  /** Gift cards pay for all of it. */
  const isCovered = Boolean(summary.credits?.length) && leftToPay(summary) === 0;

  const latestRequest = useRef(0);
  const hasReportedStart = useRef(false);
  // The codes in the total on screen, and the ones the shopper asked for last. The city's total may be
  // asked for while a code is still on its way, so it has to carry the same codes.
  const appliedCodes = useRef(noCodes);
  const wantedCodes = useRef(noCodes);
  const refusedCode = useRef("");

  /** Says whether the total on screen now has these codes in it. */
  const loadSummary = async (authToken: string, codes = wantedCodes.current): Promise<boolean> => {
    const request = ++latestRequest.current;
    wantedCodes.current = codes;
    setIsLoading(true);
    setError("");
    setCodeProblem("");
    try {
      const response = await requestStorefrontApi<CheckoutSummary>("/api/checkout/summary", {
        method: "POST",
        body: JSON.stringify({
          ...sentCodes(codes),
          gift: giftOf(form, settings),
          ...contactOf(form),
          country: country || undefined,
          region: form.region.trim() || undefined,
          city: form.city.trim() || undefined,
          paymentMethod: paymentMethod || undefined
        })
      }, authToken);
      // A slow answer for the previous city must not replace the newer one.
      if (request !== latestRequest.current) return false;
      setSummary(response.data ?? emptySummary);
      setHasSummary(Boolean(response.data));
      if (response.data && !hasReportedStart.current) {
        hasReportedStart.current = true;
        trackMoment({ kind: "checkout", lines: trackedLines(response.data.items) });
      }
      appliedCodes.current = { coupon: codes.coupon, cards: response.data?.credits?.map(({ code }) => code) ?? [] };
      wantedCodes.current = appliedCodes.current;
      return true;
    } catch (summaryError) {
      if (request !== latestRequest.current) return false;
      if (isExpiredShopper(summaryError)) {
        forgetShopper();
        setToken("");
        return false;
      }
      const reason = summaryError instanceof Error ? summaryError.message : t("We could not work out the total. Please try again.");
      const applied = appliedCodes.current;
      const isRefused = summaryError instanceof StorefrontApiError && summaryError.status > 0 && summaryError.status < 500;
      // A new code was refused and not the bag, or a gift card has paid for something else meanwhile. The city and payment still need their total.
      const others = JSON.stringify(codes) !== JSON.stringify(applied) ? applied : isRefused && codes.cards.length ? { ...codes, cards: [] } : null;
      const isFine = others ? await loadSummary(authToken, others) : false;
      if (request + (others ? 1 : 0) !== latestRequest.current) return false;
      if (isFine) setCodeProblem(reason);
      else setError(reason);
      // Whatever was already shown stays: a rejected code or a dropped connection must not make the bag look empty.
      return false;
    } finally {
      if (request === latestRequest.current) setIsLoading(false);
    }
  };

  const loadCheckoutSettings = async () => {
    try {
      const response = await requestStorefrontApi<{ settings: CheckoutSettings }>("/api/settings");
      const loadedSettings = response.data?.settings ?? null;
      setSettings(loadedSettings);
      const methods = paymentOptions(loadedSettings);
      setForm((current) => {
        if (methods.some((method) => method.value === current.paymentMethod)) return current;
        return { ...current, paymentMethod: methods[0]?.value ?? "" };
      });
    } catch {
      setSettings({ cashOnDeliveryEnabled: true, bankTransferEnabled: false });
      setForm((current) => ({ ...current, paymentMethod: current.paymentMethod || "cash_on_delivery" }));
    }
  };

  useEffect(() => {
    const storedToken = getShopperToken();
    setToken(storedToken);
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    const { details, isRemembered } = readDetails();
    setForm((current) => ({ ...current, ...details }));
    setRemember(isRemembered);
    void loadCheckoutSettings();
    // The gift card whose link the shopper has opened.
    void loadSummary(storedToken, withCode(noCodes, keptCard()));
    if (!getCustomerToken()) return;
    // An account is where a signed-in shopper looks for an address, not this device.
    setRemember(true);
    void readAddresses()
      .then((loaded) => {
        setBook(loaded);
        if (hasTypedAddress.current) return;
        const typed = details.shippingAddress.trim();
        const usable = loaded.addresses.filter((each) => isSentTo(loaded.countries, each.country));
        const address = typed ? usable.find(({ street, city: place }) => street === typed && place === details.city.trim()) : usable[0];
        if (!address) return;
        setChosen(address.id);
        setForm((current) => ({ ...current, ...receiverOf(address) }));
      })
      .catch(() => undefined);
    // Signed-in customers should not have to retype who they are.
    void requestStorefrontApi<{ user?: { name?: string; email?: string; phone?: string } }>("/api/auth/me", undefined, storedToken)
      .then((response) => {
        const user = response.data?.user;
        if (!user) return;
        setSignedInAs(user.email ?? "");
        setForm((current) => ({
          ...current,
          customerName: current.customerName || user.name || "",
          customerEmail: current.customerEmail || user.email || "",
          customerPhone: current.customerPhone || user.phone || ""
        }));
      })
      .catch(() => undefined);
  }, []);

  const { paymentMethod: _chosen, ...typedDetails } = form;
  const typedKey = JSON.stringify(typedDetails);
  useEffect(() => {
    if (typedKey !== JSON.stringify(emptyDetails)) keepTyped(typedDetails);
  }, [typedKey]);

  useEffect(() => {
    if (refusals) formBox.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [refusals]);

  const loadFailed = Boolean(token) && !hasSummary && !isLoading;
  const loadAgain = () => {
    if (!settings) void loadCheckoutSettings();
    void loadSummary(token);
  };
  useEffect(() => {
    if (!loadFailed) return;
    window.addEventListener("online", loadAgain);
    return () => window.removeEventListener("online", loadAgain);
  });

  const feeDependsOnCity = summary.delivery.cities.length > 0;
  // Only the choices that change the total are sent again, and only when they really changed.
  const priceKey = `${country}|${feeDependsOnCity || summary.tax.byCity ? city : ""}${summary.tax.byRegion && form.region ? `/${form.region}` : ""}|${summary.tax.byPayment ? paymentMethod : ""}|${giftOf(form, settings)?.wrap ? "wrap" : ""}|${summary.firstOrder ? Object.values(contactOf(form)).join() : ""}`;
  const pricedKey = useRef("||||");
  useEffect(() => {
    if (!token || priceKey === pricedKey.current) return;
    const timer = window.setTimeout(() => {
      pricedKey.current = priceKey;
      void loadSummary(token);
      // A country is chosen in one go, a city is typed. The fields of the address wait for the answer.
    }, country === pricedKey.current.split("|")[0] ? 500 : 0);
    return () => window.clearTimeout(timer);
  }, [priceKey, token]);

  // The page says under the phone number that this happens.
  const contactKey = settings?.bagRemindersEnabled && hasSummary && form.customerPhone.replace(/\D/g, "").length >= 10 ? JSON.stringify([form.customerName.trim(), form.customerPhone.trim(), /^\S+@\S+\.\S+$/.test(form.customerEmail.trim()) ? form.customerEmail.trim() : ""]) : "";
  useEffect(() => {
    if (!token || !contactKey) return;
    const timer = window.setTimeout(() => {
      const [customerName, customerPhone, customerEmail] = JSON.parse(contactKey) as string[];
      // Only a help for the shop: when it fails, the shopper has lost nothing.
      void requestStorefrontApi("/api/cart/contact", { method: "POST", body: JSON.stringify({ customerName, customerPhone, customerEmail }) }, token).catch(() => undefined);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [contactKey, token]);

  const submitCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    if (!paymentMethod && !isCovered) {
      setError(t("Please choose an available payment method."));
      return;
    }
    setIsSaving(true);
    setError("");
    // A code the shopper already knows is refused stays in its box, but must not stop the order.
    const codes = typedCode === refusedCode.current ? appliedCodes.current : withCode(appliedCodes.current, typedCode);
    try {
      const response = await requestStorefrontApi<{ order: CheckoutOrder }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          country,
          city,
          keepAddress: Boolean(book) && !chosen && remember,
          // With nothing left to pay, the store does not look at it.
          paymentMethod: paymentMethod || "cash_on_delivery",
          ...sentCodes(codes),
          gift: giftOf(form, settings),
          // The server refuses the order if this is no longer the total, so nobody pays a price they did not see.
          expectedTotal: summary.totalAmount,
          expectedToPay: leftToPay(summary)
        })
      }, token);
      const order = response.data?.order;
      if (order) {
        setStorefrontStorageItem("shoppilot_last_order", JSON.stringify(order));
        finishDetails(typedDetails, remember && !getCustomerToken());
        keepCard("");
        // Here and not on the thank-you page, which people open again.
        trackMoment({ kind: "order", lines: trackedLines(order.items), orderId: order._id, total: order.totalAmount, delivery: order.deliveryFee, tax: order.taxTotal ?? 0, coupon: order.couponCode });
      }
      notifyCartUpdated();
      navigate(`/order-success${order?._id ? `?order=${order._id}` : ""}`);
    } catch (checkoutError) {
      if (checkoutError instanceof StorefrontApiError && checkoutError.status === 409 && (await loadSummary(token, codes))) setTypedCode("");
      if (isExpiredShopper(checkoutError)) {
        forgetShopper();
        setToken("");
        return;
      }
      const fields = checkoutError instanceof StorefrontApiError ? checkoutError.fields : {};
      setProblems(fields);
      setRefusals((count) => count + 1);
      // A mistake has to stand under a field that can be seen. There it is enough, and it goes when it is corrected.
      const isInAddress = Object.keys(fields).some((field) => field in emptyReceiver);
      if (isInAddress) setChosen("");
      if (!isInAddress && !fields.customerEmail) setError(checkoutError instanceof Error ? checkoutError.message : t("Unable to place order"));
    } finally {
      setIsSaving(false);
    }
  };

  if (storeStatus.state === "paused") return <CheckoutPaused message={storeStatus.message} />;

  const isGuest = !getCustomerToken();
  const mustSignIn = isGuest && storeStatus.settings.guestCheckoutEnabled === false;

  const hasItems = summary.items.length > 0;

  if (isLoading && !token) return <p className="px-5 py-20 text-center text-sm text-slate-600">{t("Opening the checkout…")}</p>;
  if (!token || mustSignIn || (hasSummary && !hasItems && !isLoading)) {
    return (
      <EmptyNote level={1} icon={mustSignIn ? "account" : "bag"} title={mustSignIn ? t("Sign in to check out") : t("Your bag is empty")} text={mustSignIn ? t("Your bag is saved. Sign in or create an account, and we bring you straight back here.") : t("Add something you love, then come back here to order.")}>
        <Link to={mustSignIn ? "/account?next=/checkout" : "/products"} className="btn btn-primary">{mustSignIn ? t("Sign in or register") : t("Start shopping")}</Link>
        {mustSignIn ? <Link to="/cart" className="link-quiet underline">{t("Back to the bag")}</Link> : isGuest ? <Link to="/account?next=/checkout" className="link-quiet underline">{t("Sign in to see a saved bag")}</Link> : null}
      </EmptyNote>
    );
  }

  const { delivery } = summary;
  const isForeign = delivery.isAbroad === true;
  /** What the price is for. Nobody is asked for the city in a country that is one. */
  const placeName = isForeign ? inSentence(delivery.country ?? "") : delivery.address?.city === null ? delivery.address.country : city;
  const isOtherCountry = country !== (isForeign ? delivery.country : "");
  const hasPrice = hasSummary && !delivery.cityNeeded && ((feeDependsOnCity && Boolean(city)) || countries.length > 1);
  const toPay = leftToPay(summary);
  const itemCount = summary.items.reduce((count, item) => count + item.quantity, 0);
  const change = (part: Partial<typeof emptyDetails>) => {
    if (Object.keys(part).some((field) => field in emptyReceiver)) hasTypedAddress.current = true;
    setForm((current) => ({ ...current, ...part }));
    setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in part))));
  };
  const set = (field: keyof typeof emptyDetails) => (value: string) => change({ [field]: value });
  const choose = (id: string) => {
    const address = book?.addresses.find((each) => each.id === id);
    setChosen(id);
    change(address ? receiverOf(address) : { ...emptyReceiver, customerName: form.customerName, customerPhone: form.customerPhone });
  };
  const applyCode = async () => {
    if (!typedCode.trim()) return;
    if (await loadSummary(token, withCode(appliedCodes.current, typedCode))) setTypedCode("");
    else refusedCode.current = typedCode;
  };
  const removeCard = (code: string) => {
    keepCard("");
    void loadSummary(token, { ...appliedCodes.current, cards: appliedCodes.current.cards.filter((card) => card !== code) });
  };
  const returns = returnsSummary(storeStatus.settings.returnDays);

  const items = loadFailed ? (
    <p className="text-sm leading-6 text-slate-600">{t("Your bag is safe, but we could not load it just now.")}</p>
  ) : !hasSummary ? (
    <div aria-hidden="true" className="flex items-center gap-4">
      <div className="aspect-[var(--card-ratio)] w-16 animate-pulse bg-slate-200" />
      <div className="h-4 flex-1 animate-pulse bg-slate-200" />
    </div>
  ) : (
    <OrderItems items={summary.items} />
  );
  // Asked for in both places, because a phone and a computer show the money in different ones.
  const money = hasSummary ? (
    <div className="space-y-4">
      <Codes
        value={typedCode}
        onChange={(value) => { setTypedCode(value); setCodeProblem(""); }}
        summary={summary}
        hasGiftCards={Boolean(settings?.hasGiftCards)}
        problem={codeProblem}
        onApply={() => void applyCode()}
        onRemoveCoupon={() => void loadSummary(token, { ...appliedCodes.current, coupon: "" })}
        onRemoveCard={removeCard}
      />
      <SummaryTotals summary={summary} isWorking={isLoading} />
    </div>
  ) : null;

  return (
    <div className="lg:grid lg:min-h-[calc(100vh-4.75rem)] lg:grid-cols-2">
      <details className="group border-b border-slate-200 bg-soft lg:hidden">
        <summary className="mx-auto flex min-h-[3.75rem] max-w-[560px] cursor-pointer list-none items-center justify-between gap-4 px-4 text-[15px] sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <span className="group-open:hidden">{t("Show your order")}</span>
            <span className="hidden group-open:inline">{t("Hide your order")}</span>
            {itemCount ? <span className="text-slate-600">({itemCount})</span> : null}
            <LineIcon name="down" className="h-4 w-4 transition-transform group-open:rotate-180" />
          </span>
          {hasSummary ? <span className="heading text-lg">{formatMoney(toPay)}</span> : null}
        </summary>
        <div className="mx-auto max-w-[560px] px-4 pb-4 pt-2 sm:px-6">
          {items}
          <EditBagLink />
        </div>
      </details>

      <div className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-7 sm:px-6 lg:me-0 lg:pb-16 lg:pe-14 lg:pt-12">
        <form ref={formBox} onSubmit={submitCheckout} className="space-y-9">
          <h1 className="heading text-[1.75rem] leading-tight sm:text-[2rem]">{t("Checkout")}</h1>

          {loadFailed ? (
            <div className="space-y-4">
              <Notice tone="bad"><span className="block">{error || t("We could not load your bag just now.")}</span> {t("Your bag is safe.")}</Notice>
              <button type="button" onClick={loadAgain} className="btn btn-primary">{t("Try again")}</button>
            </div>
          ) : null}

          <section aria-labelledby="checkout-contact">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2 id="checkout-contact" className="heading text-xl">{t("Contact")}</h2>
              {isGuest ? <Link to="/account?next=/checkout" className="link-quiet underline">{t("Have an account? Sign in")}</Link> : signedInAs ? <p className="min-w-0 truncate py-2.5 text-sm text-slate-600">{t("Signed in as {email}", { email: signedInAs })}</p> : null}
            </div>
            <div className="mt-3 space-y-3">
              <TextField label={t("Email")} type="email" autoComplete="email" value={form.customerEmail} onChange={set("customerEmail")} problem={problems.customerEmail} hint={t("For news about your order.")} required />
              <TextField label={t("Phone")} type="tel" autoComplete="tel" value={form.customerPhone} onChange={set("customerPhone")} problem={problems.customerPhone} hint={[settings?.bagRemindersEnabled ? t("The courier may call this number. If you do not finish, we may write to you once about your bag.") : t("The courier may call this number."), country ? t("Start it with the country code, such as +44.") : ""].filter(Boolean).join(" ")} missing={t("Please enter your phone number.")} required />
            </div>
          </section>

          <section aria-labelledby="checkout-delivery">
            <h2 id="checkout-delivery" className="heading text-xl">{t("Delivery")}</h2>
            <div className="mt-3 space-y-3">
              {book?.addresses.length ? (
                <div role="radiogroup" aria-labelledby="checkout-delivery" className="divide-y divide-slate-300 overflow-hidden rounded-control border border-slate-300">
                  {[...book.addresses, null].map((address) => {
                    const isOff = address !== null && !isSentTo(book.countries, address.country);
                    return (
                      <label key={address?.id ?? "new"} className={`flex gap-3 px-4 py-4 transition-colors has-[:checked]:bg-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-slate-950 ${isOff ? "" : "cursor-pointer"}`}>
                        <input type="radio" name="address" disabled={isOff} checked={chosen === (address?.id ?? "")} onChange={() => choose(address?.id ?? "")} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-ink outline-none disabled:opacity-40" />
                        <span className="min-w-0">
                          {address ? <SavedAddressText address={address} /> : <span className="text-base leading-6 text-slate-950">{t("Another address")}</span>}
                          {isOff ? <span className="block text-sm leading-6 text-red-700">{t("We do not deliver to {country} yet.", { country: inSentence(address.country) })}</span> : null}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
              {chosen ? null : (
                <>
                  <TextField label={t("Full name")} autoComplete="name" value={form.customerName} onChange={set("customerName")} problem={problems.customerName} required />
                  <AddressFields form={delivery.address ?? (wearsEastern(shopCountry()) ? plainForm : { ...plainForm, street: "House number and street" })} value={form} onChange={change} countries={countries} isWaiting={hasSummary && isOtherCountry} cities={delivery.cities} problems={problems} />
                </>
              )}
              {delivery.problem ? (
                <Notice tone="bad">{tMessage(delivery.problem)}</Notice>
              ) : hasPrice ? (
                <p role="status" className={`flex items-center gap-3 rounded-box bg-soft px-4 py-3 text-sm leading-6 text-slate-700 transition-opacity ${isLoading ? "opacity-60" : ""}`}>
                  <LineIcon name="truck" className="h-5 w-5 shrink-0" />
                  <span>{t("Delivery to {city}", { city: isForeign || (feeDependsOnCity && city) ? placeName : inSentence(home) })}: <span className="font-medium text-slate-950">{summary.deliveryFee ? formatMoney(summary.deliveryFee) : t("Free")}</span>{delivery.estimatedDays ? `, ${delivery.estimatedDays}` : ""}</span>
                </p>
              ) : null}
              {showNote || form.deliveryNote ? (
                <TextField label={t("Note for the courier (optional)")} value={form.deliveryNote} onChange={set("deliveryNote")} rows={2} maxLength={300} hint={t("Such as a landmark, or a good time to come.")} />
              ) : (
                <button type="button" onClick={() => setShowNote(true)} className="link-quiet underline">{t("Add a note for the courier")}</button>
              )}
              {chosen ? null : (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-700">
                  <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-5 w-5 shrink-0 accent-brand-ink" />
                  {book ? t("Keep this address in my account") : t("Remember my details on this device")}
                </label>
              )}
            </div>
          </section>

          <Gift value={form} onChange={(change) => setForm((current) => ({ ...current, ...change }))} settings={settings} />

          {isCovered ? (
            <section aria-labelledby="checkout-payment">
              <h2 id="checkout-payment" className="heading text-xl">{t("Payment")}</h2>
              <div className="mt-3"><Notice tone="good">{t("Your gift card pays for everything. There is nothing left to pay.")}</Notice></div>
            </section>
          ) : <fieldset>
            <legend className="heading text-xl">{t("Payment")}</legend>
            <div className="mt-3 divide-y divide-slate-300 overflow-hidden rounded-control border border-slate-300">
              {methods.map((method) => {
                const about = aboutPayment[method.value];
                const isChosen = paymentMethod === method.value;
                return (
                  <label key={method.value} className="flex cursor-pointer gap-3 px-4 py-4 transition-colors has-[:checked]:bg-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-slate-950">
                    <input type="radio" name="paymentMethod" value={method.value} checked={isChosen} onChange={() => setForm((current) => ({ ...current, paymentMethod: method.value }))} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-ink outline-none" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-6 text-slate-950">{t(method.label)}</span>
                      {isChosen && about ? <span className="mt-0.5 block text-sm leading-5 text-slate-600">{t(about.text)}</span> : null}
                    </span>
                    {about ? <LineIcon name={about.icon} className="h-6 w-6 shrink-0 text-slate-500" /> : null}
                  </label>
                );
              })}
              {!methods.length ? (
                <p className="px-4 py-4 text-sm leading-6 text-red-700">
                  {delivery.cashOnDelivery ? t("No payment method is available right now.") : t("Cash on delivery is not available in {city}.", { city: placeName })}{" "}
                  <Link to="/contact" className="underline underline-offset-4">{t("Contact us to order")}</Link>
                </p>
              ) : null}
            </div>
            {giftOf(form, settings) && paymentMethod === "cash_on_delivery" ? <p role="status" className="mt-3 text-sm leading-6 text-slate-600">{t("The courier asks for the money at the door, so whoever opens it pays.")}{methods.length > 1 ? ` ${t("Does the gift go straight to somebody else? Then choose another way to pay.")}` : ""}</p> : null}
            {!delivery.cashOnDelivery && methods.length ? <p className="mt-3 text-sm leading-6 text-slate-600">{t("Cash on delivery is not available in {city}.", { city: placeName })}</p> : null}
          </fieldset>}

          {/* The phone folds the order away, so the money is also shown next to the button. */}
          {hasSummary ? <div className="border-t border-slate-200 pt-6 lg:hidden">{money}</div> : null}

          <div className="space-y-4">
            {error && !loadFailed ? <Notice tone="bad">{error}</Notice> : null}
            <button disabled={isSaving || isLoading || priceKey !== pricedKey.current || !hasItems || (!paymentMethod && !isCovered) || Boolean(delivery.problem)} className="btn btn-primary min-h-[3.75rem] w-full text-sm">
              {isSaving ? t("Placing your order…") : hasItems && !summary.cityNeeded && !summary.tax.waiting?.length && !isCovered ? t("Place order · {amount}", { amount: formatMoney(toPay) }) : t("Place order")}
            </button>
            {returns ? <p className="flex items-center justify-center gap-2 text-sm text-slate-600"><LineIcon name="returns" className="h-5 w-5 shrink-0" /> {t("Returns")}: {returns.charAt(0).toLowerCase() + returns.slice(1)}</p> : null}
          </div>
        </form>
      </div>

      <aside aria-label={t("Your order")} className="hidden border-s border-slate-200 bg-soft lg:block">
        <div className="sticky top-0 max-h-screen max-w-[560px] overflow-y-auto pb-12 ps-14 pe-6 pt-12">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="heading text-xl">{t("Your order")}{itemCount ? ` (${itemCount})` : ""}</h2>
            <EditBagLink />
          </div>
          {items}
          <div className="mt-6 border-t border-slate-300 pt-6">{money}</div>
        </div>
      </aside>
    </div>
  );
}

const aboutPayment: Record<string, { text: string; icon: LineIconName }> = {
  cash_on_delivery: { text: "Pay the courier in cash when your order arrives.", icon: "cash" },
  bank_transfer: { text: "Place your order first. The next page shows where to send the money, and we get your order ready as soon as it is here.", icon: "bank" }
};
