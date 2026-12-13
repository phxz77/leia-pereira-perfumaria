#!/usr/bin/env node
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const number = (process.argv[2] ?? "").replace(/\D/g, "");

if (!url || !secret) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY em .env.local");
  process.exit(1);
}
if (!/^[0-9]{12,13}$/.test(number)) {
  console.error("Informe o WhatsApp com DDI+DDD+número (ex.: 5511967943762)");
  process.exit(1);
}

const sb = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
const { data, error } = await sb
  .from("store_settings")
  .update({ whatsapp_number: number })
  .eq("id", 1)
  .select("store_name, whatsapp_number")
  .single();
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`WhatsApp atualizado: ${data.whatsapp_number} (${data.store_name})`);
