# Leia Pereira Perfumaria

Site de catálogo e painel administrativo da Loja Leia Pereira Perfumaria.

- **Site público:** catálogo, filtros, páginas de produto e atendimento via WhatsApp  
- **Painel (`/admin`):** produtos, estoque, vendas, clientes, indicadores, relatórios e configurações  

Stack: Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Postgres, Auth, Storage, RLS).

## Pré-requisitos

- Node.js 20+
- Conta e projeto no [Supabase](https://supabase.com)

## 1. Instalar dependências

```bash
npm install
cp .env.example .env.local
```

## 2. Configurar o Supabase

No Dashboard do projeto:

1. **SQL Editor** — execute, nesta ordem:
   - `supabase/migrations/20261213120000_initial_schema.sql`
   - `supabase/seed.sql` (11 perfumes iniciais, categorias e marcas)
2. **Authentication → Providers → Email** — desative o cadastro público (*Allow new users to sign up*). O painel não oferece registro aberto.
3. **Storage** — o script de migração cria o bucket `media`. Confirme que ele existe e está público para leitura.

## 3. Variáveis de ambiente (`.env.local`)

| Variável | Onde pegar | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API / Data API | URL do projeto |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | API Keys (`sb_publishable_…` ou chave `anon` legada) | Cliente do site e do painel (protegido por RLS) |
| `NEXT_PUBLIC_SITE_URL` | Você define (ex.: `http://localhost:3000`) | SEO, sitemap e links absolutos |
| `SUPABASE_SECRET_KEY` | API Keys (`sb_secret_…` ou `service_role`) | **Somente** o script `admin:create`. Nunca use prefixo `NEXT_PUBLIC_` |

Sem as duas variáveis `NEXT_PUBLIC_SUPABASE_*` preenchidas, o site **não simula** conexão: o catálogo fica vazio e o login do admin informa a falta de configuração.

## 4. Criar o administrador

```bash
npm run admin:create -- --email seu@email.com --name "Seu Nome"
```

A senha é pedida no terminal. O script usa `SUPABASE_SECRET_KEY` localmente e grava o perfil com papel `admin` — não há rota pública de cadastro.

## 5. Rodar o projeto

```bash
npm run dev
```

- Site: [http://localhost:3000](http://localhost:3000)  
- Painel: [http://localhost:3000/admin](http://localhost:3000/admin)

### Depois do primeiro acesso

1. Em **Configurações**, informe o **WhatsApp da loja** (sem isso, os botões do site ficam ocultos).  
2. Em **Estoque**, registre a quantidade inicial de cada perfume (o seed deixa o controle como “não informado”).  
3. Associe categorias/gênero/origem aos produtos conforme a classificação real — o seed não inventa esses dados.

## Scripts úteis

| Comando | Função |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run typecheck` | Gera tipos de rota e valida TypeScript |
| `npm run lint` | ESLint |
| `npm run test:db` | Testes do schema (PGlite, sem projeto remoto) |
| `npm run admin:create` | Cria/promove administrador |
| `npm run assets` | Regenera logo e fotos em `public/` |

## Segurança (resumo)

- Chaves secretas **não** vão para o frontend.  
- Cadastro de admin **não** está disponível no site público.  
- Todas as tabelas têm RLS; estoque e vendas passam por funções RPC com checagem de administrador.  
- Conversas no WhatsApp **não** viram venda automaticamente — só o registro no painel.

## Observações do seed

- **Sabah Al Ward:** marca não atribuída (não legível na embalagem).  
- **Badee Al Oud Amethyst** e **Fakhar Black:** vinculados a Lattafa (impresso na caixa).  
- Preços conforme informado; volume, gênero, origem e categorias ficam para confirmação no admin.
