import { Link, useLocation } from "wouter";
import { LayoutDashboard, Key, Users, Activity, ChevronRight, Github } from "lucide-react";
import { cn } from "@/components/ui/button";

const navItems = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Access Codes", href: "/admin/codes", icon: Key },
  { name: "Applications", href: "/admin/applications", icon: Users },
  { name: "Live Spectate", href: "/admin/spectate", icon: Activity },
  { name: "GitHub Push", href: "/admin/github", icon: Github },
];

export function AdminSidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 glass-panel min-h-[calc(100vh-4rem)] flex flex-col hidden md:flex">
      <div className="p-6">
        <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-4">Command Center</h2>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <span className={cn(
                  "flex items-center justify-between w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer",
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/20" 
                    : "text-muted-foreground hover:bg-secondary hover:text-white"
                )}>
                  <div className="flex items-center gap-3">
                    <item.icon className={cn("w-5 h-5", isActive ? "text-primary" : "opacity-70")} />
                    {item.name}
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4" />}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="mt-auto p-6">
        <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-primary/10 blur-xl rounded-full translate-x-1/2 -translate-y-1/2" />
          <h3 className="font-display font-bold text-white mb-1">System Status</h3>
          <div className="flex items-center gap-2 text-xs text-primary">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            All Systems Operational
          </div>
        </div>
      </div>
    </aside>
  );
}
