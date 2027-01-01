import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { ar } from "../../../../packages/shared/src/words/ar";
import { ur } from "../../../../packages/shared/src/words/ur";
import { storeTypes } from "../../../../packages/shared/src/storeTypes";
import { setWords, tMessage } from "../../../../packages/shared/src/words";
import { places } from "../shopKits/places.js";
import * as shared from "../../../../packages/shared/src/countries";
import { addressFormOf, inSentence, needsArticle, phoneMistakes, readAddress } from "./address.js";
import { quoteDelivery } from "./delivery.js";
import { worldCountries } from "./world.js";

/**
 * Reads the code of the store and finds every English word it shows. Each one needs a place in both lists, and
 * a text that does not go through t() at all would stay English for everybody.
 */
const root = join(__dirname, "../../../..");
const files = (folder: string): string[] =>
  readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return /words$|__|server$/.test(entry.name) ? [] : files(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.|vite-env/.test(entry.name) ? [path] : [];
  });

/** Constants of the store whose words are never on a page, or are names. */
const notShown = new Set(["fallbackSettings", "fallback", "standardPhotos"]);
// Only for the owner in the admin, or read by programs.
const notStore = /shared\/src\/(?:words|offers|languages)\.ts$|triedDesign|lib\/tracking\.ts$|health\/|firstAnswers\.ts$|main\.tsx$/;
// Most constants of the shared package are choices in the admin.
const hasShownConstants = /^apps\/|\/(?:finder|sizeFinder|productOptions)\.ts$|productPage\/promises\.ts$/;
const textAttributes = new Set(["aria-label", "aria-roledescription", "title", "placeholder", "alt", "label", "text", "hint", "missing", "description", "current", "yes", "no", "value"]);
/** A sentence that a function hands back is shown somewhere. */
const insideFunction = (node: ts.Node): boolean => Boolean(ts.findAncestor(node, (parent) => ts.isFunctionLike(parent)));
const looksWritten = (text: string) => /[a-z]{2}/i.test(text) && (/^[A-Z][a-z]*(?:[\s,.?!…'’&:]|$)/.test(text) || /[a-z]{2,}[,.]? [a-z]{2,}/.test(text)) && !/^(?:M\d|https?:)|[{};]\s*$|\bflex\b|\brounded|\btext-|^center |^(?:left|right) center$|^to (?:left|right|top|bottom)$|noopener|items-|grid-cols|min-w-|border-|\.\w+\(|:\d|\d(?:px|vw|fr)/.test(text);

const found = new Map<string, string>();
const bare: string[] = [];

const look = (path: string) => {
  const source = ts.createSourceFile(path, readFileSync(join(root, path), "utf8"), ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const at = (node: ts.Node) => `${path.replace(/^(?:apps|packages)\//, "")}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
  /** The words of an argument: "a", or both of x ? "a" : "b", or the last of name || "a". */
  const wordsOf = (node: ts.Expression): string[] =>
    ts.isStringLiteralLike(node) ? [node.text]
    : ts.isParenthesizedExpression(node) ? wordsOf(node.expression)
    : ts.isConditionalExpression(node) ? [...wordsOf(node.whenTrue), ...wordsOf(node.whenFalse)]
    : ts.isBinaryExpression(node) ? [...wordsOf(node.left), ...wordsOf(node.right)]
    : [];
  const keep = (texts: string[], node: ts.Node) => texts.filter((text) => /[a-z]/i.test(text)).forEach((text) => found.set(text, found.get(text) ?? at(node)));

  const visit = (node: ts.Node, isShown: boolean): void => {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node) || ts.isExportDeclaration(node)) return;
    if (ts.isCallExpression(node)) {
      const name = node.expression.getText(source);
      if (name === "t" || name === "wordParts") {
        keep(wordsOf(node.arguments[0]!), node);
        return node.arguments.slice(1).forEach((argument) => visit(argument, false));
      }
      if (name === "tn") {
        keep(wordsOf(node.arguments[2]!), node);
        return node.arguments.slice(3).forEach((argument) => visit(argument, false));
      }
      const isMessage = /^set(?:Error|Success|Message|Problem|Answer|Notice|Wrong)$/.test(name);
      visit(node.expression, false);
      return node.arguments.forEach((argument) => visit(argument, isMessage));
    }
    if (ts.isJsxText(node)) {
      if (/[a-z]{2}/i.test(node.text)) bare.push(`${at(node)} ${node.text.trim()}`);
      return;
    }
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(source);
      const value = node.initializer;
      if (name === "text" && /^Say$/.test((node.parent.parent as ts.JsxSelfClosingElement).tagName.getText(source)) && value) {
        return keep(ts.isStringLiteral(value) ? [value.text] : ts.isJsxExpression(value) && value.expression ? wordsOf(value.expression) : [], node);
      }
      return value && visit(value, textAttributes.has(name));
    }
    if (ts.isJsxExpression(node)) return node.expression && visit(node.expression, isShown || !ts.isJsxAttribute(node.parent));
    // What is compared is not shown.
    if (ts.isBinaryExpression(node) && /^[!=]==?$/.test(node.operatorToken.getText(source))) return;
    if (ts.isConditionalExpression(node)) {
      visit(node.condition, false);
      visit(node.whenTrue, isShown);
      return visit(node.whenFalse, isShown);
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
      const text = ts.isTemplateExpression(node) ? [node.head.text, ...node.templateSpans.map(({ literal }) => literal.text)].join("0") : node.text;
      if (isShown ? looksWritten(text) : /[a-z]{2} [a-z]{2}.*[.?!]$/i.test(text) && !(text in ur) && !text.endsWith("All rights reserved.") && path.startsWith("apps/") && insideFunction(node)) bare.push(`${at(node)} ${text}`);
      if (ts.isTemplateExpression(node)) node.templateSpans.forEach(({ expression }) => visit(expression, false));
      return;
    }
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) return void ts.forEachChild(node, (child) => visit(child, false));
    ts.forEachChild(node, (child) => visit(child, isShown && !ts.isArrowFunction(node)));
  };

  // Lists such as the reasons to send something back are written at the top of a file, and go through t() where they are shown.
  const constants = (node: ts.Node): void => {
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isCallExpression(node) || ts.isTypeNode(node) || ts.isTaggedTemplateExpression(node) || ts.isTemplateExpression(node)) return;
    if (ts.isStringLiteralLike(node) && !(ts.isPropertyAssignment(node.parent) && node.parent.name === node) && looksWritten(node.text)) keep([node.text], node);
    ts.forEachChild(node, constants);
  };
  for (const statement of source.statements) {
    if (ts.isVariableStatement(statement)) for (const { name, initializer } of statement.declarationList.declarations) if (initializer && hasShownConstants.test(path) && !notShown.has(name.getText(source))) constants(initializer);
    visit(statement, false);
  }
};

[...files("apps/storefront/src"), ...files("packages/shared/src")].filter((path) => !notStore.test(path)).forEach(look);
if (process.env.WRITE_WORDS) writeFileSync(process.env.WRITE_WORDS, JSON.stringify([...found].map(([text, place]) => ({ text, place })), null, 1));

const namesOfThings = new Set(["Bluetooth", "USB-C", "Lightning", "Android", "iPhone", "Windows"]);
const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort().join();

describe("the words of the store in every language", () => {
  it("shows no text that cannot be translated", () => expect(bare).toEqual([]));

  it.each([["Urdu", ur], ["Arabic", ar]] as const)("has every word in %s", (_, list) => {
    expect([...found].filter(([text]) => !(text in list)).map(([text, place]) => `${place} ${text}`)).toEqual([]);
  });

  // An owner who only takes what the forms suggest has nothing to translate there.
  it.each([["Urdu", ur], ["Arabic", ar]] as const)("has what each kind of shop suggests in %s", (_, list) => {
    const suggested = storeTypes.flatMap((type) => [
      type.togetherTitle,
      ...type.categoryExamples,
      ...type.otherChoices,
      ...[type.size, type.color].flatMap((choice) => (choice ? [choice.name, choice.plural, ...choice.suggestions] : [])),
      ...type.facts.flatMap((fact) => [fact.label, ...(fact.suggestions ?? [])])
    ]);
    expect([...new Set(suggested)].filter((text) => /[a-z]{4}/i.test(text) && !namesOfThings.has(text) && !(text in list))).toEqual([]);
  });

  // These come from the API, so nothing in the code of the store shows that they are needed.
  it.each([["Urdu", ur], ["Arabic", ar]] as const)("has the address of every country in %s", (_, list) => {
    const forms = places.map(({ country }) => addressFormOf(country));
    const words = forms.flatMap(({ street, city, region, postcode, code }) => [street, city, ...[region, postcode, code].flatMap((field) => [field?.label, field?.hint])]);
    const emirates = addressFormOf("United Arab Emirates").region!.choices!.map(([, shown]) => shown);
    expect([...new Set([...words, ...emirates])].filter((text) => text && !(text in list))).toEqual([]);
  });

  it.each([["Urdu", "ur", ur], ["Arabic", "ar", ar]] as const)("says in %s what is wrong with an address", (_, language, list) => {
    const messages = places.flatMap(({ country }) => [{ shippingAddress: "1" }, { shippingAddress: "1", city: "A", postcode: "!1", addressCode: "1" }].flatMap((typed) => readAddress(country, typed).mistakes.map(({ message }) => message)));
    setWords(() => ({ language, isRtl: true, list }));
    const said = [...new Set(messages)].map((message) => [message, tMessage(message)] as const);
    setWords(() => undefined);
    expect(said.length).toBeGreaterThan(20);
    expect(said.filter(([message, answer]) => answer === message || /[a-z]{2} [a-z]{2}/.test(answer))).toEqual([]);
  });

  it.each([["Urdu", "ur", ur], ["Arabic", "ar", ar]] as const)("has every country the shop can send to in %s", (_, language, list) => {
    expect(worldCountries.filter((country) => typeof list[country] !== "string")).toEqual([]);
    expect(shared.needsArticle.source).toBe(needsArticle.source);
    const zones = [{ name: "All", cities: [], countries: ["United Kingdom"], baseShippingFee: 10, minOrderAmount: 50, maxOrderAmount: 90 }];
    const settings = { country: "Pakistan", currencySymbol: "Rs" };
    const messages = [
      ...worldCountries.slice(0, 40).concat("United States", "Netherlands").map((country) => quoteDelivery({ zones, settings, country, subtotal: 10 }).problem),
      ...[10, 100].map((subtotal) => quoteDelivery({ zones, settings, country: "UK", subtotal }).problem),
      `Cash on delivery is not available in ${inSentence("United Kingdom")}. Please choose another way to pay.`,
      phoneMistakes("0300")[0]!.message
    ];
    setWords(() => ({ language, isRtl: true, list }));
    const said = messages.map((message) => [message, tMessage(message)] as const);
    const shown = shared.shownCountries(["United Kingdom", "Germany"]);
    setWords(() => undefined);
    expect(said.filter(([, answer]) => /[a-z]{3}/i.test(answer))).toEqual([]);
    expect(shown.every(([country, name]) => name === list[country])).toBe(true);
    expect([shared.inSentence("United Kingdom"), shared.inSentence("Germany"), shared.inSentence("Cook Islands")]).toEqual(["the United Kingdom", "Germany", "the Cook Islands"]);
  });

  it.each([["Urdu", ur], ["Arabic", ar]] as const)("keeps the same names in the sentences of %s", (_, list) => {
    const wrong = Object.entries(list).flatMap(([text, words]) =>
      (typeof words === "string" ? [words] : [words.other ?? "", ...Object.values(words)]).filter((word) => !word || (names(word) !== names(text) && !(typeof words === "object" && !word.includes("{n}")))).map((word) => `${text} -> ${word}`)
    );
    expect(wrong).toEqual([]);
  });
});
