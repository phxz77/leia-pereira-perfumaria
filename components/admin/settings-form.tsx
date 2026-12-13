"use client";

import Image from "next/image";
import { useActionState } from "react";
import { Save } from "lucide-react";
import { saveSettings } from "@/app/admin/actions/settings";
import { Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { formatPhone } from "@/lib/utils/format";
import type { StoreSettings } from "@/types";

export function SettingsForm({ settings, defaultLogo }: { settings: StoreSettings; defaultLogo: string }) {
  const [state, action, pending] = useActionState(saveSettings, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  useActionFeedback(state);
  const waTest = buildWhatsAppLink(settings.whatsapp_number, settings.whatsapp_default_message);
  const logo = settings.logo_url || defaultLogo;

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <Panel title="Contato e atendimento">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nome da loja" name="store_name" error={errors?.store_name} required className="sm:col-span-2">
              <Input name="store_name" defaultValue={settings.store_name} required maxLength={120} />
            </Field>
            <Field
              label="WhatsApp da loja"
              name="whatsapp_number"
              error={errors?.whatsapp_number}
              hint={waTest ? <a href={waTest} target="_blank" rel="noopener noreferrer" className="text-bordo underline">Testar link atual</a> : "Sem número, os botões de WhatsApp ficam ocultos no site."}
            >
              <Input name="whatsapp_number" type="tel" inputMode="tel" defaultValue={settings.whatsapp_number ? formatPhone(settings.whatsapp_number) : ""} placeholder="(00) 00000-0000" />
            </Field>
            <Field label="Instagram (URL)" name="instagram_url" error={errors?.instagram_url}>
              <Input name="instagram_url" type="url" defaultValue={settings.instagram_url ?? ""} placeholder="https://instagram.com/..." />
            </Field>
            <Field label="E-mail" name="contact_email" error={errors?.contact_email}>
              <Input name="contact_email" type="email" defaultValue={settings.contact_email ?? ""} />
            </Field>
            <Field label="Horário de atendimento" name="business_hours" error={errors?.business_hours}>
              <Input name="business_hours" defaultValue={settings.business_hours ?? ""} placeholder="Seg. a sáb., 9h às 18h" maxLength={300} />
            </Field>
            <Field label="Endereço" name="address" error={errors?.address} className="sm:col-span-2">
              <Textarea name="address" rows={2} defaultValue={settings.address ?? ""} maxLength={300} />
            </Field>
            <Field
              label="Mensagem padrão do WhatsApp"
              name="whatsapp_default_message"
              error={errors?.whatsapp_default_message}
              hint="Usada nos botões gerais. Nos produtos, a mensagem inclui o nome e o preço automaticamente."
              className="sm:col-span-2"
            >
              <Textarea name="whatsapp_default_message" rows={2} defaultValue={settings.whatsapp_default_message ?? ""} maxLength={500} />
            </Field>
          </div>
        </Panel>

        <Panel title="Textos do site">
          <div className="space-y-5">
            <Field label="Texto institucional (Sobre)" name="about_text" error={errors?.about_text}>
              <Textarea name="about_text" rows={5} defaultValue={settings.about_text ?? ""} maxLength={3000} />
            </Field>
            <Field label="Informações de entrega" name="delivery_info" error={errors?.delivery_info} hint="Exibido na página do produto e em Sobre.">
              <Textarea name="delivery_info" rows={3} defaultValue={settings.delivery_info ?? ""} maxLength={3000} />
            </Field>
            <Field label="Formas de pagamento" name="payment_info" error={errors?.payment_info}>
              <Textarea name="payment_info" rows={3} defaultValue={settings.payment_info ?? ""} maxLength={3000} />
            </Field>
            <Field label="Política de privacidade" name="privacy_policy" error={errors?.privacy_policy}>
              <Textarea name="privacy_policy" rows={6} defaultValue={settings.privacy_policy ?? ""} maxLength={10000} />
            </Field>
            <Field label="Política de trocas e devoluções" name="exchange_policy" error={errors?.exchange_policy}>
              <Textarea name="exchange_policy" rows={6} defaultValue={settings.exchange_policy ?? ""} maxLength={10000} />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <Panel title="Logotipo">
          <div className="relative mx-auto mb-4 h-32 w-full rounded-md bg-bordo">
            <Image src={logo} alt="Logotipo atual" fill sizes="320px" className="object-contain p-3" />
          </div>
          <Field label="Substituir logotipo" name="logo" error={errors?.logo} hint="PNG com fundo transparente, para aplicação sobre o bordô. Até 5 MB.">
            <Input name="logo" type="file" accept="image/png,image/webp,image/jpeg,image/avif" className="h-auto py-2" />
          </Field>
          {settings.logo_url && settings.logo_url !== defaultLogo && <Checkbox name="reset_logo" label="Restaurar logotipo original" className="mt-3" />}
        </Panel>
        <Button type="submit" size="lg" loading={pending} icon={<Save className="size-4" />} className="w-full">
          Salvar configurações
        </Button>
      </div>
    </form>
  );
}
