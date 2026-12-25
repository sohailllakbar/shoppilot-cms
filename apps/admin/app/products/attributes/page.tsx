"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import { ask } from "../../components/AskWindow";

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
    if (!(await ask({ title: `Switch off "${definition.name}"?`, text: "You no longer see it when you add or edit a product. Products keep what they already have.", yes: "Switch off" }))) return;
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
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 pb-24 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Products / Attributes</p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Product Attributes</h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Create reusable product details and customer-selectable options for any store category.</p>
              </div>
              <Link href="/products" className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 sm:w-auto">Back to products</Link>
            </div>
          </section>

          {message ? <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-sm font-semibold text-emerald-400">{message}</div> : null}
          {error ? <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
              <div className="grid gap-3 border-b border-zinc-800 bg-zinc-900 p-5 md:grid-cols-[1fr_220px]">
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search attributes" className="h-12 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
                <select value={type} onChange={(event) => setType(event.target.value)} className="h-12 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">
                  <option value="">All field types</option>
                  {fieldTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>

              <div className="divide-y divide-zinc-800">
                {isLoading ? <div className="p-5 text-sm font-semibold text-zinc-400">Loading attributes...</div> : null}
                {!isLoading && definitions.length === 0 ? <div className="p-8 text-center text-sm font-semibold text-zinc-400">No attribute definitions found. Create one from the form.</div> : null}
                {definitions.map((definition) => (
                  <article key={definition._id} className="grid gap-4 p-5 transition hover:bg-zinc-900/60 lg:grid-cols-[minmax(0,1fr)_180px_150px_120px] lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-white">{definition.name}</h2>
                        {!definition.enabled ? <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs font-bold text-zinc-400">Disabled</span> : null}
                      </div>
                      <p className="mt-1 text-sm leading-6 text-zinc-500">{definition.description || "No description"}</p>
                    </div>
                    <p className="text-sm font-semibold text-zinc-300">{fieldTypes.find(([value]) => value === definition.type)?.[1] ?? definition.type}</p>
                    <p className="text-sm text-zinc-500">{groupName(definition.group)}</p>
                    <button type="button" onClick={() => void disableDefinition(definition)} disabled={!definition.enabled} className="h-10 rounded-xl border border-red-500/40 bg-red-500/10 px-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40">Disable</button>
                  </article>
                ))}
              </div>
            </div>

            <aside className="space-y-5">
              <form onSubmit={createGroup} className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                  <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Create group</h2>
                  <p className="mt-1 text-sm leading-6 text-zinc-400">Groups organize attributes on product pages.</p>
                </div>
                <div className="space-y-4 p-5">
                  <Input label="Group name" value={groupForm.name} onChange={(value) => setGroupForm((current) => ({ ...current, name: value, slug: current.slug || slugify(value) }))} />
                  <Input label="Slug" value={groupForm.slug} onChange={(value) => setGroupForm((current) => ({ ...current, slug: slugify(value) }))} />
                  <Textarea label="Description" value={groupForm.description} onChange={(value) => setGroupForm((current) => ({ ...current, description: value }))} />
                  <button disabled={isSaving || !groupForm.name.trim()} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500">Create group</button>
                </div>
              </form>

              <form onSubmit={createDefinition} className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-5">
                  <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">Create attribute</h2>
                  <p className="mt-1 text-sm leading-6 text-zinc-400">Use plain names like Material, Warranty, Weight, Shade, Storage, Author, or Ingredients.</p>
                </div>
                <div className="space-y-4 p-5">
                  <Input label="Attribute name" value={definitionForm.name} onChange={(value) => setDefinitionForm((current) => ({ ...current, name: value, slug: current.slug || slugify(value) }))} />
                  <Input label="Slug" value={definitionForm.slug} onChange={(value) => setDefinitionForm((current) => ({ ...current, slug: slugify(value) }))} />
                  <Textarea label="Description" value={definitionForm.description} onChange={(value) => setDefinitionForm((current) => ({ ...current, description: value }))} />
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-zinc-300">Field type</span>
                    <select value={definitionForm.type} onChange={(event) => setDefinitionForm((current) => ({ ...current, type: event.target.value as FieldType }))} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">
                      {fieldTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-zinc-300">Group</span>
                    <select value={definitionForm.group} onChange={(event) => setDefinitionForm((current) => ({ ...current, group: event.target.value }))} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">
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
                  <button disabled={isSaving || !definitionForm.name.trim()} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500">Create attribute</button>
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
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 accent-emerald-500" />
      {label}
    </label>
  );
}
