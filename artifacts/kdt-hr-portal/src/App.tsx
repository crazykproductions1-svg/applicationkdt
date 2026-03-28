import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetSession } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

import { Navbar } from "@/components/layout/Navbar";
import { AdminSidebar } from "@/components/layout/AdminSidebar";

import Landing from "@/pages/landing";
import Apply from "@/pages/apply";
import Success from "@/pages/success";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminCodes from "@/pages/admin/codes";
import AdminApplications from "@/pages/admin/applications";
import AdminSpectate from "@/pages/admin/spectate";
import AdminGithub from "@/pages/admin/github";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function ProtectedAdminRoute({ component: Component }: { component: React.ComponentType }) {
  const [, setLocation] = useLocation();
  const { data: session, isLoading } = useGetSession({ query: { retry: false } });

  useEffect(() => {
    if (!isLoading && (!session?.authenticated || session.role !== "admin")) {
      setLocation("/");
    }
  }, [session, isLoading, setLocation]);

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!session?.authenticated || session.role !== "admin") {
    return null;
  }

  return <Component />;
}

function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full min-h-[calc(100vh-4rem)]">
      <AdminSidebar />
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}

function Router() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/30">
      <Navbar />
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/apply" component={Apply} />
        <Route path="/success" component={Success} />

        <Route path="/admin">
          {() => (
            <AdminLayout>
              <ProtectedAdminRoute component={AdminDashboard} />
            </AdminLayout>
          )}
        </Route>
        <Route path="/admin/codes">
          {() => (
            <AdminLayout>
              <ProtectedAdminRoute component={AdminCodes} />
            </AdminLayout>
          )}
        </Route>
        <Route path="/admin/applications">
          {() => (
            <AdminLayout>
              <ProtectedAdminRoute component={AdminApplications} />
            </AdminLayout>
          )}
        </Route>
        <Route path="/admin/spectate">
          {() => (
            <AdminLayout>
              <ProtectedAdminRoute component={AdminSpectate} />
            </AdminLayout>
          )}
        </Route>
        <Route path="/admin/github">
          {() => (
            <AdminLayout>
              <ProtectedAdminRoute component={AdminGithub} />
            </AdminLayout>
          )}
        </Route>

        <Route component={NotFound} />
      </Switch>

      <footer className="mt-auto py-6 border-t border-white/5 text-center">
        <p className="text-xs text-muted-foreground font-mono">
          &copy; {new Date().getFullYear()} KDT — Confidential HR Portal. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
