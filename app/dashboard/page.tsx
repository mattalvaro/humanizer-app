import { UserButton } from "@clerk/nextjs";
import { Humanizer } from "@/components/humanizer";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold">Humanizer</h1>
          <UserButton />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Humanizer />
      </main>
    </div>
  );
}
