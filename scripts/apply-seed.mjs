#!/usr/bin/env node
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY em .env.local");
  process.exit(1);
}

const sb = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });

const { error: sErr } = await sb.from("store_settings").upsert(
  {
    id: 1,
    store_name: "Leia Pereira Perfumaria",
    logo_url: "/logo/leia-pereira-logo.png",
    whatsapp_default_message: "Olá! Vim pelo site da Leia Pereira Perfumaria e gostaria de atendimento.",
    about_text:
      "Mais do que fragrâncias, experiências que permanecem na memória. A Leia Pereira Perfumaria seleciona perfumes nacionais e importados, com destaque para fragrâncias árabes, e oferece atendimento personalizado pelo WhatsApp.",
    privacy_policy:
      'Este site funciona como catálogo digital. Não realizamos cadastro de visitantes nem coletamos dados pessoais pelo site. Ao clicar em "Consultar pelo WhatsApp", você é direcionado ao aplicativo WhatsApp com uma mensagem pré-preenchida; os dados compartilhados nessa conversa (como nome e telefone) são usados exclusivamente para atendimento, registro de pedidos e entrega. Para solicitar a correção ou exclusão dos seus dados, entre em contato pelos nossos canais de atendimento.',
  },
  { onConflict: "id" }
);
if (sErr) throw sErr;

const { error: cErr } = await sb.from("categories").upsert(
  [
    { name: "Femininos", slug: "femininos", description: "Fragrâncias femininas selecionadas.", sort_order: 10, show_in_menu: true },
    { name: "Masculinos", slug: "masculinos", description: "Fragrâncias masculinas selecionadas.", sort_order: 20, show_in_menu: true },
    { name: "Árabes", slug: "arabes", description: "Perfumes árabes de casas tradicionais.", sort_order: 30, show_in_menu: true },
    { name: "Importados", slug: "importados", description: "Perfumes importados.", sort_order: 40, show_in_menu: true },
    { name: "Nacionais", slug: "nacionais", description: "Perfumes nacionais.", sort_order: 50, show_in_menu: true },
  ],
  { onConflict: "slug" }
);
if (cErr) throw cErr;

const { error: bErr } = await sb.from("brands").upsert(
  [
    { name: "Lattafa", slug: "lattafa" },
    { name: "Al Wataniah", slug: "al-wataniah" },
    { name: "Armaf", slug: "armaf" },
    { name: "Asdaaf", slug: "asdaaf" },
  ],
  { onConflict: "slug" }
);
if (bErr) throw bErr;

const { data: brandRows, error: blErr } = await sb.from("brands").select("id, slug");
if (blErr) throw blErr;
const brandId = Object.fromEntries(brandRows.map((b) => [b.slug, b.id]));

const products = [
  ["Lattafa Al Noble Ameer", "lattafa-al-noble-ameer", 350, "lattafa", "/images/products/lattafa-al-noble-ameer.webp"],
  ["Al Wataniah Durrat Al Aroos Love", "al-wataniah-durrat-al-aroos-love", 279, "al-wataniah", "/images/products/al-wataniah-durrat-al-aroos-love.webp"],
  ["Al Wataniah Amnia Fem EDP", "al-wataniah-amnia-fem-edp", 260, "al-wataniah", "/images/products/al-wataniah-amnia-fem-edp.webp"],
  ["Sabah Al Ward Eau de Parfum", "sabah-al-ward-eau-de-parfum", 250, null, "/images/products/sabah-al-ward-eau-de-parfum.webp"],
  ["Badee Al Oud Amethyst EDP", "badee-al-oud-amethyst-edp", 340, "lattafa", "/images/products/badee-al-oud-amethyst-edp.webp"],
  ["Ameerat Al Arab Asdaaf EDP", "ameerat-al-arab-asdaaf-edp", 330, "asdaaf", "/images/products/ameerat-al-arab-asdaaf-edp.webp"],
  ["Shaghaf Al Ward Al Wataniah", "shaghaf-al-ward-al-wataniah", 290, "al-wataniah", "/images/products/shaghaf-al-ward-al-wataniah.webp"],
  ["Lattafa Yara Elixir EDP", "lattafa-yara-elixir-edp", 380, "lattafa", "/images/products/lattafa-yara-elixir-edp.webp"],
  ["Lattafa Asad Bourbon", "lattafa-asad-bourbon", 380, "lattafa", "/images/products/lattafa-asad-bourbon.webp"],
  ["Fakhar Black Eau de Parfum", "fakhar-black-eau-de-parfum", 349, "lattafa", "/images/products/fakhar-black-eau-de-parfum.webp"],
  ["Armaf Club de Nuit Intense Man", "armaf-club-de-nuit-intense-man", 350, "armaf", "/images/products/armaf-club-de-nuit-intense-man.webp"],
];

for (const [name, slug, price, brandSlug, image] of products) {
  const { data: existing } = await sb.from("products").select("id").eq("slug", slug).maybeSingle();
  let productId = existing?.id;
  if (!productId) {
    const { data, error } = await sb
      .from("products")
      .insert({ name, slug, price, brand_id: brandSlug ? brandId[brandSlug] : null, is_active: true })
      .select("id")
      .single();
    if (error) throw error;
    productId = data.id;
  }
  const { count } = await sb.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", productId);
  if (!count) {
    const { error } = await sb.from("product_images").insert({ product_id: productId, url: image, alt_text: name, sort_order: 0 });
    if (error) throw error;
  }
}

const { count: pc } = await sb.from("products").select("id", { count: "exact", head: true });
const { count: cc } = await sb.from("categories").select("id", { count: "exact", head: true });
const { count: bc } = await sb.from("brands").select("id", { count: "exact", head: true });
console.log(`Seed aplicado: ${pc} produtos, ${cc} categorias, ${bc} marcas.`);
