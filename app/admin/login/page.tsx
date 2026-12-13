import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { isSupabaseConfigured, MISSING_ENV_MESSAGE } from "@/lib/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Acesso administrativo", robots: { index: false, follow: false } };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-bordo p-12 text-center lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(196,154,85,0.2),transparent_60%)]" aria-hidden />
        <div className="relative h-72 w-96">
          <Image src="/logo/leia-pereira-logo.png" alt="Leia Pereira Perfumaria" fill preload sizes="384px" className="object-contain" />
        </div>
        <p className="relative mt-8 font-serif text-2xl text-champagne/85 italic">Gestão da sua boutique de fragrâncias</p>
      </div>
      <div className="flex flex-col items-center justify-center bg-marfim px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mx-auto mb-8 flex size-24 items-center justify-center rounded-full bg-bordo lg:hidden">
            <div className="relative size-16">
              <Image src="/logo/leia-pereira-monograma.png" alt="Leia Pereira Perfumaria" fill sizes="64px" className="object-contain" />
            </div>
          </div>
          <p className="eyebrow mb-2">Área restrita</p>
          <h1 className="font-serif text-4xl text-bordo">Painel administrativo</h1>
          <p className="mt-2 mb-8 text-sm text-grafite-soft">Acesse com o e-mail e a senha de administradora.</p>
          {!isSupabaseConfigured && (
            <p className="mb-6 rounded-md border border-[#f2d9a6] bg-[#fdf3e1] px-4 py-3 text-xs text-[#8a5a00]">{MISSING_ENV_MESSAGE}</p>
          )}
          <Suspense fallback={<div className="h-64" />}>
            <LoginFormWithParams searchParams={searchParams} />
          </Suspense>
          <Link href="/" className="mt-8 block text-center text-xs text-grafite-soft hover:text-bordo">
            ← Voltar para o site
          </Link>
        </div>
      </div>
    </div>
  );
}

async function LoginFormWithParams({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const notice = sp.erro === "acesso" ? "Sua sessão expirou ou este usuário não tem acesso ao painel." : undefined;
  return <LoginForm next={next} notice={notice} />;
}
