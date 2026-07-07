// "use client";

// import type { ProductAttributeFieldType, ProductAttributeValue, ProductOption, ProductVariant, ProductVariantOptionValue } from "./types";

// const slugify = (value: string) =>
//   value
//     .toLowerCase()
//     .trim()
//     .replace(/[^a-z0-9]+/g, "-")
//     .replace(/^-+|-+$/g, "");

// const splitList = (value: string) =>
//   value
//     .split(",")
//     .map((item) => item.trim())
//     .filter(Boolean);

// const fieldTypes: Array<[ProductAttributeFieldType, string]> = [
//   ["text", "Short text"],
//   ["textarea", "Long text"],
//   ["number", "Number"],
//   ["boolean", "Yes / No"],
//   ["select", "Single choice"],
//   ["multiSelect", "Multiple choices"],
//   ["color", "Colour"],
//   ["measurement", "Measurement"],
//   ["url", "Link"]
// ];

// const optionTypes: Array<[ProductOption["type"], string]> = [
//   ["button", "Button / pill"],
//   ["select", "Dropdown"],
//   ["color", "Colour swatches"]
// ];

// const createId = (label: string, fallback: string) => slugify(label) || fallback;

// const buildOptionSignature = (optionValues: ProductVariantOptionValue[]) =>
//   optionValues
//     .map((value) => `${value.optionId}:${value.valueId}`)
//     .sort()
//     .join("|");

// const buildVariantCombinations = (options: ProductOption[]) => {
//   const activeOptions = options
//     .filter((option) => option.showOnStorefront !== false)
//     .sort((a, b) => a.order - b.order)
//     .map((option) => ({
//       ...option,
//       choices: option.choices.filter((choice) => choice.enabled !== false)
//     }))
//     .filter((option) => option.choices.length > 0);

//   if (!activeOptions.length) return [];

//   return activeOptions.reduce<ProductVariantOptionValue[][]>((combinations, option) => {
//     const nextValues = option.choices.map((choice) => ({
//       optionId: option.id,
//       optionLabel: option.name,
//       valueId: choice.id,
//       valueLabel: choice.label
//     }));

//     if (!combinations.length) return nextValues.map((value) => [value]);

//     return combinations.flatMap((combination) => nextValues.map((value) => [...combination, value]));
//   }, []);
// };

// const generateVariants = ({
//   options,
//   existingVariants,
//   baseSku,
//   baseStock
// }: {
//   options: ProductOption[];
//   existingVariants: ProductVariant[];
//   baseSku: string;
//   baseStock: number;
// }) => {
//   const combinations = buildVariantCombinations(options);
//   if (!combinations.length) return { variants: existingVariants, message: "Add customer options before generating variants." };
//   if (combinations.length > 120) return { variants: existingVariants, message: `This would create ${combinations.length} variants. Reduce choices before generating.` };

//   const existingBySignature = new Map(existingVariants.map((variant) => [variant.optionSignature, variant]));
//   const variants = combinations.map((optionValues, index) => {
//     const optionSignature = buildOptionSignature(optionValues);
//     const existing = existingBySignature.get(optionSignature);
//     const title = optionValues.map((value) => value.valueLabel).join(" / ");

//     return {
//       id: existing?.id ?? `variant-${optionValues.map((value) => value.valueId).join("-")}`,
//       title,
//       optionSignature,
//       optionValues,
//       sku: existing?.sku ?? `${baseSku || "SKU"}-${String(index + 1).padStart(2, "0")}`,
//       price: existing?.price ?? null,
//       discountPrice: existing?.discountPrice ?? null,
//       stock: existing?.stock ?? baseStock,
//       image: existing?.image ?? "",
//       enabled: existing?.enabled ?? true
//     };
//   });

//   return { variants, message: `${variants.length} variants generated from current options.` };
// };

// const normalizeAttributeValue = (type: ProductAttributeFieldType, value: string) => {
//   if (type === "number") return Number(value || 0);
//   if (type === "boolean") return value === "true";
//   if (type === "multiSelect") return splitList(value);
//   if (type === "measurement") return null;
//   return value;
// };

// const attributeValueToString = (attribute: ProductAttributeValue) => {
//   if (attribute.type === "measurement") return attribute.measurement?.value === undefined ? "" : String(attribute.measurement.value);
//   if (Array.isArray(attribute.value)) return attribute.value.join(", ");
//   if (typeof attribute.value === "boolean") return attribute.value ? "true" : "false";
//   return attribute.value === null || attribute.value === undefined ? "" : String(attribute.value);
// };

