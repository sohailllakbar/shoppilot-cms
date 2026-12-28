export type SetupStep = {
  id: string;
  label: string;
  description: string;
  /** Empty when nothing in the admin can fix it. */
  href: string;
  /** true: customers are misled or orders go wrong until this is fixed. */
  required: boolean;
  done: boolean;
  /** Another way to the same end. */
  also?: { label: string; href: string };
};

type Several = { names: string[]; href: string };
/** What an owner does not notice any more (services/shopCheck.service.ts). */
export type ShopFaults = {
  /** A part of the home page that stands more than once and shows the same each time. */
  doubleRow: { title: string; times: number } | null;
  /** Words from a template that nobody has replaced. */
  forgotten: { text: string; place: string; href: string } | null;
  deadLinks: Array<{ name: string; path: string; place: string; href: string }>;
  withoutPhoto: Several;
  samePhoto: Several;
};
export const noFaults: ShopFaults = { doubleRow: null, forgotten: null, deadLinks: [], withoutPhoto: { names: [], href: "/products" }, samePhoto: { names: [], href: "/products" } };

export type SetupFacts = {
  faults: ShopFaults;
  /** Products that came with the shop and are not the owner's. */
  sampleProducts: number;
  /** Categories and collections that shoppers can open and find nothing in. */
  emptyShelves: { names: string[]; href: string };
  hasSellableProduct: boolean;
  isTakingOrders: boolean;
  hasCategory: boolean;
  hasCoupon: boolean;
  hasOrder: boolean;
  hasOwnName: boolean;
  /** Addresses that do not work: a sample such as support@example.com, or an empty one. */
  placeholderEmails: string[];
  hasPhone: boolean;
  hasLogo: boolean;
  hasOwnDescription: boolean;
  hasPaymentMethod: boolean;
  canSendEmail: boolean;
  /** Links inside emails open the real store, not a developer's own computer. */
  emailLinksWork: boolean;
  /** A live banner message that promises a free-delivery amount checkout does not use. */
  wrongDeliveryMessage: string;
  /** Words on the live store that promise a bigger discount than it has. No text when everything is true. */
  tooBigOffer: { text: string; href: string };
  biggestDiscount: number;
};

/** "Rings, Earrings and 3 more" */
const listOf = (names: string[]) => {
  const shown = names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names;
  return shown.length > 1 ? `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}` : shown.join("");
};

const sampleEmailText = (samples: string[]) =>
  samples.length ? `${samples.join(" and ")} ${samples.length > 1 ? "are only samples" : "is only a sample"}, so messages from customers never reach you.` : "Without one, customers cannot write to you, and you get no email about a new order.";

const deadLinkText = ([first, ...more]: ShopFaults["deadLinks"]) => {
  if (!first) return "Every link in your store leads somewhere.";
  const others = more.length ? ` ${more.length === 1 ? "One more link does" : `${more.length} more links do`} the same.` : "";
  return `${first.name ? `“${first.name}”` : "A link"} in ${first.place} leads to a page that does not exist (${first.path}).${others}`;
};

// Whoever has template words all over the home page is quicker with a finished one.
const newDesign = { label: "Or put on a ready-made design", href: "/website-builder/designs" };

