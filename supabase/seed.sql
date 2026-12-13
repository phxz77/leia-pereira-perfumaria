-- =====================================================================
-- Leia Pereira Perfumaria — dados iniciais
-- Pode ser executado mais de uma vez sem duplicar registros.
--
-- Regras seguidas:
--  * Nomes e preços exatamente como informados pela loja.
--  * Todos os produtos ativos; estoque inicial PENDENTE (is_tracked = false).
--  * Volume, descrição, gênero, origem, família olfativa e categorias NÃO
--    foram preenchidos: devem ser confirmados pela administradora.
--  * Marca preenchida apenas quando consta no nome do produto ou impressa
--    na embalagem da foto oficial fornecida. "Sabah Al Ward" fica sem marca.
-- =====================================================================

insert into public.store_settings (
  id, store_name, logo_url, whatsapp_default_message, about_text, privacy_policy
) values (
  1,
  'Leia Pereira Perfumaria',
  '/logo/leia-pereira-logo.png',
  'Olá! Vim pelo site da Leia Pereira Perfumaria e gostaria de atendimento.',
  'Mais do que fragrâncias, experiências que permanecem na memória. A Leia Pereira Perfumaria seleciona perfumes nacionais e importados, com destaque para fragrâncias árabes, e oferece atendimento personalizado pelo WhatsApp.',
  'Este site funciona como catálogo digital. Não realizamos cadastro de visitantes nem coletamos dados pessoais pelo site. Ao clicar em "Consultar pelo WhatsApp", você é direcionado ao aplicativo WhatsApp com uma mensagem pré-preenchida; os dados compartilhados nessa conversa (como nome e telefone) são usados exclusivamente para atendimento, registro de pedidos e entrega. Para solicitar a correção ou exclusão dos seus dados, entre em contato pelos nossos canais de atendimento.'
)
on conflict (id) do nothing;

insert into public.categories (name, slug, description, sort_order, show_in_menu) values
  ('Femininos', 'femininos', 'Fragrâncias femininas selecionadas.', 10, true),
  ('Masculinos', 'masculinos', 'Fragrâncias masculinas selecionadas.', 20, true),
  ('Árabes', 'arabes', 'Perfumes árabes de casas tradicionais.', 30, true),
  ('Importados', 'importados', 'Perfumes importados.', 40, true),
  ('Nacionais', 'nacionais', 'Perfumes nacionais.', 50, true)
on conflict (slug) do nothing;

insert into public.brands (name, slug) values
  ('Lattafa', 'lattafa'),
  ('Al Wataniah', 'al-wataniah'),
  ('Armaf', 'armaf'),
  ('Asdaaf', 'asdaaf')
on conflict (slug) do nothing;

with data (name, slug, price, brand_slug, image) as (
  values
    ('Lattafa Al Noble Ameer', 'lattafa-al-noble-ameer', 350.00, 'lattafa', '/images/products/lattafa-al-noble-ameer.webp'),
    ('Al Wataniah Durrat Al Aroos Love', 'al-wataniah-durrat-al-aroos-love', 279.00, 'al-wataniah', '/images/products/al-wataniah-durrat-al-aroos-love.webp'),
    ('Al Wataniah Amnia Fem EDP', 'al-wataniah-amnia-fem-edp', 260.00, 'al-wataniah', '/images/products/al-wataniah-amnia-fem-edp.webp'),
    ('Sabah Al Ward Eau de Parfum', 'sabah-al-ward-eau-de-parfum', 250.00, null, '/images/products/sabah-al-ward-eau-de-parfum.webp'),
    ('Badee Al Oud Amethyst EDP', 'badee-al-oud-amethyst-edp', 340.00, 'lattafa', '/images/products/badee-al-oud-amethyst-edp.webp'),
    ('Ameerat Al Arab Asdaaf EDP', 'ameerat-al-arab-asdaaf-edp', 330.00, 'asdaaf', '/images/products/ameerat-al-arab-asdaaf-edp.webp'),
    ('Shaghaf Al Ward Al Wataniah', 'shaghaf-al-ward-al-wataniah', 290.00, 'al-wataniah', '/images/products/shaghaf-al-ward-al-wataniah.webp'),
    ('Lattafa Yara Elixir EDP', 'lattafa-yara-elixir-edp', 380.00, 'lattafa', '/images/products/lattafa-yara-elixir-edp.webp'),
    ('Lattafa Asad Bourbon', 'lattafa-asad-bourbon', 380.00, 'lattafa', '/images/products/lattafa-asad-bourbon.webp'),
    ('Fakhar Black Eau de Parfum', 'fakhar-black-eau-de-parfum', 349.00, 'lattafa', '/images/products/fakhar-black-eau-de-parfum.webp'),
    ('Armaf Club de Nuit Intense Man', 'armaf-club-de-nuit-intense-man', 350.00, 'armaf', '/images/products/armaf-club-de-nuit-intense-man.webp')
),
inserted as (
  insert into public.products (name, slug, price, brand_id, is_active)
  select d.name, d.slug, d.price, b.id, true
  from data d
  left join public.brands b on b.slug = d.brand_slug
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.product_images (product_id, url, alt_text, sort_order)
select i.id, d.image, d.name, 0
from inserted i
join data d on d.slug = i.slug;
