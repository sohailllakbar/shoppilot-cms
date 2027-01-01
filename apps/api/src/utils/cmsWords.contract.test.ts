import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { ur } from "../../../../packages/shared/src/words/ur";
import { us } from "../../../../packages/shared/src/words/us";
import { inAmerican } from "./habits.js";

/**
 * A shop can be anywhere. Our own texts that are not the same in every country go through say(), and examples come
 * from the habits of the country. This reads the code of the admin and of the shared parts, and finds what was forgotten.
 */
const root = join(__dirname, "../../../..");
const files = (folder: string): string[] =>
  readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === "words" ? [] : files(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });

/** Names of colours, keys and class names are not read by anybody. */
const isForCode = (text: string) => !/[A-Z ]/.test(text) || /own-colours|greys?-\d|^\.{0,2}\/|^@|^rgb/.test(text);
/** Lists for the code, what the search of a menu knows, and what only the owner of the platform sees. */
const readByNobody = /shared\/src\/(?:habits|countries|colorNames|findStoreType)\.ts$/;
/** These lists go through say(), t() or the country where they are shown. */
const saidLater: Record<string, RegExp> = {
  "apps/admin/app/components/adminMenu.ts": /^(shipping parcel|profit margin)/,
  "apps/admin/app/lib/shopperWords.ts": /courier|parcel|cancelled/,
  "apps/admin/app/orders/whatsappMessage.ts": /courier|parcel|cancelled/,
  "apps/admin/app/platform/stores/new/page.tsx": /^Letters, colours/,
  "apps/admin/app/platform/stores/new/wish.ts": /^Pakistan$/,
  "apps/admin/app/products/spreadsheet/productFile.ts": /^Colours$/,
  "apps/admin/app/website-builder/page.tsx": /colours/,
  "apps/admin/app/website-builder/pages/home/sections/blockWords.ts": /grey/,
  "apps/admin/app/website-builder/pages/home/sections/promotional-banner/page.tsx": /colour$/,
  "packages/shared/src/heroSplit/presets.ts": /jewellery|^Centre/,
  "packages/shared/src/heroCore/options.ts": /centre$/i,
  "packages/shared/src/heroTextOverImage/presets.ts": /centred/i,
  "packages/shared/src/offers.ts": /polyester/,
  "packages/shared/src/storeLook.ts": /./,
  "packages/shared/src/storeTypes.ts": /./
};
const pakistani = /\b(?:Eid\d*|Lahore|Karachi|Pindi|Hyderabad|kurtas?|dupatta|Easypaisa|JazzCash|NTN|0300)\b|\+92|\blawn\b/i;
/** Words of one country that stand beside the words of the others. */
const isChosen = (node: ts.Node) => Boolean(ts.findAncestor(node, (up) => ts.isConditionalExpression(up) && /isEasternHere\(\)|shopCountry\(\)/.test(up.condition.getText())));

/** We write as in Britain, and say() makes it American where the shop is there. The other way round nothing helps. */
const fromAmerica = /(?<![\w$.#-])(?:colors?|colored|colorful|gray|jewelry|favorites?|center(?:ed)?|canceled|catalogs?|neighborhood|aluminum|pajamas|fiber)(?![\w(:=-])/i;

/** Styles for a browser, the words of another system, and the name that old products without choices keep in their orders. */
const staysAmerican = /[{;]|^(?:center|left|right) (?:center|top|bottom)$|^visibility in catalog$|^Meta Commerce Manager: |^theme logo font color$|^Color$/;

const british: string[] = [];
const american: string[] = [];
const local: string[] = [];
const look = (path: string) => {
  const source = ts.createSourceFile(path, readFileSync(join(root, path), "utf8"), ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node) || ts.isTypeAliasDeclaration(node)) return;
    const isSaid = (ts.isCallExpression(node) && /^(?:say|t|tn)$/.test(node.expression.getText(source))) || (ts.isTaggedTemplateExpression(node) && node.tag.getText(source) === "say");
    const text = ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) ? node.text.trim() : "";
    if (text && !saidLater[path]?.test(text)) {
      const at = `${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${text.replace(/\s+/g, " ").slice(0, 120)}`;
      if ((ts.isJsxText(node) || !isForCode(text)) && inAmerican(text) !== text && !(text in us)) british.push(at);
      if ((ts.isJsxText(node) || !isForCode(text)) && fromAmerica.test(text) && !staysAmerican.test(text)) american.push(at);
      if (pakistani.test(text) && !isChosen(node)) local.push(at);
    }
    if (isSaid) {
      const words = ts.isCallExpression(node) ? node.arguments[0]?.getText(source) : node.getText(source);
      if (words && fromAmerica.test(words)) american.push(`${path}: ${words.slice(0, 120)}`);
      // The values between the words are still looked at.
      if (ts.isCallExpression(node)) node.arguments.slice(1).forEach(visit);
      else if (ts.isTaggedTemplateExpression(node) && ts.isTemplateExpression(node.template)) node.template.templateSpans.forEach(({ expression }) => visit(expression));
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
};
[...files("apps/admin/app"), ...files("packages/shared/src")].filter((path) => !readByNobody.test(path)).forEach(look);

describe("the words of the admin", () => {
  it("are British only where say() can change them", () => expect(british).toEqual([]));
  it("are never American by themselves", () => expect(american.join("\n")).toBe(""));
  it("name nothing that only Pakistan knows", () => expect(local).toEqual([]));
});

describe("American English in the store", () => {
  it("has every text that is not the same there", () => {
    const needed = Object.keys(ur).filter((text) => inAmerican(text) !== text && !text.includes("Tawakkalna"));
    expect(us).toEqual(Object.fromEntries(needed.map((text) => [text, inAmerican(text)])));
  });
});