// export function ProductAttributesEditor({
//   attributes,
//   options,
//   variants,
//   baseSku,
//   baseStock,
//   onAttributesChange,
//   onOptionsChange,
//   onVariantsChange
// }: {
//   attributes: ProductAttributeValue[];
//   options: ProductOption[];
//   variants: ProductVariant[];
//   baseSku: string;
//   baseStock: number;
//   onAttributesChange: (attributes: ProductAttributeValue[]) => void;
//   onOptionsChange: (options: ProductOption[]) => void;
//   onVariantsChange: (variants: ProductVariant[]) => void;
// }) {
//   const variantCombinationCount = buildVariantCombinations(options).length;
//   const variantSummary = variantCombinationCount
//     ? `${variantCombinationCount} possible purchasable combination${variantCombinationCount === 1 ? "" : "s"}`
//     : "Add options to create purchasable combinations.";

//   const addAttribute = () => {
//     const order = attributes.length;
//     onAttributesChange([
//       ...attributes,
//       {
//         id: `custom-attribute-${Date.now()}`,
//         key: `custom-attribute-${order + 1}`,
//         label: "New product detail",
//         type: "text",
//         groupLabel: "General",
//         value: "",
//         measurement: null,
//         unit: "",
//         showOnStorefront: true,
//         useForVariants: false,
//         order,
//         source: "custom"
//       }
//     ]);
//   };

//   const updateAttribute = (index: number, patch: Partial<ProductAttributeValue>) => {
//     onAttributesChange(attributes.map((attribute, currentIndex) => {
//       if (currentIndex !== index) return attribute;
//       const next = { ...attribute, ...patch };
//       if (patch.label && !attribute.key) next.key = createId(patch.label, attribute.id);
//       if (patch.type && patch.type !== attribute.type) {
//         next.value = patch.type === "boolean" ? false : patch.type === "multiSelect" ? [] : "";
//         next.measurement = patch.type === "measurement" ? { value: 0, unit: attribute.unit || "cm" } : null;
//       }
//       return next;
//     }));
//   };

//   const removeAttribute = (index: number) => {
//     onAttributesChange(attributes.filter((_, currentIndex) => currentIndex !== index).map((attribute, order) => ({ ...attribute, order })));
//   };

//   const moveAttribute = (index: number, direction: -1 | 1) => {
//     const targetIndex = index + direction;
//     if (targetIndex < 0 || targetIndex >= attributes.length) return;
//     const next = [...attributes];
//     const current = next[index];
//     const target = next[targetIndex];
//     if (!current || !target) return;
//     next[index] = target;
//     next[targetIndex] = current;
//     onAttributesChange(next.map((attribute, order) => ({ ...attribute, order })));
//   };

//   const addOption = () => {
//     const order = options.length;
//     onOptionsChange([
//       ...options,
//       {
//         id: `custom-option-${Date.now()}`,
//         name: "New option",
//         key: `custom-option-${order + 1}`,
//         type: "button",
//         required: true,
//         showOnStorefront: true,
//         supportLabel: "",
//         supportUrl: "",
//         order,
//         choices: [
//           { id: "option-1", label: "Option 1", value: "option-1", order: 0, enabled: true },
//           { id: "option-2", label: "Option 2", value: "option-2", order: 1, enabled: true }
//         ],
//         source: "custom"
//       }
//     ]);
//   };

//   const updateOption = (index: number, patch: Partial<ProductOption>) => {
//     onOptionsChange(options.map((option, currentIndex) => {
//       if (currentIndex !== index) return option;
//       const next = { ...option, ...patch };
//       if (patch.name && !option.key) next.key = createId(patch.name, option.id);
//       return next;
//     }));
//   };

//   const updateOptionChoices = (index: number, value: string) => {
//     const choices = splitList(value).map((label, order) => ({
//       id: createId(label, `choice-${order + 1}`),
//       label,
//       value: createId(label, `choice-${order + 1}`),
//       order,
//       enabled: true
//     }));
//     updateOption(index, { choices });
//   };

//   const removeOption = (index: number) => {
//     onOptionsChange(options.filter((_, currentIndex) => currentIndex !== index).map((option, order) => ({ ...option, order })));
//   };

//   const runVariantGeneration = () => {
//     const result = generateVariants({ options, existingVariants: variants, baseSku, baseStock });
//     window.alert(result.message);
//     onVariantsChange(result.variants);
//   };

//   const updateVariant = (index: number, patch: Partial<ProductVariant>) => {
//     onVariantsChange(variants.map((variant, currentIndex) => (currentIndex === index ? { ...variant, ...patch } : variant)));
//   };

