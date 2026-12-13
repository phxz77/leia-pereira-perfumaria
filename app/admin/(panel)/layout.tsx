import { Suspense } from "react";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminUserMenu } from "@/components/admin/user-menu";

function SidebarFallback() {
  return (
    <>
      <div className="sticky top-0 z-30 h-16 bg-bordo lg:hidden" />
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 bg-bordo lg:block" aria-hidden />
    </>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      {/* usePathname no sidebar exige Suspense com Cache Components. */}
      <Suspense fallback={<SidebarFallback />}>
        <AdminSidebar
          userSlot={
            <Suspense fallback={<div className="h-14 rounded-md bg-white/5" />}>
              <AdminUserMenu />
            </Suspense>
          }
        />
      </Suspense>
      <div className="flex-1 lg:pl-64">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-10">{children}</main>
      </div>
    </>
  );
}
