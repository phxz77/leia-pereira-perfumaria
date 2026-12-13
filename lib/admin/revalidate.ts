import "server-only";
import { refresh, updateTag } from "next/cache";
import { CATALOG_TAG, SETTINGS_TAG } from "@/lib/services/catalog";

/** Invalida o catálogo público em cache e atualiza a rota atual do painel. */
export function revalidateCatalog() {
  updateTag(CATALOG_TAG);
  refresh();
}

export function revalidateSettings() {
  updateTag(SETTINGS_TAG);
  refresh();
}

/** Dados exclusivos do painel (não cacheados): apenas reexecuta a rota atual. */
export function revalidateAdmin() {
  refresh();
}