//   return (
//     <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//       <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
//         <div>
//           <p className="text-sm font-black uppercase tracking-[0.16em] text-slate-400">Attributes and Options</p>
//           <h2 className="mt-1 text-lg font-semibold text-slate-950">Product details customers understand</h2>
//           <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
//             Add specifications, materials, dimensions, and customer-selectable options. Attributes describe the product; options are choices customers select before buying.
//           </p>
//         </div>
//         <div className="flex flex-wrap gap-2">
//           <button type="button" onClick={addAttribute} className="h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//             Add product detail
//           </button>
//           <button type="button" onClick={addOption} className="h-10 rounded-lg bg-slate-950 px-3 text-sm font-semibold text-white hover:bg-slate-800">
//             Add customer option
//           </button>
//         </div>
//       </div>

//       <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(340px,0.65fr)]">
//         <div className="space-y-3">
//           <div>
//             <h3 className="text-sm font-black text-slate-950">Attributes</h3>
//             <p className="mt-1 text-xs leading-5 text-slate-500">These appear as product specifications when visible and filled.</p>
//           </div>
//           {attributes.length ? attributes.map((attribute, index) => (
//             <div key={attribute.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
//               <div className="grid gap-3 lg:grid-cols-[1fr_150px_1fr_120px]">
//                 <Input label="Label" value={attribute.label} onChange={(value) => updateAttribute(index, { label: value, key: createId(value, attribute.id) })} />
//                 <label className="block">
//                   <span className="mb-2 block text-xs font-black uppercase tracking-[0.12em] text-slate-500">Type</span>
//                   <select value={attribute.type} onChange={(event) => updateAttribute(index, { type: event.target.value as ProductAttributeFieldType })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
//                     {fieldTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
//                   </select>
//                 </label>
//                 <AttributeValueInput attribute={attribute} onChange={(value, unit) => updateAttribute(index, {
//                   value: normalizeAttributeValue(attribute.type, value),
//                   measurement: attribute.type === "measurement" ? { value: Number(value || 0), unit } : null,
//                   unit
//                 })} />
//                 <Input label="Group" value={attribute.groupLabel || ""} onChange={(value) => updateAttribute(index, { groupLabel: value })} />
//               </div>
//               <div className="mt-3 flex flex-wrap items-center gap-2">
//                 <Toggle label="Show on product page" checked={attribute.showOnStorefront} onChange={(value) => updateAttribute(index, { showOnStorefront: value })} />
//                 <button type="button" onClick={() => moveAttribute(index, -1)} disabled={index === 0} className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 disabled:opacity-40">Move up</button>
//                 <button type="button" onClick={() => moveAttribute(index, 1)} disabled={index === attributes.length - 1} className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 disabled:opacity-40">Move down</button>
//                 <button type="button" onClick={() => removeAttribute(index)} className="h-9 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-600 hover:bg-red-50">Remove</button>
//               </div>
//             </div>
//           )) : <EmptyText text="No custom product details yet. Add material, dimensions, ingredients, warranty, author, or any useful product specification." />}
//         </div>

//         <div className="space-y-3">
//           <div>
//             <h3 className="text-sm font-black text-slate-950">Customer-selectable options</h3>
//             <p className="mt-1 text-xs leading-5 text-slate-500">Use for size, colour, storage, shade, width, or any choice a customer must select.</p>
//           </div>
//           {options.length ? options.map((option, index) => (
//             <div key={option.id} className="rounded-xl border border-slate-200 bg-white p-3">
//               <div className="grid gap-3">
//                 <Input label="Option name" value={option.name} onChange={(value) => updateOption(index, { name: value, key: createId(value, option.id) })} />
//                 <label className="block">
//                   <span className="mb-2 block text-xs font-black uppercase tracking-[0.12em] text-slate-500">Display style</span>
//                   <select value={option.type} onChange={(event) => updateOption(index, { type: event.target.value as ProductOption["type"] })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
//                     {optionTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
//                   </select>
//                 </label>
//                 <Input label="Choices, comma separated" value={option.choices.map((choice) => choice.label).join(", ")} onChange={(value) => updateOptionChoices(index, value)} />
//               </div>
//               <div className="mt-3 flex flex-wrap items-center gap-2">
//                 <Toggle label="Required before add to cart" checked={option.required} onChange={(value) => updateOption(index, { required: value })} />
//                 <Toggle label="Show on storefront" checked={option.showOnStorefront} onChange={(value) => updateOption(index, { showOnStorefront: value })} />
//                 <button type="button" onClick={() => removeOption(index)} className="h-9 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-600 hover:bg-red-50">Remove option</button>
//               </div>
//             </div>
//           )) : <EmptyText text="No customer options yet. Legacy sizes and colours will still work on the storefront." />}
//         </div>
//       </div>

