import { LogOut } from "lucide-react";
import { signOut } from "@/app/admin/actions/auth";
import { getAdminContext } from "@/lib/auth";

export async function AdminUserMenu() {
  const ctx = await getAdminContext();
  if (!ctx) return null;
  const name = ctx.profile.full_name || ctx.profile.email || "Administradora";
  return (
    <div className="flex items-center justify-between gap-2 rounded-md bg-white/5 px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm text-marfim">{name}</p>
        <p className="truncate text-[0.68rem] text-champagne/60">{ctx.profile.email}</p>
      </div>
      <form action={signOut}>
        <button
          type="submit"
          className="inline-flex size-9 items-center justify-center rounded-md text-champagne/80 hover:bg-white/10 hover:text-dourado"
          aria-label="Sair"
          title="Sair"
        >
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}
