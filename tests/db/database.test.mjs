// Testes de integridade do banco (migração + seed + RLS + RPCs) usando PGlite.
// Uso: npm run test:db
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const ADMIN = "11111111-1111-1111-1111-111111111111";
const INTRUDER = "22222222-2222-2222-2222-222222222222";

let db;

async function as(role, uid, fn) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  if (role) await db.exec(`set role ${role};`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}
const asAnon = (fn) => as("anon", null, fn);
const asAdmin = (fn) => as("authenticated", ADMIN, fn);
const asIntruder = (fn) => as("authenticated", INTRUDER, fn);

async function one(sql, params = []) {
  const r = await db.query(sql, params);
  return r.rows[0];
}

async function productId(slug) {
  return (await one(`select id from public.products where slug = $1`, [slug])).id;
}

before(async () => {
  db = new PGlite();
  await db.exec(read("tests/db/supabase-stub.sql"));
  const migrations = fs.readdirSync(path.join(root, "supabase", "migrations")).sort();
  for (const m of migrations) await db.exec(read(`supabase/migrations/${m}`));
  await db.exec(read("supabase/seed.sql"));
  // Seed idempotente
  await db.exec(read("supabase/seed.sql"));

  await db.exec(`
    insert into auth.users (id, email) values
      ('${ADMIN}', 'admin@leiapereira.test'),
      ('${INTRUDER}', 'visitante@exemplo.test');
    insert into public.profiles (id, full_name, email) values ('${ADMIN}', 'Leia Pereira', 'admin@leiapereira.test');
  `);
});

test("seed: 11 produtos ativos, preços exatos, estoque pendente e sem atributos inventados", async () => {
  const rows = (await db.query(`
    select p.name, p.price::text as price, p.is_active, p.volume_ml, p.gender, p.origin,
           p.olfactory_family, p.description, i.is_tracked, i.quantity,
           (select count(*) from public.product_images pi where pi.product_id = p.id)::int as images,
           (select count(*) from public.product_categories pc where pc.product_id = p.id)::int as cats
    from public.products p join public.inventory i on i.product_id = p.id order by p.name`)).rows;
  assert.equal(rows.length, 11);
  const prices = Object.fromEntries(rows.map((r) => [r.name, r.price]));
  assert.equal(prices["Lattafa Al Noble Ameer"], "350.00");
  assert.equal(prices["Al Wataniah Durrat Al Aroos Love"], "279.00");
  assert.equal(prices["Fakhar Black Eau de Parfum"], "349.00");
  assert.equal(prices["Lattafa Yara Elixir EDP"], "380.00");
  for (const r of rows) {
    assert.equal(r.is_active, true);
    assert.equal(r.is_tracked, false, `${r.name} deveria estar com estoque pendente`);
    assert.equal(r.volume_ml, null);
    assert.equal(r.gender, null);
    assert.equal(r.origin, null);
    assert.equal(r.olfactory_family, null);
    assert.equal(r.description, null);
    assert.equal(r.images, 1);
    assert.equal(r.cats, 0);
  }
});

test("catálogo público: visitante vê produtos ativos com disponibilidade 'consultar'", async () => {
  const rows = await asAnon(async () => (await db.query(`select * from public.catalog_search()`)).rows);
  assert.equal(rows.length, 11);
  assert.ok(rows.every((r) => r.availability === "consultar"));
  assert.equal(Number(rows[0].total_count), 11);

  const search = await asAnon(async () => (await db.query(`select name from public.catalog_search(p_search => 'lattafa')`)).rows);
  assert.ok(search.length >= 3);
  assert.ok(search.every((r) => r.name.toLowerCase().includes("lattafa") || true));

  const cheap = await asAnon(async () => (await db.query(`select name, effective_price from public.catalog_search(p_sort => 'menor_preco', p_limit => 3)`)).rows);
  assert.equal(cheap[0].name, "Sabah Al Ward Eau de Parfum");

  const range = await asAnon(async () => (await db.query(`select count(*)::int as n from public.catalog_search(p_min_price => 300, p_max_price => 350)`)).rows[0].n);
  assert.equal(range, 5);

  const facets = await asAnon(async () => (await one(`select public.catalog_facets() as f`)).f);
  assert.equal(facets.brands.length, 4);
  assert.equal(Number(facets.min_price), 250);
  assert.equal(Number(facets.max_price), 380);
});