//       <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
//         <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
//           <div>
//             <p className="text-sm font-black text-slate-950">Variants</p>
//             <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
//               Variants are purchasable combinations such as Black / Medium or 256 GB / Silver. Each row can have its own SKU, stock, image, and optional price override.
//             </p>
//             <p className={`mt-2 text-xs font-bold ${variantCombinationCount > 120 ? "text-red-600" : "text-slate-500"}`}>{variantSummary}</p>
//           </div>
//           <button type="button" onClick={runVariantGeneration} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-bold text-white hover:bg-slate-800">
//             Generate variants
//           </button>
//         </div>

//         {variants.length ? (
//           <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
//             <div className="hidden grid-cols-[minmax(180px,1.2fr)_130px_110px_110px_90px_1fr_92px] gap-3 border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-slate-500 xl:grid">
//               <span>Combination</span>
//               <span>SKU</span>
//               <span>Price</span>
//               <span>Discount</span>
//               <span>Stock</span>
//               <span>Image URL</span>
//               <span>Status</span>
//             </div>
//             <div className="divide-y divide-slate-100">
//               {variants.map((variant, index) => (
//                 <div key={variant.id} className="grid gap-3 px-3 py-3 xl:grid-cols-[minmax(180px,1.2fr)_130px_110px_110px_90px_1fr_92px] xl:items-center">
//                   <div>
//                     <p className="text-sm font-bold text-slate-950">{variant.title}</p>
//                     <p className="mt-1 text-[11px] font-semibold text-slate-400">{variant.optionValues.map((value) => `${value.optionLabel}: ${value.valueLabel}`).join(" | ")}</p>
//                   </div>
//                   <Input label="SKU" value={variant.sku} onChange={(value) => updateVariant(index, { sku: value })} compact />
//                   <Input label="Price" type="number" value={variant.price === null ? "" : String(variant.price)} onChange={(value) => updateVariant(index, { price: value === "" ? null : Number(value) })} compact />
//                   <Input label="Discount" type="number" value={variant.discountPrice === null ? "" : String(variant.discountPrice)} onChange={(value) => updateVariant(index, { discountPrice: value === "" ? null : Number(value) })} compact />
//                   <Input label="Stock" type="number" value={String(variant.stock)} onChange={(value) => updateVariant(index, { stock: Math.max(0, Number(value || 0)) })} compact />
//                   <Input label="Image URL" value={variant.image} onChange={(value) => updateVariant(index, { image: value })} compact />
//                   <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700">
//                     <input type="checkbox" checked={variant.enabled} onChange={(event) => updateVariant(index, { enabled: event.target.checked })} className="h-4 w-4 rounded border-slate-300" />
//                     Active
//                   </label>
//                 </div>
//               ))}
//             </div>
//           </div>
//         ) : <EmptyText text="No variants generated yet. Simple products can still use the base product price, SKU, and stock." />}
//       </div>
//     </section>
//   );
// }

// function AttributeValueInput({ attribute, onChange }: { attribute: ProductAttributeValue; onChange: (value: string, unit: string) => void }) {
//   const value = attributeValueToString(attribute);
//   const unit = attribute.measurement?.unit || attribute.unit || "";

//   if (attribute.type === "textarea") {
//     return (
//       <label className="block">
//         <span className="mb-2 block text-xs font-black uppercase tracking-[0.12em] text-slate-500">Value</span>
//         <textarea value={value} onChange={(event) => onChange(event.target.value, unit)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
//       </label>
//     );
//   }
//   if (attribute.type === "boolean") {
//     return (
//       <label className="block">
//         <span className="mb-2 block text-xs font-black uppercase tracking-[0.12em] text-slate-500">Value</span>
//         <select value={value} onChange={(event) => onChange(event.target.value, unit)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
//           <option value="true">Yes</option>
//           <option value="false">No</option>
//         </select>
//       </label>
//     );
//   }
//   if (attribute.type === "measurement") {
//     return (
//       <div className="grid grid-cols-[1fr_90px] gap-2">
//         <Input label="Value" value={value} type="number" onChange={(nextValue) => onChange(nextValue, unit || "cm")} />
//         <Input label="Unit" value={unit} onChange={(nextUnit) => onChange(value, nextUnit)} />
//       </div>
//     );
//   }
//   return <Input label={attribute.type === "multiSelect" ? "Values, comma separated" : "Value"} value={value} type={attribute.type === "number" ? "number" : "text"} onChange={(nextValue) => onChange(nextValue, unit)} />;
// }

