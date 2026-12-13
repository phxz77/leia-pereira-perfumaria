import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface AdminProfile {
  id: string;
  full_name: string;
  email: string | null;
  role: "admin";
  is_active: boolean;
}

type AdminContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  profile: AdminProfile;
};

/** Verifica sessão (JWT validado) e perfil de administrador ativo. */
export async function getAdminContext(): Promise<AdminContext | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, is_active")
    .eq("id", userId)
    .maybeSingle();
  if (!profile || profile.role !== "admin" || !profile.is_active) return null;

  return { supabase, profile: profile as AdminProfile };
}

/** Para páginas do painel: redireciona ao login se não autorizado. */
export async function requireAdmin(): Promise<AdminContext> {
  const ctx = await getAdminContext();
  if (!ctx) redirect("/admin/login?erro=acesso");
  return ctx;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Sessão expirada ou acesso não autorizado. Faça login novamente.");
  }
}

/** Para Server Actions e Route Handlers: lança erro tratável em vez de redirecionar. */
export async function authorizeAdmin(): Promise<AdminContext> {
  const ctx = await getAdminContext();
  if (!ctx) throw new UnauthorizedError();
  return ctx;
}
