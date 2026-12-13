import type { Metadata } from "next";
import { TextPage } from "@/components/layout/text-page";
import { getStoreSettings } from "@/lib/services/catalog";

export const metadata: Metadata = { title: "Trocas e devoluções", alternates: { canonical: "/trocas-e-devolucoes" } };

export default async function ExchangePage() {
  const settings = await getStoreSettings();
  return (
    <TextPage eyebrow="Institucional" title="Trocas e devoluções">
      {settings.exchange_policy ? (
        <p className="whitespace-pre-line">{settings.exchange_policy}</p>
      ) : (
        <p>
          As condições de troca e devolução são informadas no atendimento. Fale conosco pelo WhatsApp antes de concluir sua compra para tirar qualquer
          dúvida.
        </p>
      )}
    </TextPage>
  );
}
