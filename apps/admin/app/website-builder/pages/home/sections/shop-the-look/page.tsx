"use client";

import { readLookPoints, readLookRatio, type LookPoint } from "@shoppilot/shared";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { PhotosField } from "../../../../../components/PhotosField";
import { ProductPhoto, ProductPicker, type PickedProduct } from "../../../../../components/ProductPicker";
import { RowButton } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { productsIn, ShopBlockPage } from "../ShopBlockPage";

const mostProducts = 8;

type Look = { image: string; ratio: number; products: PickedProduct[]; points: LookPoint[] };

/** Every product has a dot. One without a place yet starts in the middle, under the one before. */
const allPoints = (products: PickedProduct[], points: LookPoint[]) =>
  products.map((product, index) => points.find((point) => point.product === product._id) ?? { product: product._id, x: 50, y: 20 + (index % 6) * 12 });

export default function ShopTheLookPage() {
  const [isUploading, setIsUploading] = useState(false);

  return (
    <ShopBlockPage<Look>
      type="shop_look"
      standardTitle="Shop the Look"
      place={45}
      empty={{ image: "", ratio: 0.8, products: [], points: [] }}
      isUploading={isUploading}
      read={(section) => {
        const products = productsIn(section);
        return { image: section.image, ratio: readLookRatio(section.settings.ratio), products, points: allPoints(products, readLookPoints(section.settings.points, products.map(({ _id }) => _id))) };
      }}
      write={({ image, ratio, products, points }) => ({ image, linkedProducts: products.map(({ _id }) => _id), settings: { ratio, points } })}
      problemOf={({ image, products }) => (!image ? "Please add a photo." : !products.length ? "Please add a product that is on the photo." : "")}
    >
      {(form, change) => (
        <>
          <Panel title="1. The photo" hint="A photo of someone wearing your clothes works best.">
            <div className="p-4 sm:p-5">
              <PhotosField single label="Photo" value={form.image ? [form.image] : []} onChange={([image = ""]) => change({ image })} onUploadingChange={setIsUploading} />
            </div>
          </Panel>

          <Panel title="2. The products on it" hint={`Up to ${mostProducts}. Shoppers can add each one to their bag.`}>
            <div className="space-y-4 p-4 sm:p-5">
              {form.products.length ? (
                <ol className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
                  {form.products.map((product, index) => (
                    <li key={product._id} className="flex items-center gap-3 p-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500 text-sm font-bold text-zinc-950">{index + 1}</span>
                      <ProductPhoto product={product} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 break-words text-sm font-semibold text-strong">{product.name}</span>
                        {product.isActive === false ? <span className="text-sm text-amber-300">Hidden in your store, so shoppers do not see it here</span> : null}
                      </span>
                      <RowButton danger onClick={() => change(({ products, points }) => ({ products: products.filter(({ _id }) => _id !== product._id), points: points.filter((point) => point.product !== product._id) }))}>Remove</RowButton>
                    </li>
                  ))}
                </ol>
              ) : null}
              {form.products.length < mostProducts ? (
                <ProductPicker
                  label="Add a product"
                  chosenIds={form.products.map(({ _id }) => _id)}
                  onPick={({ _id, name, images, isActive }) =>
                    change(({ products, points }) => {
                      const next = [...products, { _id, name, images, isActive }];
                      return { products: next, points: allPoints(next, points) };
                    })
                  }
                />
              ) : (
                <p className="text-sm leading-6 text-zinc-400">That is the most one photo can have.</p>
              )}
            </div>
          </Panel>

          {form.image && form.products.length ? (
            <Panel title="3. Show where each product is" hint="Pull each number to its product. With a keyboard, use the arrow keys.">
              <div className="p-4 sm:p-5">
                <LookPhoto look={form} onMeasure={(ratio) => change(({ ratio: current }) => (Math.abs(current - ratio) > 0.002 ? { ratio } : {}))} onMove={(moved) => change(({ points }) => ({ points: points.map((point) => (point.product === moved.product ? moved : point)) }))} />
              </div>
            </Panel>
          ) : null}
        </>
      )}
    </ShopBlockPage>
  );
}

const inPhoto = (value: number) => Math.round(Math.min(97, Math.max(3, value)) * 10) / 10;

function LookPhoto({ look, onMeasure, onMove }: { look: Look; onMeasure: (ratio: number) => void; onMove: (point: LookPoint) => void }) {
  const photoRef = useRef<HTMLDivElement>(null);

  const drag = (point: LookPoint) => (event: PointerEvent) => {
    const box = photoRef.current?.getBoundingClientRect();
    if (event.buttons !== 1 || !box) return;
    onMove({ ...point, x: inPhoto(((event.clientX - box.left) / box.width) * 100), y: inPhoto(((event.clientY - box.top) / box.height) * 100) });
  };

  const press = (point: LookPoint) => (event: KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 2;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!by) return;
    event.preventDefault();
    onMove({ ...point, x: inPhoto(point.x + by[0]!), y: inPhoto(point.y + by[1]!) });
  };

  return (
    <div ref={photoRef} className="relative mx-auto overflow-hidden rounded-xl bg-zinc-900" style={{ aspectRatio: look.ratio, maxWidth: `${Math.round(620 * look.ratio)}px` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={look.image} alt="Your photo" draggable={false} onLoad={({ currentTarget: photo }) => onMeasure(Math.round(readLookRatio(photo.naturalWidth / photo.naturalHeight) * 1000) / 1000)} className="h-full w-full select-none object-cover" />
      {look.products.map((product, index) => {
        const point = look.points.find((item) => item.product === product._id);
        return point ? (
          <button
            key={product._id}
            type="button"
            aria-label={`${index + 1}. ${product.name}: ${Math.round(point.x)}% from the left, ${Math.round(point.y)}% from the top`}
            onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
            onPointerMove={drag(point)}
            onKeyDown={press(point)}
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            className="absolute grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-full outline-none active:cursor-grabbing focus-visible:ring-4 focus-visible:ring-emerald-400"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full own-colours border-2 border-white bg-emerald-500 text-sm font-bold text-zinc-950 shadow-[0_2px_8px_rgba(0,0,0,0.5)]">{index + 1}</span>
          </button>
        ) : null;
      })}
    </div>
  );
}
