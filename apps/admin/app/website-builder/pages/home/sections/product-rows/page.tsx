"use client";

import { hrefForLink, linkFromPath, readProductRow, type HeroLink, say } from "@shoppilot/shared";
import { ChosenProducts } from "../../../../../components/ChosenProducts";
import { FieldGrid, MoreSettings } from "../../../../../components/formParts";
import type { PickedProduct } from "../../../../../components/ProductPicker";
import { Select, Toggle } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { useData } from "../../../../../lib/useData";
import type { Category } from "../../../../../products/types";
import type { PageSection } from "../../../../types";
import { ButtonFields } from "../ButtonFields";
import { buttonProblem, choiceOf, optionsOf, titlePlaces, type TitlePlace } from "../settingsOf";
import { PreviewHint, productsIn, ShopBlockPage } from "../ShopBlockPage";
import { RowPicture, type RowPictureProps, type RowProduct } from "./RowPicture";

const sources = [["latest_products", "Newest products"], ["sale_products", "Products on sale"], ["featured_products", "Featured products"], ["category_products", "Products from one category"], ["manual", "Products you choose"]] as const;
type Source = (typeof sources)[number][0];
/** A good title, until the owner writes their own. */
const titles: Record<Source, string> = { latest_products: "New Arrivals", sale_products: "On Sale", get featured_products() { return say("Our Favourites"); }, category_products: "", manual: "Chosen for You" };

const layouts = [["carousel", "Swipe from side to side"], ["grid", "All at once, one below the other"]] as const;
const onComputer = [["4", "4"], ["3", "3"], ["5", "5"]] as const;
const onPhone = [["2", "2"], ["1", "1, large"]] as const;
const rowCounts = [["1", "1"], ["2", "2"], ["3", "3"]] as const;
const inRow = [["10", "10"], ["6", "6"], ["8", "8"], ["12", "12"]] as const;
const cards = [["editorial", "Photo, name and price"], ["standard", "The category too"], ["compact", "Small letters"]] as const;
/** All at once, only the number of products counts. The store keeps it as rows. */
const rowsFor: Record<string, { rows: string; perRow: string }> = Object.fromEntries(
  rowCounts.flatMap(([rows]) => inRow.map(([perRow]) => [String(Number(rows) * Number(perRow)), { rows, perRow }] as const))
);
const numbers = (choices: ReadonlyArray<readonly [string, string]>) => optionsOf(choices).sort(([first], [second]) => Number(first) - Number(second));

type RowForm = {
  source: Source;
  category: string;
  products: PickedProduct[];
  layout: (typeof layouts)[number][0];
  desktopColumns: string;
  mobileColumns: string;
  rows: string;
  perRow: string;
  card: (typeof cards)[number][0];
  heart: boolean;
  quickAdd: boolean;
  cardText: boolean;
  stock: boolean;
  titlePlace: TitlePlace;
  buttonText: string;
  link: HeroLink;
};

const emptyForm: RowForm = { source: "latest_products", category: "", products: [], layout: "carousel", desktopColumns: "4", mobileColumns: "2", rows: "1", perRow: "10", card: "editorial", heart: true, quickAdd: true, cardText: false, stock: false, titlePlace: "center", buttonText: "View all", link: linkFromPath("/products") };

/** The API brings the category along as a record, not only its id. */
const categoryIn = ({ linkedCategory }: PageSection) => (typeof linkedCategory === "string" ? linkedCategory : ((linkedCategory as { _id: string } | null)?._id ?? ""));

const listPath = ({ source, category, products }: Pick<RowForm, "source" | "category" | "products">) => {
  const all = "/api/products?page=1&limit=36&isActive=true";
  if (source === "manual") return products.length ? `${all}&ids=${products.map(({ _id }) => _id).join(",")}` : null;
  if (source === "category_products") return category ? `${all}&category=${category}` : null;
  return source === "sale_products" ? `${all}&onSale=true` : source === "featured_products" ? `${all}&isFeatured=true` : all;
};

