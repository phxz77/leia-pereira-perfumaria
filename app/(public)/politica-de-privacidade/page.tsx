import type { Metadata } from "next";
import { TextPage } from "@/components/layout/text-page";
import { getStoreSettings } from "@/lib/services/catalog";

export const metadata: Metadata = { title: "Política de privacidade", alternates: { canonical: "/politica-de-privacidade" } };

export default async function PrivacyPage() {
  const settings = await getStoreSettings();
  return (
    <TextPage eyebrow="Institucional" title="Política de privacidade">
      {settings.privacy_policy ? (
        <p className="whitespace-pre-line">{settings.privacy_policy}</p>
      ) : (
        <p>A política de privacidade será publicada em breve. Em caso de dúvidas, entre em contato pelos nossos canais de atendimento.</p>
      )}
    </TextPage>
  );
}
