import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useGetSession, useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";

export function Navbar() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: session } = useGetSession({ query: { retry: false, refetchOnWindowFocus: false } });
  
  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
        setLocation("/");
      }
    }
  });

  return (
    <motion.header 
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-50 w-full border-b border-white/10 glass-panel"
    >
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center group-hover:border-primary transition-colors duration-300">
            <ShieldAlert className="w-6 h-6 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="font-display font-bold text-xl leading-none text-white tracking-widest text-glow">
              KDT
            </span>
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
              Krazy Dev Team
            </span>
          </div>
        </Link>

        {session?.authenticated && (
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary border border-white/5 text-xs font-medium text-muted-foreground">
              <span className={`w-2 h-2 rounded-full ${session.role === 'admin' ? 'bg-primary animate-pulse' : 'bg-green-500'}`} />
              {session.role.toUpperCase()}
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2 border-white/10 hover:border-white/20"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Disconnect</span>
            </Button>
          </div>
        )}
      </div>
    </motion.header>
  );
}
