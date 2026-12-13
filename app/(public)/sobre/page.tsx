import type { Metadata } from "next";
import { TextPage } from "@/components/layout/text-page";
import { getStoreSettings } from "@/lib/services/catalog";

export const metadata: Metadata = { title: "Sobre a loja", alternates: { canonical: "/sobre" } };

export default async function AboutPage() {
  const settings = await getStoreSettings();
  return (
    <TextPage eyebrow="Institucional" title={`Sobre a ${settings.store_name}`}>
      <p className="font-serif text-2xl text-vinho italic">“Mais do que fragrâncias, experiências que permanecem na memória.”</p>
      {settings.about_text && <p className="whitespace-pre-line">{settings.about_text}</p>}
      {settings.delivery_info && (
        <>
          <h2 className="pt-4 font-serif text-2xl text-bordo">Entrega</h2>
          <p className="whitespace-pre-line">{settings.delivery_info}</p>
        </>
      )}
      {settings.payment_info && (
        <>
          <h2 className="pt-4 font-serif text-2xl text-bordo">Formas de pagamento</h2>
          <p className="whitespace-pre-line">{settings.payment_info}</p>
        </>
      )}
      {settings.business_hours && (
        <>
          <h2 className="pt-4 font-serif text-2xl text-bordo">Horário de atendimento</h2>
          <p className="whitespace-pre-line">{settings.business_hours}</p>
        </>
      )}
    </TextPage>
  );
}