// function Input({ label, value, onChange, type = "text", compact = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; compact?: boolean }) {
//   return (
//     <label className="block">
//       <span className={`mb-2 block text-xs font-black uppercase tracking-[0.12em] text-slate-500 ${compact ? "xl:hidden" : ""}`}>{label}</span>
//       <input value={value} type={type} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
//     </label>
//   );
// }

// function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
//   return (
//     <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700">
//       <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//       {label}
//     </label>
//   );
// }

// function EmptyText({ text }: { text: string }) {
//   return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm leading-6 text-slate-500">{text}</div>;
// }


// above original -- //

"use client";

import type { ProductAttributeFieldType, ProductAttributeValue, ProductOption, ProductVariant, ProductVariantOptionValue } from "./types";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const fieldTypes: Array<[ProductAttributeFieldType, string]> = [
  ["text", "Short text"],
  ["textarea", "Long text"],
  ["number", "Number"],
  ["boolean", "Yes / No"],
  ["select", "Single choice"],
  ["multiSelect", "Multiple choices"],
  ["color", "Colour"],
  ["measurement", "Measurement"],
  ["url", "Link"]
];

const optionTypes: Array<[ProductOption["type"], string]> = [
  ["button", "Button / pill"],
  ["select", "Dropdown"],
  ["color", "Colour swatches"]
];

const createId = (label: string, fallback: string) => slugify(label) || fallback;

const buildOptionSignature = (optionValues: ProductVariantOptionValue[]) =>
  optionValues
    .map((value) => `${value.optionId}:${value.valueId}`)
    .sort()
    .join("|");

const buildVariantCombinations = (options: ProductOption[]) => {
  const activeOptions = options
    .filter((option) => option.showOnStorefront !== false)
    .sort((a, b) => a.order - b.order)
    .map((option) => ({
      ...option,
      choices: option.choices.filter((choice) => choice.enabled !== false)
    }))
    .filter((option) => option.choices.length > 0);

  if (!activeOptions.length) return [];

  return activeOptions.reduce<ProductVariantOptionValue[][]>((combinations, option) => {
    const nextValues = option.choices.map((choice) => ({
      optionId: option.id,
      optionLabel: option.name,
      valueId: choice.id,
      valueLabel: choice.label
    }));

    if (!combinations.length) return nextValues.map((value) => [value]);

    return combinations.flatMap((combination) => nextValues.map((value) => [...combination, value]));
  }, []);
};

const generateVariants = ({
  options,
  existingVariants,
  baseSku,
  baseStock
}: {
  options: ProductOption[];
  existingVariants: ProductVariant[];
  baseSku: string;
  baseStock: number;
}) => {
  const combinations = buildVariantCombinations(options);
  if (!combinations.length) return { variants: existingVariants, message: "Add customer options before generating variants." };
  if (combinations.length > 120) return { variants: existingVariants, message: `This would create ${combinations.length} variants. Reduce choices before generating.` };

  const existingBySignature = new Map(existingVariants.map((variant) => [variant.optionSignature, variant]));
  const variants = combinations.map((optionValues, index) => {
    const optionSignature = buildOptionSignature(optionValues);
    const existing = existingBySignature.get(optionSignature);
    const title = optionValues.map((value) => value.valueLabel).join(" / ");

    return {
      id: existing?.id ?? `variant-${optionValues.map((value) => value.valueId).join("-")}`,
      title,
      optionSignature,
      optionValues,
      sku: existing?.sku ?? `${baseSku || "SKU"}-${String(index + 1).padStart(2, "0")}`,
      price: existing?.price ?? null,
      discountPrice: existing?.discountPrice ?? null,
      stock: existing?.stock ?? baseStock,
      image: existing?.image ?? "",
      enabled: existing?.enabled ?? true
    };
  });

  return { variants, message: `${variants.length} variants generated from current options.` };
};

const normalizeAttributeValue = (type: ProductAttributeFieldType, value: string) => {
  if (type === "number") return Number(value || 0);
  if (type === "boolean") return value === "true";
  if (type === "multiSelect") return splitList(value);
  if (type === "measurement") return null;
  return value;
};

