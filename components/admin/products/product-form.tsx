"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ImagePlus, Save, Star, Trash2 } from "lucide-react";
import { deleteProductImage, saveProduct, setCoverImage } from "@/app/admin/actions/products";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { Panel } from "@/components/admin/ui";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { CONCENTRATION_LABELS, GENDER_LABELS, ORIGIN_LABELS, slugify } from "@/lib/utils/format";
import type { Brand, Category, Product, ProductImage } from "@/types";

const FAMILY_SUGGESTIONS = ["Amadeirado", "Floral", "Oriental", "Ambarado", "Gourmand", "Cítrico", "Aromático", "Frutado", "Chipre", "Fougère", "Couro", "Aquático"];

export function ProductForm({
  product,
  images = [],
  categories,
  brands,
  selectedCategoryIds = [],
}: {
  product?: Product;
  images?: ProductImage[];
  categories: Category[];
  brands: Brand[];
  selectedCategoryIds?: string[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveProduct.bind(null, product?.id ?? null), null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [previews, setPreviews] = useState<string[]>([]);
  const [busyImage, startImage] = useTransition();

  useActionFeedback(state);

  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p)), [previews]);

  const fieldError = (k: string) => errors?.[k];

  return (
    <form
      action={action}
      className="grid gap-6 lg:grid-cols-[1fr_22rem]"
      onSubmit={() => {
        if (state?.ok) setPreviews([]);
      }}
    >
      <div className="space-y-6">
        <Panel title="Informações principais">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nome do produto" name="name" error={fieldError("name")} required className="sm:col-span-2">
              <Input
                name="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                required
                maxLength={160}
                invalid={!!fieldError("name")}
              />
            </Field>
            <Field label="Endereço no site (slug)" name="slug" error={fieldError("slug")} hint={`/perfumes/${slug || "..."}`}>
              <Input
                name="slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                invalid={!!fieldError("slug")}
              />
            </Field>
            <Field label="SKU / código interno" name="sku" error={fieldError("sku")}>
              <Input name="sku" defaultValue={product?.sku ?? ""} maxLength={60} />
            </Field>
            <Field
              label="Marca"
              name="brand_id"
              error={fieldError("brand_id")}
              hint={
                <Link href="/admin/marcas" className="underline-offset-2 hover:underline">
                  Gerenciar marcas
                </Link>
              }
            >
              <Select name="brand_id" defaultValue={product?.brand_id ?? ""}>
                <option value="">Sem marca definida</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                    {!b.is_active ? " (inativa)" : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Volume (ml)" name="volume_ml" error={fieldError("volume_ml")} hint="Deixe em branco se não confirmado.">
              <Input name="volume_ml" type="number" min={1} max={5000} inputMode="numeric" defaultValue={product?.volume_ml ?? ""} />
            </Field>
            <Field label="Descrição" name="description" error={fieldError("description")} className="sm:col-span-2">
              <Textarea name="description" rows={6} defaultValue={product?.description ?? ""} maxLength={5000} placeholder="Notas olfativas, ocasião de uso, fixação..." />
            </Field>
          </div>
        </Panel>

        <Panel title="Classificação">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Concentração" name="concentration" error={fieldError("concentration")}>
              <Select name="concentration" defaultValue={product?.concentration ?? ""}>
                <option value="">Não informada</option>
                {Object.entries(CONCENTRATION_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Gênero" name="gender" error={fieldError("gender")}>
              <Select name="gender" defaultValue={product?.gender ?? ""}>
                <option value="">Não informado</option>
                {Object.entries(GENDER_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Origem" name="origin" error={fieldError("origin")}>
              <Select name="origin" defaultValue={product?.origin ?? ""}>
                <option value="">Não informada</option>
                {Object.entries(ORIGIN_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Família olfativa" name="olfactory_family" error={fieldError("olfactory_family")}>
              <Input name="olfactory_family" list="familias" defaultValue={product?.olfactory_family ?? ""} maxLength={60} />
              <datalist id="familias">
                {FAMILY_SUGGESTIONS.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </Field>
          </div>
          <fieldset className="mt-6">
            <legend className="mb-2 text-xs font-medium text-grafite">Categorias</legend>
            {categories.length ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => (
                  <Checkbox
                    key={c.id}
                    name="category_ids[]"
                    value={c.id}
                    defaultChecked={selectedCategoryIds.includes(c.id)}
                    label={c.name}
                    description={!c.is_active ? "Categoria inativa" : undefined}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-grafite-soft">
                Nenhuma categoria cadastrada.{" "}
                <Link href="/admin/categorias" className="text-bordo underline">
                  Criar categorias
                </Link>
              </p>
            )}
          </fieldset>
        </Panel>

        <Panel title="Fotografias">
          {images.length > 0 && (
            <ul className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {images.map((img, i) => (
                <li key={img.id} className="group relative overflow-hidden rounded-md border border-linha bg-white">
                  <div className="relative aspect-square">
                    <Image src={img.url} alt={img.alt_text ?? ""} fill sizes="160px" className="object-contain p-1" />
                  </div>
                  {i === 0 && <span className="absolute top-1.5 left-1.5 rounded bg-bordo px-1.5 py-0.5 text-[0.6rem] text-champagne uppercase">Capa</span>}
                  <div className="flex border-t border-linha">
                    {i !== 0 && (
                      <button
                        type="button"
                        disabled={busyImage}
                        onClick={() =>
                          startImage(async () => {
                            const r = await setCoverImage(product!.id, img.id);
                            if (r.ok) {
                              toast.success(r.message);
                              router.refresh();
                            } else toast.error(r.error);
                          })
                        }
                        className="flex flex-1 items-center justify-center gap-1 py-2 text-[0.65rem] text-grafite-soft hover:bg-marfim hover:text-bordo"
                      >
                        <Star className="size-3" /> Capa
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyImage}
                      onClick={() => {
                        if (!confirm("Remover esta foto?")) return;
                        startImage(async () => {
                          const r = await deleteProductImage(img.id);
                          if (r.ok) {
                            toast.success(r.message);
                            router.refresh();
                          } else toast.error(r.error);
                        });
                      }}
                      className="flex flex-1 items-center justify-center gap-1 py-2 text-[0.65rem] text-[#9b1c1c] hover:bg-[#fbeaea]"
                    >
                      <Trash2 className="size-3" /> Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Field label="Adicionar fotos" name="images" error={fieldError("images")} hint="JPG, PNG, WEBP ou AVIF — até 5 MB cada. Use apenas fotos do produto exato.">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-dourado/50 bg-marfim/60 px-4 py-8 text-center text-sm text-grafite-soft transition hover:border-dourado">
              <ImagePlus className="size-7 text-dourado" strokeWidth={1.4} />
              Clique para selecionar as imagens
              <input
                id="images"
                name="images"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                className="sr-only"
                onChange={(e) => {
                  previews.forEach((p) => URL.revokeObjectURL(p));
                  setPreviews(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)));
                }}
              />
            </label>
          </Field>
          {previews.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {previews.map((src) => (
                <li key={src} className="relative size-20 overflow-hidden rounded border border-linha bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pré-visualização local (blob:) */}
                  <img src={src} alt="" className="size-full object-contain" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <Panel title="Preço">
          <div className="space-y-5">
            <Field label="Preço (R$)" name="price" error={fieldError("price")} required>
              <Input name="price" inputMode="decimal" defaultValue={product ? String(product.price).replace(".", ",") : ""} placeholder="0,00" required invalid={!!fieldError("price")} />
            </Field>
            <Field label="Preço promocional (R$)" name="promotional_price" error={fieldError("promotional_price")} hint="Deixe em branco para remover a promoção.">
              <Input
                name="promotional_price"
                inputMode="decimal"
                defaultValue={product?.promotional_price ? String(product.promotional_price).replace(".", ",") : ""}
                placeholder="0,00"
                invalid={!!fieldError("promotional_price")}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Publicação e destaques">
          <div className="space-y-2">
            <Checkbox name="is_active" defaultChecked={product?.is_active ?? true} label="Produto ativo" description="Visível no catálogo público." />
            <Checkbox name="is_featured" defaultChecked={product?.is_featured} label="Destaque" description="Prioridade na vitrine." />
            <Checkbox name="is_new_arrival" defaultChecked={product?.is_new_arrival} label="Lançamento" description="Aparece em “Lançamentos”." />
            <Checkbox name="is_best_seller" defaultChecked={product?.is_best_seller} label="Mais vendido" description="Selo e seção “Mais vendidos”." />
          </div>
        </Panel>

        <Button type="submit" size="lg" loading={pending} icon={<Save className="size-4" />} className="w-full">
          {product ? "Salvar alterações" : "Cadastrar produto"}
        </Button>
      </div>
    </form>
  );
}
