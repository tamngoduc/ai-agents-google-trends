import { Button } from "@/components/ui/button";

import { loginAction } from "./actions";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  const hasError = error === "1";

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter the shared admin password to enable mutations.
      </p>

      <form action={loginAction} className="mt-6 flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            autoFocus
            required
            aria-invalid={hasError || undefined}
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
          />
        </label>

        {hasError && (
          <p role="alert" className="text-sm text-destructive">
            Incorrect password.
          </p>
        )}

        <Button type="submit" size="lg" className="mt-2 w-full">
          Sign in
        </Button>
      </form>
    </main>
  );
}