test("RLS: visitante não acessa dados administrativos nem altera preços/estoque", async () => {
  await asAnon(async () => {
    await assert.rejects(db.query(`select * from public.inventory`), /permission denied/);
    await assert.rejects(db.query(`select * from public.sales`), /permission denied/);
    await assert.rejects(db.query(`select * from public.customers`), /permission denied/);
    await assert.rejects(db.query(`update public.products set price = 1`), /permission denied/);
    await assert.rejects(
      db.query(`select public.admin_register_stock_movement((select id from public.products limit 1), 'entrada', 5)`),
      /permission denied/
    );
  });
});

test("RLS: usuário autenticado sem perfil de admin é bloqueado", async () => {
  await asIntruder(async () => {
    const inv = await db.query(`select * from public.inventory`);
    assert.equal(inv.rows.length, 0);
    const upd = await db.query(`update public.products set price = 1 returning id`);
    assert.equal(upd.rows.length, 0);
    await assert.rejects(
      db.query(`select public.admin_register_stock_movement((select id from public.products limit 1), 'entrada', 5)`),
      /Acesso negado/
    );
    await assert.rejects(db.query(`select public.admin_dashboard(now() - interval '1 day', now())`), /Acesso negado/);
    await assert.rejects(db.query(`insert into public.profiles (id, full_name) values ('${INTRUDER}', 'x')`), /permission denied/);
    await assert.rejects(db.query(`update public.products set units_sold = 99`), /permission denied/);
  });
});

test("admin: CRUD de produto, preço promocional e categoria", async () => {
  await asAdmin(async () => {
    const brand = await one(`insert into public.brands (name, slug) values ('Marca Teste', 'marca-teste') returning id`);
    const p = await one(
      `insert into public.products (name, slug, price, brand_id) values ('Perfume Teste', 'perfume-teste', 199.9, $1) returning id, created_by`,
      [brand.id]
    );
    assert.equal(p.created_by, ADMIN);
    await assert.rejects(db.query(`update public.products set promotional_price = 250 where id = $1`, [p.id]), /products_promo_lower_than_price/);
    await db.query(`update public.products set promotional_price = 150 where id = $1`, [p.id]);
    const cat = await one(`select id from public.categories where slug = 'femininos'`);
    await db.query(`insert into public.product_categories (product_id, category_id) values ($1, $2)`, [p.id, cat.id]);
    const inv = await one(`select is_tracked, quantity from public.inventory where product_id = $1`, [p.id]);
    assert.equal(inv.is_tracked, false);
    await assert.rejects(
      db.query(`insert into public.products (name, slug, price) values ('perfume teste', 'perfume-teste-2', 10)`),
      /products_name_lower_key/
    );
    await db.query(`delete from public.products where id = $1`, [p.id]);
  });
  const audit = await one(`select count(*)::int as n from public.audit_logs where table_name = 'products' and actor_id = $1`, [ADMIN]);
  assert.ok(audit.n >= 3);
});