/** Every step is worked out from real data, so it reopens by itself when something breaks later. */
export const buildSetupSteps = (facts: SetupFacts): SetupStep[] => [
  {
    id: "add-product",
    label: "Add a product customers can buy",
    description: facts.sampleProducts ? "Samples do not count. Open one and make it yours, or add a new one." : "At least one product must be active and in stock.",
    href: facts.sampleProducts ? "/products" : "/products/new",
    required: true,
    done: facts.hasSellableProduct
  },
  {
    id: "sample-products",
    label: "Take the sample products away",
    description: facts.sampleProducts
      ? `${facts.sampleProducts} ${facts.sampleProducts === 1 ? "sample shows" : "samples show"} you how a full store looks. They leave with one button, and your own products stay.`
      : "Your store shows only your own products.",
    href: "/products",
    required: true,
    done: facts.sampleProducts === 0
  },
  {
    id: "store-name",
    label: "Give your store its own name",
    description: "Customers still see the sample name.",
    href: "/settings#identity",
    required: true,
    done: facts.hasOwnName
  },
  {
    id: "contact-email",
    label: "Add your real email address",
    description: facts.placeholderEmails.length
      ? sampleEmailText(facts.placeholderEmails.filter(Boolean))
      : "Customers and order alerts can reach you.",
    href: "/settings#contact",
    required: true,
    done: facts.placeholderEmails.length === 0
  },
  {
    id: "payment-method",
    label: "Switch on a way to pay",
    description: "Without one, nobody can finish checkout.",
    href: "/settings#commerce",
    required: true,
    done: facts.hasPaymentMethod
  },
  {
    id: "delivery-promise",
    label: "Correct the free delivery message",
    description: facts.wrongDeliveryMessage
      ? `Your banner says "${facts.wrongDeliveryMessage}", but checkout uses a different amount.`
      : "Your banner and checkout agree.",
    href: "/announcement-bar",
    required: true,
    done: !facts.wrongDeliveryMessage
  },
  {
    id: "true-offers",
    label: "Correct an offer that is not true",
    description: facts.tooBigOffer.text
      ? `Your store says "${facts.tooBigOffer.text.slice(0, 80)}", but ${facts.biggestDiscount ? `the biggest discount is ${facts.biggestDiscount}%` : "nothing is reduced now"}.`
      : "Your store has the discounts it talks about.",
    href: facts.tooBigOffer.text ? facts.tooBigOffer.href : "/sales",
    required: true,
    done: !facts.tooBigOffer.text
  },
  {
    id: "dead-links",
    label: "Repair a link that leads nowhere",
    description: deadLinkText(facts.faults.deadLinks),
    href: facts.faults.deadLinks[0]?.href ?? "/website-builder",
    required: true,
    done: facts.faults.deadLinks.length === 0
  },
  {
    id: "forgotten-words",
    label: "Replace words that came from a template",
    description: facts.faults.forgotten ? `${facts.faults.forgotten.place} says “${facts.faults.forgotten.text.replace(/[.\s]+$/, "")}”. Shoppers can read it.` : "Your store speaks in your own words.",
    href: facts.faults.forgotten?.href ?? "/website-builder",
    required: true,
    done: !facts.faults.forgotten,
    ...(facts.faults.forgotten?.href.startsWith("/website-builder") ? { also: newDesign } : {})
  },
  {
    id: "order-emails",
    label: facts.canSendEmail ? "Fix the links in your emails" : "Set up order emails",
    description: facts.canSendEmail
      ? "Links in emails do not open your store. Ask the person who runs your website to set STOREFRONT_URL."
      : "Customers get no order or password emails yet. Ask the person who runs your website to add the SMTP email settings.",
    href: "",
    required: true,
    done: facts.canSendEmail && facts.emailLinksWork
  },
  {
    id: "store-open",
    label: "Open your store",
    description: facts.isTakingOrders
      ? "Customers can place orders."
      : facts.sampleProducts
        ? "People can look around, but not order. When the samples are gone, switch ordering on in Settings."
        : "Ordering is switched off in Settings, so nobody can buy.",
    href: "/settings#operations",
    required: true,
    done: facts.isTakingOrders
  },
  {
    id: "empty-shelves",
    label: "Fill the empty places in your store",
    description: facts.emptyShelves.names.length
      ? `Shoppers find nothing in ${listOf(facts.emptyShelves.names)}. Put products in, or hide ${facts.emptyShelves.names.length === 1 ? "it" : "them"}.`
      : "Every category and collection has something in it.",
    href: facts.emptyShelves.href,
    required: false,
    done: facts.emptyShelves.names.length === 0
  },
  {
    id: "double-row",
    label: "Take away a row that stands twice",
    description: facts.faults.doubleRow
      ? `${facts.faults.doubleRow.title ? `“${facts.faults.doubleRow.title}”` : "One part"} stands ${facts.faults.doubleRow.times === 2 ? "twice" : `${facts.faults.doubleRow.times} times`} on your home page and shows the same each time.`
      : "Every part of your home page shows something new.",
    href: "/website-builder",
    required: false,
    done: !facts.faults.doubleRow,
    ...(facts.faults.doubleRow ? { also: newDesign } : {})
  },
  {
    id: "product-photos",
    label: "Give every product a photo",
    description: facts.faults.withoutPhoto.names.length ? `${listOf(facts.faults.withoutPhoto.names)} ${facts.faults.withoutPhoto.names.length === 1 ? "has" : "have"} no photo. Hardly anybody buys what they cannot see.` : "Every product has a photo.",
    href: facts.faults.withoutPhoto.href,
    required: false,
    done: facts.faults.withoutPhoto.names.length === 0
  },
  {
    id: "same-photo",
    label: "Give each product its own photo",
    description: facts.faults.samePhoto.names.length ? `${listOf(facts.faults.samePhoto.names)} show the same photo. Shoppers think it is a mistake.` : "No photo stands on several products.",
    href: facts.faults.samePhoto.href,
    required: false,
    done: facts.faults.samePhoto.names.length === 0
  },
  {
    id: "upload-logo",
    label: "Add your logo",
    description: "Customers see it at the top of every page.",
    href: "/settings#branding",
    required: false,
    done: facts.hasLogo
  },
  {
    id: "contact-phone",
    label: "Add a phone or WhatsApp number",
    description: "Many customers like to ask a question before they order.",
    href: "/settings#contact",
    required: false,
    done: facts.hasPhone
  },
  {
    id: "store-description",
    label: "Describe your store in your own words",
    description: "Google and your footer still show the sample text.",
    href: "/settings#identity",
    required: false,
    done: facts.hasOwnDescription
  },
  {
    id: "create-category",
    label: "Create a category",
    description: "Group products so customers can browse by type.",
    href: "/categories",
    required: false,
    done: facts.hasCategory
  },
  {
    id: "create-coupon",
    label: "Launch a promotion",
    description: "Set up a coupon to drive your first sales push.",
    href: "/coupons",
    required: false,
    done: facts.hasCoupon
  },
  {
    id: "first-order",
    label: "Receive your first order",
    description: "Place one yourself to see what customers see.",
    href: "/orders",
    required: false,
    done: facts.hasOrder
  }
];

/** A web address only the developer's own computer can open. */
export const isLocalAddress = (url: string) => /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|[^/:]+\.localhost)(?::|\/|$)/i.test(url);
