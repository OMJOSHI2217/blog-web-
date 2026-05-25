import { createFileRoute, Outlet, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <h1 className="font-serif text-4xl mb-3">Members only</h1>
            <p className="text-muted-foreground mb-6">Sign in to continue.</p>
            <div className="flex gap-3 justify-center">
              <Button asChild><Link to="/login">Sign in</Link></Button>
              <Button asChild variant="outline"><Link to="/register">Create account</Link></Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return <Outlet />;
}