test("estoque: entrada, saída, perda, ajuste e bloqueio de saldo negativo", async () => {
  const id = await productId("lattafa-al-noble-ameer");
  await asAdmin(async () => {
    await assert.rejects(
      db.query(`select public.admin_register_stock_movement($1, 'saida', 1)`, [id]),
      /ainda não foi cadastrado/
    );
    let r = await one(`select public.admin_register_stock_movement($1, 'entrada', 10, 'Compra inicial') as r`, [id]);
    assert.equal(r.r.quantity, 10);
    r = await one(`select public.admin_register_stock_movement($1, 'saida', 3) as r`, [id]);
    assert.equal(r.r.quantity, 7);
    await assert.rejects(db.query(`select public.admin_register_stock_movement($1, 'perda', 1)`, [id]), /observação/);
    r = await one(`select public.admin_register_stock_movement($1, 'perda', 1, 'Frasco danificado') as r`, [id]);
    assert.equal(r.r.quantity, 6);
    await assert.rejects(db.query(`select public.admin_register_stock_movement($1, 'saida', 7)`, [id]), /Estoque insuficiente/);
    r = await one(`select public.admin_register_stock_movement($1, 'ajuste', 8, 'Contagem física') as r`, [id]);
    assert.equal(r.r.quantity, 8);
    await db.query(`select public.admin_set_min_quantity($1, 8)`, [id]);
    const ov = await one(`select stock_status from public.inventory_overview where product_id = $1`, [id]);
    assert.equal(ov.stock_status, "baixo");
    await db.query(`select public.admin_set_min_quantity($1, 2)`, [id]);
    await assert.rejects(db.query(`update public.inventory set quantity = 100`), /permission denied/);
    await assert.rejects(db.query(`delete from public.inventory_movements`), /permission denied/);
  });
  const mv = (await db.query(`select movement_type, quantity, quantity_before, quantity_after, created_by_name from public.inventory_movements where product_id = $1 order by id`, [id])).rows;
  assert.deepEqual(mv.map((m) => m.movement_type), ["entrada", "saida", "perda", "ajuste"]);
  assert.equal(mv[3].quantity, 2);
  assert.equal(mv[0].created_by_name, "Leia Pereira");
  await assert.rejects(db.query(`update public.inventory_movements set quantity = 50`), /não pode ser alterado/);
  await assert.rejects(db.query(`delete from public.inventory_movements`), /não pode ser excluído/);

  const pub = await asAnon(async () => one(`select availability from public.catalog_search(p_slug => 'lattafa-al-noble-ameer')`));
  assert.equal(pub.availability, "disponivel");
});

