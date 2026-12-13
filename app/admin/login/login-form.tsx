"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { signIn } from "@/app/admin/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  const [show, setShow] = useState(false);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? "/admin"} />
      {(state && !state.ok ? state.error : notice) && (
        <p role="alert" className="rounded-md border border-[#f1c4c4] bg-[#fbeaea] px-4 py-3 text-sm text-[#9b1c1c]">
          {state && !state.ok ? state.error : notice}
        </p>
      )}
      <Field label="E-mail" name="email" error={errors?.email} required>
        <Input name="email" type="email" autoComplete="email" required invalid={!!errors?.email} placeholder="seu@email.com" />
      </Field>
      <Field label="Senha" name="password" error={errors?.password} required>
        <div className="relative">
          <Input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            invalid={!!errors?.password}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute top-1/2 right-1 -translate-y-1/2 p-2 text-grafite-soft hover:text-bordo"
            aria-label={show ? "Ocultar senha" : "Mostrar senha"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>
      <Button type="submit" variant="bordo" size="lg" loading={pending} icon={<LogIn className="size-4" />} className="w-full">
        Entrar no painel
      </Button>
    </form>
  );
}
