export type SetupStep = {
  id: string;
  label: string;
  description: string;
  /** Empty when nothing in the admin can fix it. */
  href: string;
  /** true: customers are misled or orders go wrong until this is fixed. */
  required: boolean;
  done: boolean;
};

export type SetupFacts = {
  hasSellableProduct: boolean;
  isTakingOrders: boolean;
  hasCategory: boolean;
  hasCoupon: boolean;
  hasOrder: boolean;
  hasOwnName: boolean;
  /** Addresses still on a placeholder such as support@example.com. */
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

/** Every step is worked out from real data, so it reopens by itself when something breaks later. */
export const buildSetupSteps = (facts: SetupFacts): SetupStep[] => [
  {
    id: "store-open",
    label: "Open your store",
    description: facts.isTakingOrders ? "Customers can place orders." : "Ordering is switched off in Settings, so nobody can buy.",
    href: "/settings#operations",
    required: true,
    done: facts.isTakingOrders
  },
  {
    id: "add-product",
    label: "Add a product customers can buy",
    description: "At least one product must be active and in stock.",
    href: "/products",
    required: true,
    done: facts.hasSellableProduct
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
      ? `${facts.placeholderEmails.join(" and ")} is only a sample, so messages from customers never reach you.`
      : "Customers and order alerts can reach you.",
    href: "/settings#identity",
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
    href: "/settings#identity",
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
