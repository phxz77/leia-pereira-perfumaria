#!/usr/bin/env node
/**
 * Cria (ou promove) um usuário administrador do painel.
 *
 * Uso:
 *   npm run admin:create -- --email admin@exemplo.com --name "Leia Pereira"
 *   (a senha é solicitada no terminal; ou use --password, menos seguro)
 *
 * Requer em .env.local: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY.
 * Executa apenas localmente — a chave secreta nunca vai para o navegador.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

config({ path: ".env.local" });
config();

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    password: { type: "string" },
  },
});

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY em .env.local antes de executar.");
  process.exit(1);
}

async function ask(question, { hidden = false } = {}) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) {
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
      else rl.output.write("*");
    };
  }
  const answer = await rl.question(question);
  rl.close();
  if (hidden) process.stdout.write("\n");
  return answer.trim();
}

const email = (values.email ?? (await ask("E-mail do administrador: "))).toLowerCase();
const name = values.name ?? (await ask("Nome completo: "));
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("E-mail inválido.");
  process.exit(1);
}

const supabase = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });

// Procura usuário existente pelo e-mail (paginando a lista do Auth).
async function findUser() {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (user) return user;
    if (data.users.length < 200) return null;
  }
  return null;
}

let user = await findUser();
if (user) {
  console.log(`Usuário ${email} já existe no Auth. Ele será promovido a administrador.`);
} else {
  const password = values.password ?? (await ask("Senha (mín. 6 caracteres): ", { hidden: true }));
  if (password.length < 6) {
    console.error("A senha deve ter ao menos 6 caracteres.");
    process.exit(1);
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) {
    console.error("Erro ao criar usuário:", error.message);
    process.exit(1);
  }
  user = data.user;
  console.log(`Usuário ${email} criado.`);
}

const { error: profileError } = await supabase
  .from("profiles")
  .upsert({ id: user.id, full_name: name || email, email, role: "admin", is_active: true }, { onConflict: "id" });
if (profileError) {
  console.error("Erro ao gravar o perfil de administrador:", profileError.message);
  console.error("Confirme que a migração supabase/migrations/*.sql foi executada no projeto.");
  process.exit(1);
}

console.log(`Pronto! ${email} pode acessar /admin/login.`);
