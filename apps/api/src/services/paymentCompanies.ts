import type { IncomingHttpHeaders } from "node:http";
import type { PaymentTransaction } from "../models/paymentTransaction.model.js";

/** By the name of each key, as the company's own pages call it. */
export type CompanyKeys = Record<string, string>;

export type KeyField = {
  id: string;
  /** What the owner sees on the company's page. */
  name: string;
  /** Finds a key that was copied into the wrong field, before anybody is asked. */
  looksRight: RegExp;
};

/** How a pay page stands. What a shopper's browser says is never news: only the company knows. */
export type PageNews =
  | { state: "open" }
  /** Nobody can pay there any more, and nobody has. */
  | { state: "ended" }
  /** `paymentId` is the company's own number for this money. */
  | { state: "paid"; paymentId: string; amount: number; currency: string };

export type NewPage = {
  /**
   * Our number for this page. Asking twice with the same one has to give the same page: when the first answer got
   * lost on the way, a second page would mean that somebody can pay twice.
   */
  reference: string;
  amount: number;
  currency: string;
  orderNumber: string;
  email: string;
  /** Where the shopper goes afterwards. That they come back proves nothing. */
  backTo: string;
};

export type OpenedPage = { pageId: string; address: string; endsAt: Date };

/** `news` is missing in a message about something else. */
export type CompanyMessage = { reference: string; pageId: string; isTest: boolean; news?: PageNews };

/**
 * One company that takes cards or wallets. The shopper pays on its page, so a card number never comes here.
 * Everything that is the same for all of them (which order, how much, only once) is in cardDoor.service.ts.
 *
 * When the company says no, a function throws `CompanySaysNo`. Any other error means that nobody knows what happened.
 */
export type PaymentCompany = {
  id: string;
  name: string;
  /** How its payments are written in the books. */
  provider: PaymentTransaction["paymentProvider"];
  keyFields: KeyField[];
  /** Asks the company whether it knows these keys, before they are kept. */
  tryKeys: (keys: CompanyKeys) => Promise<{ isTest: boolean }>;
  openPage: (keys: CompanyKeys, page: NewPage) => Promise<OpenedPage>;
  lookAtPage: (keys: CompanyKeys, pageId: string) => Promise<PageNews>;
  /** Afterwards nobody can pay there. If somebody just did, it says so. */
  endPage: (keys: CompanyKeys, pageId: string) => Promise<PageNews>;
  /** Null when the message was not signed by the company. Then nothing in it may be believed. */
  readMessage: (keys: CompanyKeys, message: { body: Buffer; headers: IncomingHttpHeaders }) => Promise<CompanyMessage | null>;
};

export class CompanySaysNo extends Error {}

/** Every company that a shop can connect. */
const companies = new Map<string, PaymentCompany>();

export const addCompany = (company: PaymentCompany) => void companies.set(company.id, company);
export const companyOf = (id: string) => companies.get(id);
export const allCompanies = () => [...companies.values()];