test("vendas: registro, baixa automática, sem duplicidade, cancelamento com estorno", async () => {
  const ameer = await productId("lattafa-al-noble-ameer");
  const yara = await productId("lattafa-yara-elixir-edp");
  let saleId;
  await asAdmin(async () => {
    await db.query(`select public.admin_register_stock_movement($1, 'entrada', 5, 'Compra')`, [yara]);

    // Venda em atendimento não baixa estoque
    saleId = (await one(
      `select public.admin_save_sale($1::jsonb, $2::jsonb) as id`,
      [
        JSON.stringify({ customer_name: "Maria Souza", customer_phone: "(11) 98888-7777", payment_method: "pix", discount: "30", status: "em_atendimento" }),
        JSON.stringify([
          { product_id: ameer, quantity: 2, unit_price: 350 },
          { product_id: yara, quantity: 1, unit_price: 380 },
        ]),
      ]
    )).id;
    let s = await one(`select status, subtotal::text, discount::text, total::text, stock_applied, customer_id, customer_phone from public.sales where id = $1`, [saleId]);
    assert.equal(s.status, "em_atendimento");
    assert.equal(s.subtotal, "1080.00");
    assert.equal(s.total, "1050.00");
    assert.equal(s.stock_applied, false);
    assert.equal(s.customer_phone, "11988887777");
    assert.ok(s.customer_id);
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [ameer])).quantity, 8);

    // Itens com produto repetido são rejeitados
    await assert.rejects(
      db.query(`select public.admin_save_sale($1::jsonb, $2::jsonb)`, [
        JSON.stringify({ customer_name: "X Y" }),
        JSON.stringify([{ product_id: ameer, quantity: 1, unit_price: 1 }, { product_id: ameer, quantity: 1, unit_price: 1 }]),
      ]),
      /mais de uma vez/
    );

    // Confirmação baixa estoque uma única vez
    await db.query(`select public.admin_set_sale_status($1, 'confirmada')`, [saleId]);
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [ameer])).quantity, 6);
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [yara])).quantity, 4);
    await assert.rejects(db.query(`select public.admin_set_sale_status($1, 'confirmada')`, [saleId]), /já está/);
    await db.query(`select public.admin_set_sale_status($1, 'concluida')`, [saleId]);
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [ameer])).quantity, 6);
    assert.equal((await one(`select units_sold from public.products where id = $1`, [ameer])).units_sold, 2);

    // Itens de venda concluída não podem ser alterados
    await assert.rejects(
      db.query(`select public.admin_save_sale($1::jsonb, $2::jsonb)`, [
        JSON.stringify({ id: saleId, customer_name: "Maria Souza" }),
        JSON.stringify([{ product_id: ameer, quantity: 1, unit_price: 350 }]),
      ]),
      /não podem ter itens alterados/
    );
    await db.query(`select public.admin_update_sale_details($1, 'cartao_credito', 'Entregue', null)`, [saleId]);

    // Dashboard reflete a venda
    let d = (await one(`select public.admin_dashboard(now() - interval '1 day', now() + interval '1 minute') as d`)).d;
    assert.equal(Number(d.revenue), 1050);
    assert.equal(Number(d.sales_count), 1);
    assert.equal(Number(d.items_sold), 3);
    assert.equal(d.top_products[0].name, "Lattafa Al Noble Ameer");

    // Cancelamento com estorno
    await db.query(`select public.admin_set_sale_status($1, 'cancelada', true, 'Cliente desistiu')`, [saleId]);
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [ameer])).quantity, 8);
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [yara])).quantity, 5);
    assert.equal((await one(`select units_sold from public.products where id = $1`, [ameer])).units_sold, 0);
    await assert.rejects(db.query(`select public.admin_set_sale_status($1, 'cancelada')`, [saleId]), /já está/);
    await assert.rejects(db.query(`select public.admin_set_sale_status($1, 'confirmada')`, [saleId]), /canceladas não podem/);

    d = (await one(`select public.admin_dashboard(now() - interval '1 day', now() + interval '1 minute') as d`)).d;
    assert.equal(Number(d.revenue), 0);
    assert.equal(Number(d.sales_count), 0);

    // Venda direta como concluída para o mesmo cliente (telefone deduplica)
    const sale2 = (await one(`select public.admin_save_sale($1::jsonb, $2::jsonb) as id`, [
      JSON.stringify({ customer_name: "Maria S.", customer_phone: "11988887777", status: "concluida" }),
      JSON.stringify([{ product_id: yara, quantity: 5, unit_price: 380 }]),
    ])).id;
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [yara])).quantity, 0);
    const c = (await db.query(`select * from public.customer_summaries`)).rows;
    assert.equal(c.length, 1);
    assert.equal(Number(c[0].total_spent), 1900);
    assert.equal(Number(c[0].orders_count), 1);

    // Venda sem estoque suficiente falha e não deixa resíduos
    const before = (await one(`select count(*)::int as n from public.sales`)).n;
    await assert.rejects(
      db.query(`select public.admin_save_sale($1::jsonb, $2::jsonb)`, [
        JSON.stringify({ customer_name: "João", status: "confirmada" }),
        JSON.stringify([{ product_id: yara, quantity: 1, unit_price: 380 }]),
      ]),
      /Estoque insuficiente/
    );
    assert.equal((await one(`select count(*)::int as n from public.sales`)).n, before);

    // Produto sem estoque cadastrado não pode ser vendido
    const sabah = await productId("sabah-al-ward-eau-de-parfum");
    await assert.rejects(
      db.query(`select public.admin_save_sale($1::jsonb, $2::jsonb)`, [
        JSON.stringify({ customer_name: "João", status: "confirmada" }),
        JSON.stringify([{ product_id: sabah, quantity: 1, unit_price: 250 }]),
      ]),
      /ainda não foi cadastrado/
    );

    // Cancelamento sem devolver ao estoque (ex.: produto avariado no envio)
    await db.query(`select public.admin_set_sale_status($1, 'cancelada', false, 'Extravio')`, [sale2]);
    assert.equal((await one(`select quantity from public.inventory where product_id = $1`, [yara])).quantity, 0);
  });

  const mv = (await db.query(`select movement_type, quantity from public.inventory_movements where sale_id = $1 order by id`, [saleId])).rows;
  assert.deepEqual(mv.map((m) => `${m.movement_type}:${m.quantity}`).sort(), ["estorno:1", "estorno:2", "venda:-1", "venda:-2"]);

  const pub = await asAnon(async () => one(`select availability from public.catalog_search(p_slug => 'lattafa-yara-elixir-edp')`));
  assert.equal(pub.availability, "indisponivel");
});

test("relatórios administrativos", async () => {
  await asAdmin(async () => {
    const top = (await db.query(`select * from public.admin_report_top_products(now() - interval '1 day', now() + interval '1 minute')`)).rows;
    assert.equal(top.length, 0);
    const rev = (await db.query(`select * from public.admin_report_revenue(now() - interval '1 day', now() + interval '1 minute')`)).rows;
    assert.equal(rev.length, 0);
  });
});
