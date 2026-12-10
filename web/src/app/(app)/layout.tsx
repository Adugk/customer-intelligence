import { BottomNav, Sidebar } from "@/components/nav";
import { requireUser } from "@/lib/auth";
import { getSimpleMode } from "@/lib/settings";
import { CustomOptionsSync } from "@/components/custom-options-sync";
import { appliedCustomOptions } from "@/lib/options";
import { logout } from "../(auth)/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUser();
  const simple = await getSimpleMode();
  return (
    <div className="flex min-h-dvh">
      <CustomOptionsSync rows={appliedCustomOptions()} />
      <Sidebar logout={logout} simple={simple} />
      <main className="min-w-0 flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-10 nav:pb-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