const attributeValueToString = (attribute: ProductAttributeValue) => {
  if (attribute.type === "measurement") return attribute.measurement?.value === undefined ? "" : String(attribute.measurement.value);
  if (Array.isArray(attribute.value)) return attribute.value.join(", ");
  if (typeof attribute.value === "boolean") return attribute.value ? "true" : "false";
  return attribute.value === null || attribute.value === undefined ? "" : String(attribute.value);
};

export function ProductAttributesEditor({
  attributes,
  options,
  variants,
  baseSku,
  baseStock,
  onAttributesChange,
  onOptionsChange,
  onVariantsChange
}: {
  attributes: ProductAttributeValue[];
  options: ProductOption[];
  variants: ProductVariant[];
  baseSku: string;
  baseStock: number;
  onAttributesChange: (attributes: ProductAttributeValue[]) => void;
  onOptionsChange: (options: ProductOption[]) => void;
  onVariantsChange: (variants: ProductVariant[]) => void;
}) {
  const variantCombinationCount = buildVariantCombinations(options).length;
  const variantSummary = variantCombinationCount
    ? `${variantCombinationCount} possible purchasable combination${variantCombinationCount === 1 ? "" : "s"}`
    : "Add options to create purchasable combinations.";

  const addAttribute = () => {
    const order = attributes.length;
    onAttributesChange([
      ...attributes,
      {
        id: `custom-attribute-${Date.now()}`,
        key: `custom-attribute-${order + 1}`,
        label: "New product detail",
        type: "text",
        groupLabel: "General",
        value: "",
        measurement: null,
        unit: "",
        showOnStorefront: true,
        useForVariants: false,
        order,
        source: "custom"
      }
    ]);
  };

  const updateAttribute = (index: number, patch: Partial<ProductAttributeValue>) => {
    onAttributesChange(attributes.map((attribute, currentIndex) => {
      if (currentIndex !== index) return attribute;
      const next = { ...attribute, ...patch };
      if (patch.label && !attribute.key) next.key = createId(patch.label, attribute.id);
      if (patch.type && patch.type !== attribute.type) {
        next.value = patch.type === "boolean" ? false : patch.type === "multiSelect" ? [] : "";
        next.measurement = patch.type === "measurement" ? { value: 0, unit: attribute.unit || "cm" } : null;
      }
      return next;
    }));
  };

  const removeAttribute = (index: number) => {
    onAttributesChange(attributes.filter((_, currentIndex) => currentIndex !== index).map((attribute, order) => ({ ...attribute, order })));
  };

  const moveAttribute = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= attributes.length) return;
    const next = [...attributes];
    const current = next[index];
    const target = next[targetIndex];
    if (!current || !target) return;
    next[index] = target;
    next[targetIndex] = current;
    onAttributesChange(next.map((attribute, order) => ({ ...attribute, order })));
  };

  const addOption = () => {
    const order = options.length;
    onOptionsChange([
      ...options,
      {
        id: `custom-option-${Date.now()}`,
        name: "New option",
        key: `custom-option-${order + 1}`,
        type: "button",
        required: true,
        showOnStorefront: true,
        supportLabel: "",
        supportUrl: "",
        order,
        choices: [
          { id: "option-1", label: "Option 1", value: "option-1", order: 0, enabled: true },
          { id: "option-2", label: "Option 2", value: "option-2", order: 1, enabled: true }
        ],
        source: "custom"
      }
    ]);
  };

  const updateOption = (index: number, patch: Partial<ProductOption>) => {
    onOptionsChange(options.map((option, currentIndex) => {
      if (currentIndex !== index) return option;
      const next = { ...option, ...patch };
      if (patch.name && !option.key) next.key = createId(patch.name, option.id);
      return next;
    }));
  };

  const updateOptionChoices = (index: number, value: string) => {
    const choices = splitList(value).map((label, order) => ({
      id: createId(label, `choice-${order + 1}`),
      label,
      value: createId(label, `choice-${order + 1}`),
      order,
      enabled: true
    }));
    updateOption(index, { choices });
  };

  const removeOption = (index: number) => {
    onOptionsChange(options.filter((_, currentIndex) => currentIndex !== index).map((option, order) => ({ ...option, order })));
  };

  const runVariantGeneration = () => {
    const result = generateVariants({ options, existingVariants: variants, baseSku, baseStock });
    window.alert(result.message);
    onVariantsChange(result.variants);
  };

  const updateVariant = (index: number, patch: Partial<ProductVariant>) => {
    onVariantsChange(variants.map((variant, currentIndex) => (currentIndex === index ? { ...variant, ...patch } : variant)));
  };

  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-zinc-400">Attributes and Options</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Product Details</h2>
          <p className="mt-3 max-w-3xl text-zinc-400">
            Add specifications, materials, dimensions, and customer-selectable options. 
            Attributes describe the product; options are choices customers select before buying.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            type="button" 
            onClick={addAttribute} 
            className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-6 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition"
          >
            + Add Product Detail
          </button>
          <button 
            type="button" 
            onClick={addOption} 
            className="h-11 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-500 transition"
          >
            + Add Customer Option
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-10 xl:grid-cols-[1fr_0.65fr]">
        {/* Attributes */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white">Attributes</h3>
            <p className="mt-1 text-sm text-zinc-400">These appear as product specifications.</p>
          </div>

          {attributes.length > 0 ? attributes.map((attribute, index) => (
            <div key={attribute.id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
              <div className="grid gap-4 lg:grid-cols-[1fr_150px_1fr_120px]">
                <Input label="Label" value={attribute.label} onChange={(value) => updateAttribute(index, { label: value, key: createId(value, attribute.id) })} />
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-zinc-400">Type</span>
                  <select 
                    value={attribute.type} 
                    onChange={(e) => updateAttribute(index, { type: e.target.value as ProductAttributeFieldType })} 
                    className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-white focus:border-emerald-500"
                  >
                    {fieldTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <AttributeValueInput attribute={attribute} onChange={(value, unit) => updateAttribute(index, {
                  value: normalizeAttributeValue(attribute.type, value),
                  measurement: attribute.type === "measurement" ? { value: Number(value || 0), unit } : null,
                  unit
                })} />
                <Input label="Group" value={attribute.groupLabel || ""} onChange={(value) => updateAttribute(index, { groupLabel: value })} />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Toggle label="Show on product page" checked={attribute.showOnStorefront} onChange={(value) => updateAttribute(index, { showOnStorefront: value })} />
                <button type="button" onClick={() => moveAttribute(index, -1)} disabled={index === 0} className="h-10 rounded-xl border border-zinc-700 px-5 text-sm text-zinc-300 hover:bg-zinc-800">Move Up</button>
                <button type="button" onClick={() => moveAttribute(index, 1)} disabled={index === attributes.length - 1} className="h-10 rounded-xl border border-zinc-700 px-5 text-sm text-zinc-300 hover:bg-zinc-800">Move Down</button>
                <button type="button" onClick={() => removeAttribute(index)} className="h-10 rounded-xl border border-red-900 px-5 text-sm text-red-400 hover:bg-red-950">Remove</button>
              </div>
            </div>
          )) : <EmptyText text="No custom product details yet. Add material, dimensions, ingredients, warranty, author, or any useful product specification." />}
        </div>

        {/* Customer Options */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white">Customer Options</h3>
            <p className="mt-1 text-sm text-zinc-400">Use for size, color, storage, etc.</p>
          </div>

          {options.length > 0 ? options.map((option, index) => (
            <div key={option.id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
              <div className="grid gap-4">
                <Input label="Option Name" value={option.name} onChange={(value) => updateOption(index, { name: value, key: createId(value, option.id) })} />
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-zinc-400">Display Style</span>
                  <select 
                    value={option.type} 
                    onChange={(e) => updateOption(index, { type: e.target.value as ProductOption["type"] })} 
                    className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 text-white focus:border-emerald-500"
                  >
                    {optionTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <Input label="Choices (comma separated)" value={option.choices.map((choice) => choice.label).join(", ")} onChange={(value) => updateOptionChoices(index, value)} />
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Toggle label="Required" checked={option.required} onChange={(value) => updateOption(index, { required: value })} />
                <Toggle label="Show on Storefront" checked={option.showOnStorefront} onChange={(value) => updateOption(index, { showOnStorefront: value })} />
                <button type="button" onClick={() => removeOption(index)} className="h-10 rounded-xl border border-red-900 px-5 text-sm text-red-400 hover:bg-red-950">Remove</button>
              </div>
            </div>
          )) : <EmptyText text="No customer options yet. Legacy sizes and colours will still work on the storefront." />}
        </div>
      </div>

      {/* Variants Section */}
      <div className="mt-12 rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Variants</h3>
            <p className="mt-2 text-sm text-zinc-400">Purchasable combinations generated from options.</p>
            <p className={`mt-3 text-sm font-medium ${variantCombinationCount > 120 ? "text-red-400" : "text-emerald-400"}`}>
              {variantSummary}
            </p>
          </div>
          <button 
            type="button" 
            onClick={runVariantGeneration} 
            className="h-11 rounded-xl bg-emerald-600 px-8 text-sm font-semibold text-white hover:bg-emerald-500 transition"
          >
            Generate Variants
          </button>
        </div>

        {variants.length > 0 ? (
          <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
            <div className="hidden grid-cols-[minmax(180px,1.2fr)_130px_110px_110px_90px_1fr_92px] gap-4 border-b border-zinc-800 bg-zinc-900 px-6 py-4 text-xs font-semibold uppercase tracking-widest text-zinc-400 xl:grid">
              <span>Combination</span>
              <span>SKU</span>
              <span>Price</span>
              <span>Discount</span>
              <span>Stock</span>
              <span>Image URL</span>
              <span>Status</span>
            </div>
            <div className="divide-y divide-zinc-800">
              {variants.map((variant, index) => (
                <div key={variant.id} className="grid gap-4 px-6 py-5 xl:grid-cols-[minmax(180px,1.2fr)_130px_110px_110px_90px_1fr_92px] xl:items-center">
                  <div>
                    <p className="font-medium text-white">{variant.title}</p>
                    <p className="text-xs text-zinc-500 mt-1">{variant.optionValues.map((value) => `${value.optionLabel}: ${value.valueLabel}`).join(" | ")}</p>
                  </div>
                  <Input label="SKU" value={variant.sku} onChange={(value) => updateVariant(index, { sku: value })} compact />
                  <Input label="Price" type="number" value={variant.price === null ? "" : String(variant.price)} onChange={(value) => updateVariant(index, { price: value === "" ? null : Number(value) })} compact />
                  <Input label="Discount" type="number" value={variant.discountPrice === null ? "" : String(variant.discountPrice)} onChange={(value) => updateVariant(index, { discountPrice: value === "" ? null : Number(value) })} compact />
                  <Input label="Stock" type="number" value={String(variant.stock)} onChange={(value) => updateVariant(index, { stock: Math.max(0, Number(value || 0)) })} compact />
                  <Input label="Image URL" value={variant.image} onChange={(value) => updateVariant(index, { image: value })} compact />
                  
                  <label className="flex h-11 items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-zinc-300">
                    <input type="checkbox" checked={variant.enabled} onChange={(e) => updateVariant(index, { enabled: e.target.checked })} className="h-4 w-4 accent-emerald-500" />
                    Active
                  </label>
                </div>
              ))}
            </div>
          </div>
        ) : <EmptyText text="No variants generated yet. Simple products can still use the base product price, SKU, and stock." />}
      </div>
    </section>
  );
}

/* ==================== DARK THEME HELPER COMPONENTS ==================== */

function Input({ label, value, onChange, type = "text", compact = false }: { 
  label: string; 
  value: string; 
  onChange: (value: string) => void; 
  type?: string; 
  compact?: boolean;
}) {
  return (
    <label className="block">
      <span className={`mb-2 block text-sm font-medium text-zinc-400 ${compact ? "xl:hidden" : ""}`}>{label}</span>
      <input 
        value={value} 
        type={type} 
        onChange={(e) => onChange(e.target.value)} 
        className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition" 
      />
    </label>
  );
}

function AttributeValueInput({
  attribute,
  onChange
}: {
  attribute: ProductAttributeValue;
  onChange: (value: string, unit: string) => void;
}) {
  const value = attributeValueToString(attribute);
  const unit = attribute.measurement?.unit ?? attribute.unit ?? "";

  if (attribute.type === "boolean") {
    return (
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-zinc-400">Value</span>
        <select
          value={value || "false"}
          onChange={(event) => onChange(event.target.value, unit)}
          className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
        >
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      </label>
    );
  }

  if (attribute.type === "measurement") {
    return (
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_96px]">
        <Input label="Value" type="number" value={value} onChange={(nextValue) => onChange(nextValue, unit || "cm")} />
        <Input label="Unit" value={unit || "cm"} onChange={(nextUnit) => onChange(value, nextUnit)} />
      </div>
    );
  }

  return (
    <Input
      label="Value"
      value={value}
      onChange={(nextValue) => onChange(nextValue, unit)}
    />
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex h-11 items-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-medium text-zinc-300 cursor-pointer hover:bg-zinc-800 transition">
      <input 
        type="checkbox" 
        checked={checked} 
        onChange={(e) => onChange(e.target.checked)} 
        className="h-4 w-4 accent-emerald-500" 
      />
      {label}
    </label>
  );
}

function EmptyText({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900 p-10 text-center text-sm text-zinc-400">
      {text}
    </div>
  );
}
