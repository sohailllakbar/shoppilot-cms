"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";

type FieldType = "text" | "textarea" | "number" | "boolean" | "select" | "multiSelect" | "color" | "measurement" | "url";

type AttributeGroup = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  order: number;
  enabled: boolean;
};

type AttributeDefinition = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  type: FieldType;
  group?: AttributeGroup | string | null;
  choices: Array<{ id: string; label: string; value: string; colorHex?: string; enabled: boolean; order: number }>;
  required: boolean;
  filterable: boolean;
  searchable: boolean;
  comparable: boolean;
  useForVariants: boolean;
  showOnStorefront: boolean;
  enabled: boolean;
};

type ListResponse<TItem> = {
  items: TItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

const fieldTypes: Array<[FieldType, string]> = [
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

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const splitChoices = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((label, order) => ({ id: slugify(label) || `choice-${order + 1}`, label, value: slugify(label) || label.toLowerCase(), enabled: true, order }));

const groupName = (group: AttributeDefinition["group"]) => (typeof group === "object" && group ? group.name : "Ungrouped");

export default function ProductAttributesPage() {
  const [definitions, setDefinitions] = useState<AttributeDefinition[]>([]);
  const [groups, setGroups] = useState<AttributeGroup[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [definitionForm, setDefinitionForm] = useState({
    name: "",
    slug: "",
    description: "",
    type: "text" as FieldType,
    group: "",
    choices: "",
    required: false,
    useForVariants: false,
    showOnStorefront: true,
    filterable: false,
    searchable: false,
    comparable: false
  });
  const [groupForm, setGroupForm] = useState({ name: "", slug: "", description: "" });

  const definitionQuery = useMemo(() => {
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (search.trim()) params.set("search", search.trim());
    if (type) params.set("type", type);
    return params.toString();
  }, [search, type]);

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [definitionResponse, groupResponse] = await Promise.all([
        apiFetch<ListResponse<AttributeDefinition>>(`/api/product-attributes/definitions?${definitionQuery}`),
        apiFetch<ListResponse<AttributeGroup>>("/api/product-attributes/groups?page=1&limit=100")
      ]);
      setDefinitions(definitionResponse.data?.items ?? []);
      setGroups(groupResponse.data?.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load attributes");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [definitionQuery]);

  const createGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      await apiFetch("/api/product-attributes/groups", {
        method: "POST",
        body: JSON.stringify({ ...groupForm, slug: groupForm.slug || slugify(groupForm.name) })
      });
      setGroupForm({ name: "", slug: "", description: "" });
      setMessage("Attribute group created.");
      await loadData();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create group");
    } finally {
      setIsSaving(false);
    }
  };

  const createDefinition = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      await apiFetch("/api/product-attributes/definitions", {
        method: "POST",
        body: JSON.stringify({
          ...definitionForm,
          slug: definitionForm.slug || slugify(definitionForm.name),
          group: definitionForm.group || null,
          choices: ["select", "multiSelect", "color"].includes(definitionForm.type) ? splitChoices(definitionForm.choices) : []
        })
      });
      setDefinitionForm({ name: "", slug: "", description: "", type: "text", group: "", choices: "", required: false, useForVariants: false, showOnStorefront: true, filterable: false, searchable: false, comparable: false });
      setMessage("Attribute definition created.");
      await loadData();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create definition");
    } finally {
      setIsSaving(false);
    }
  };

  const disableDefinition = async (definition: AttributeDefinition) => {
    if (!window.confirm(`Disable "${definition.name}"? Products keep their saved values.`)) return;
    setError("");
    setMessage("");
    try {
      await apiFetch(`/api/product-attributes/definitions/${definition._id}`, { method: "DELETE" });
      setMessage("Attribute definition disabled. Product values are preserved.");
      await loadData();
    } catch (disableError) {
      setError(disableError instanceof Error ? disableError.message : "Unable to disable definition");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1500px] space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.16em] text-slate-400">Products</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Product Attributes</h1>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">Create reusable product details and customer-selectable options for any store category.</p>
            </div>
            <Link href="/products" className="w-fit rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Back to products</Link>
          </section>

          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}

          <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_220px]">
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search attributes" className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
                <select value={type} onChange={(event) => setType(event.target.value)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                  <option value="">All field types</option>
                  {fieldTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>

              <div className="divide-y divide-slate-200">
                {isLoading ? <div className="p-5 text-sm text-slate-500">Loading attributes...</div> : null}
                {!isLoading && definitions.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">No attribute definitions found. Create one from the form.</div> : null}
                {definitions.map((definition) => (
                  <article key={definition._id} className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_180px_150px_120px] lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-950">{definition.name}</h2>
                        {!definition.enabled ? <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-500">Disabled</span> : null}
                      </div>
                      <p className="mt-1 text-sm leading-6 text-slate-500">{definition.description || "No description"}</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-600">{fieldTypes.find(([value]) => value === definition.type)?.[1] ?? definition.type}</p>
                    <p className="text-sm text-slate-500">{groupName(definition.group)}</p>
                    <button type="button" onClick={() => void disableDefinition(definition)} disabled={!definition.enabled} className="h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">Disable</button>
                  </article>
                ))}
              </div>
            </div>

            <aside className="space-y-5">
              <form onSubmit={createGroup} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-950">Create group</h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">Groups organize attributes on product pages.</p>
                <div className="mt-4 space-y-3">
                  <Input label="Group name" value={groupForm.name} onChange={(value) => setGroupForm((current) => ({ ...current, name: value, slug: current.slug || slugify(value) }))} />
                  <Input label="Slug" value={groupForm.slug} onChange={(value) => setGroupForm((current) => ({ ...current, slug: slugify(value) }))} />
                  <Textarea label="Description" value={groupForm.description} onChange={(value) => setGroupForm((current) => ({ ...current, description: value }))} />
                  <button disabled={isSaving || !groupForm.name.trim()} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white disabled:bg-slate-300">Create group</button>
                </div>
              </form>

              <form onSubmit={createDefinition} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-950">Create attribute</h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">Use plain names like Material, Warranty, Weight, Shade, Storage, Author, or Ingredients.</p>
                <div className="mt-4 space-y-3">
                  <Input label="Attribute name" value={definitionForm.name} onChange={(value) => setDefinitionForm((current) => ({ ...current, name: value, slug: current.slug || slugify(value) }))} />
                  <Input label="Slug" value={definitionForm.slug} onChange={(value) => setDefinitionForm((current) => ({ ...current, slug: slugify(value) }))} />
                  <Textarea label="Description" value={definitionForm.description} onChange={(value) => setDefinitionForm((current) => ({ ...current, description: value }))} />
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">Field type</span>
                    <select value={definitionForm.type} onChange={(event) => setDefinitionForm((current) => ({ ...current, type: event.target.value as FieldType }))} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                      {fieldTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">Group</span>
                    <select value={definitionForm.group} onChange={(event) => setDefinitionForm((current) => ({ ...current, group: event.target.value }))} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                      <option value="">Ungrouped</option>
                      {groups.map((group) => <option key={group._id} value={group._id}>{group.name}</option>)}
                    </select>
                  </label>
                  {["select", "multiSelect", "color"].includes(definitionForm.type) ? <Input label="Choices, comma separated" value={definitionForm.choices} onChange={(value) => setDefinitionForm((current) => ({ ...current, choices: value }))} /> : null}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Toggle label="Show on product page" checked={definitionForm.showOnStorefront} onChange={(value) => setDefinitionForm((current) => ({ ...current, showOnStorefront: value }))} />
                    <Toggle label="Use as customer option" checked={definitionForm.useForVariants} onChange={(value) => setDefinitionForm((current) => ({ ...current, useForVariants: value }))} />
                    <Toggle label="Required" checked={definitionForm.required} onChange={(value) => setDefinitionForm((current) => ({ ...current, required: value }))} />
                    <Toggle label="Future filter" checked={definitionForm.filterable} onChange={(value) => setDefinitionForm((current) => ({ ...current, filterable: value }))} />
                  </div>
                  <button disabled={isSaving || !definitionForm.name.trim()} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white disabled:bg-slate-300">Create attribute</button>
                </div>
              </form>
            </aside>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
      {label}
    </label>
  );
}
