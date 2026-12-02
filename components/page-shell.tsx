import { getSessionProfile } from "@/lib/auth";
import { Header } from "./header";

export async function PageShell({ children }: { children: React.ReactNode }) {
  const profile = await getSessionProfile();
  return (
    <div className="flex min-h-full flex-col">
      <Header profile={profile} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10">
        {children}
      </main>
    </div>
  );
}
