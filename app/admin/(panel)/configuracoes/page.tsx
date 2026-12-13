import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_LOGO, DEFAULT_SETTINGS } from "@/lib/services/catalog";
import { AdminSkeleton, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import type { StoreSettings } from "@/types";

export const metadata: Metadata = { title: "Configurações" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Configurações" description="Dados exibidos no site: contato, WhatsApp, textos institucionais e políticas." />
      <Suspense fallback={<AdminSkeleton />}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (error) return <p className="rounded-md bg-[#fbeaea] p-4 text-sm text-[#9b1c1c]">Não foi possível carregar as configurações.</p>;
  const settings = { ...DEFAULT_SETTINGS, ...(data as StoreSettings | null) };
  return <SettingsForm key={settings.updated_at} settings={settings} defaultLogo={DEFAULT_LOGO} />;
}
