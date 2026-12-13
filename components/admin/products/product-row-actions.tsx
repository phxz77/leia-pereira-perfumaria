"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { deleteProduct, setProductActive } from "@/app/admin/actions/products";
import { ConfirmAction } from "@/components/admin/confirm-action";

const iconBtn = "inline-flex size-8 items-center justify-center rounded text-grafite-soft transition hover:bg-marfim hover:text-bordo disabled:opacity-40";

export function ProductRowActions({ id, slug, name, isActive, onDeletedHref }: { id: string; slug: string; name: string; isActive: boolean; onDeletedHref?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <div className="inline-flex items-center gap-0.5">
      <Link href={`/admin/produtos/${id}`} className={iconBtn} title="Editar" aria-label={`Editar ${name}`}>
        <Pencil className="size-4" />
      </Link>
      <button
        type="button"
        className={iconBtn}
        disabled={pending}
        title={isActive ? "Desativar (ocultar do site)" : "Ativar (exibir no site)"}
        aria-label={isActive ? `Desativar ${name}` : `Ativar ${name}`}
        onClick={() =>
          start(async () => {
            const r = await setProductActive(id, !isActive);
            if (r.ok) {
              toast.success(r.message);
              router.refresh();
            } else toast.error(r.error);
          })
        }
      >
        {isActive ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
      {isActive && (
        <a href={`/perfumes/${slug}`} target="_blank" rel="noreferrer" className={iconBtn} title="Ver no site" aria-label={`Ver ${name} no site`}>
          <ExternalLink className="size-4" />
        </a>
      )}
      <ConfirmAction
        trigger={<Trash2 className="size-4" />}
        triggerClassName={`${iconBtn} hover:text-[#9b1c1c]`}
        triggerLabel={`Excluir ${name}`}
        title="Excluir produto"
        description={`“${name}” será removido do catálogo e do estoque. Vendas e movimentações já registradas continuam no histórico. Se quiser apenas ocultar do site, use “Desativar”.`}
        confirmLabel="Excluir"
        action={() => deleteProduct(id)}
        onDone={() => (onDeletedHref ? router.push(onDeletedHref) : router.refresh())}
      />
    </div>
  );
}