export default function ProductRowPage() {
  const { data } = useData<{ items: Category[] }>("/api/categories?page=1&limit=100&isActive=true");
  const categories = data?.items ?? [];
  const titleOf = ({ source, category }: Pick<RowForm, "source" | "category">) => titles[source] || categories.find(({ _id }) => _id === category)?.name || "";

  return (
    <ShopBlockPage<RowForm>
      type="product_grid"
      standardTitle={(form) => titleOf(form) || "New Arrivals"}
      place={30}
      automatic="products"
      empty={emptyForm}
      read={(section) => {
        const { settings } = section;
        const row = readProductRow(section);
        return {
          source: choiceOf(section.dataSource, sources),
          category: categoryIn(section),
          products: productsIn(section),
          layout: row.layout,
          desktopColumns: choiceOf(settings.desktopColumns, onComputer),
          mobileColumns: choiceOf(settings.mobileColumns, onPhone),
          rows: choiceOf(settings.carouselRows, rowCounts, "2"),
          perRow: choiceOf(settings.productsPerRow, inRow),
          card: choiceOf(settings.cardDensity, cards),
          heart: settings.showWishlist !== false,
          quickAdd: settings.showQuickAdd !== false,
          cardText: row.showCardText,
          stock: settings.showStock === true,
          titlePlace: choiceOf(settings.headingAlign, titlePlaces),
          buttonText: section.buttonText,
          link: linkFromPath(section.buttonLink),
          description: settings.showDescription === true ? section.description : ""
        };
      }}
      write={({ title, description, source, category, products, layout, desktopColumns, mobileColumns, rows, perRow, card, heart, quickAdd, cardText, stock, titlePlace, buttonText, link }) => ({
        title: title.trim() || titleOf({ source, category }),
        dataSource: source,
        linkedCategory: source === "category_products" ? category : null,
        linkedProducts: source === "manual" ? products.map(({ _id }) => _id) : [],
        layout,
        buttonText: buttonText.trim(),
        buttonLink: buttonText.trim() ? (hrefForLink(link) ?? "") : "",
        settings: { rowLayout: layout, desktopColumns, mobileColumns, carouselRows: rows, productsPerRow: perRow, cardDensity: card, showWishlist: heart, showQuickAdd: quickAdd, showCardText: cardText, showStock: stock, headingAlign: titlePlace, showDescription: Boolean(description.trim()) }
      })}
      problemOf={({ source, category, products, buttonText, link }) => (source === "category_products" && !category ? "Please choose a category." : source === "manual" && !products.length ? "Please choose at least one product." : buttonProblem(buttonText, link))}
      preview={(form, device) => (
        <RowPreview
          form={form}
          look={{ device, heading: { title: form.title.trim() || titleOf(form) || "New Arrivals", eyebrow: form.subtitle.trim(), description: form.description.trim(), align: form.titlePlace }, linkText: form.buttonText.trim(), columns: { mobile: Number(form.mobileColumns), desktop: Number(form.desktopColumns) }, isGrid: form.layout === "grid", showHeart: form.heart, showQuickAdd: form.quickAdd, showDescription: form.cardText, showStock: form.stock }}
        />
      )}
    >
      {(form, change) => (
        <>
          <Panel title="Which products">
            <div className="space-y-5 p-4 sm:p-5">
              <Select label="Show" value={form.source} onChange={(value) => {
                const source = value as Source;
                // "View all" leads to what the row shows, until the owner chooses another place.
                const isOwnLink = !["/products", "/products?sale=true"].includes(hrefForLink(form.link) ?? "/products");
                change({ source, ...(isOwnLink ? {} : { link: linkFromPath(source === "sale_products" ? "/products?sale=true" : "/products") }) });
              }} options={optionsOf(sources)} />
              {form.source === "category_products" ? <Select label="Category" value={form.category} onChange={(category) => change({ category })} options={[["", data ? "Choose a category" : "Loading…"], ...categories.map(({ _id, name }): [string, string] => [_id, name])]} /> : null}
              {form.source === "manual" ? <ChosenProducts isOrdered label="Products in this row" max={36} value={form.products} onChange={(products) => change({ products })} /> : null}
              {form.source === "featured_products" ? <p className="text-sm leading-6 text-zinc-400">You mark a product as featured on its own page.</p> : null}
            </div>
          </Panel>
          <Panel title="Look">
            <FieldGrid>
              <Select label="How people see them" value={form.layout} onChange={(layout) => change({ layout: layout as RowForm["layout"] })} options={optionsOf(layouts)} />
              <Select label="What stands below a photo" value={form.card} onChange={(card) => change({ card: card as RowForm["card"] })} options={optionsOf(cards)} />
              <Select label="Side by side on a computer" value={form.desktopColumns} onChange={(desktopColumns) => change({ desktopColumns })} options={numbers(onComputer)} />
              <Select label="Side by side on a phone" value={form.mobileColumns} onChange={(mobileColumns) => change({ mobileColumns })} options={numbers(onPhone)} />
              {form.layout === "grid" ? (
                <Select label="How many products at most" value={String(Number(form.rows) * Number(form.perRow))} onChange={(total) => change(rowsFor[total] ?? {})} options={Object.keys(rowsFor).map((total): [string, string] => [total, total])} />
              ) : (
                <>
                  <Select label="Rows" value={form.rows} onChange={(rows) => change({ rows })} options={numbers(rowCounts)} />
                  <Select label="Products in one row" value={form.perRow} onChange={(perRow) => change({ perRow })} options={numbers(inRow)} />
                </>
              )}
            </FieldGrid>
          </Panel>
          <Panel title="Link to more products" hint="It stands beside the title, and below the products on a phone.">
            <div className="p-4 sm:p-5"><ButtonFields label="Words of the link" hint="Leave it empty for no link." placeholder="View all" words={form.buttonText} link={form.link} onChange={({ words, link }) => change({ ...(words === undefined ? {} : { buttonText: words }), ...(link ? { link } : {}) })} /></div>
          </Panel>
          <MoreSettings title="Small details">
            <Toggle label="A heart to save it" checked={form.heart} onChange={(heart) => change({ heart })} />
            <Toggle label="A quick “add to bag” button" checked={form.quickAdd} onChange={(quickAdd) => change({ quickAdd })} />
            <Toggle label="The short text of the product" checked={form.cardText} onChange={(cardText) => change({ cardText })} />
            <Toggle label="How many are left" checked={form.stock} onChange={(stock) => change({ stock })} />
            <Select label="Title" value={form.titlePlace} onChange={(titlePlace) => change({ titlePlace: titlePlace as TitlePlace })} options={optionsOf(titlePlaces)} />
          </MoreSettings>
        </>
      )}
    </ShopBlockPage>
  );
}

/** The products this row would show now, from the store's own list. */
function RowPreview({ form, look }: { form: Pick<RowForm, "source" | "category" | "products" | "rows" | "perRow">; look: Omit<RowPictureProps, "rowsOfProducts"> }) {
  const path = listPath(form);
  const { data, isLoading } = useData<{ items: RowProduct[] }>(path);
  const found = path ? (data?.items ?? []) : [];
  const shown = form.source === "manual" ? form.products.flatMap(({ _id }) => found.filter((product) => product._id === _id)) : found;
  if (shown.length) {
    const inRow = Number(form.perRow);
    const rowsOfProducts = Array.from({ length: Number(form.rows) }, (_, row) => shown.slice(row * inRow, (row + 1) * inRow));
    return <RowPicture {...look} rowsOfProducts={rowsOfProducts} />;
  }
  if (isLoading) return <PreviewHint>Loading…</PreviewHint>;
  if (form.source === "manual") return <PreviewHint>Choose a product to see it here.</PreviewHint>;
  if (!path) return <PreviewHint>Choose a category to see its products here.</PreviewHint>;
  return <PreviewHint>{form.source === "sale_products" ? "Nothing is on sale now." : "No product is in here yet."} Until then, your customers do not see this part.</PreviewHint>;
}
