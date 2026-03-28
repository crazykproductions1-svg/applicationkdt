import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useValidateCode, useGetSession } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, ChevronRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

export default function Landing() {
  const [code, setCode] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: session, isLoading: sessionLoading } = useGetSession({
    query: { retry: false }
  });

  useEffect(() => {
    if (!sessionLoading && session?.authenticated) {
      if (session.role === "admin") setLocation("/admin");
      else if (session.role === "candidate") {
        if (session.applicationSubmitted) setLocation("/success");
        else setLocation("/apply");
      }
    }
  }, [session, sessionLoading, setLocation]);

  const validateMutation = useValidateCode({
    mutation: {
      onSuccess: (data) => {
        if (data.valid) {
          queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
          toast({
            title: "Access Granted",
            description: "Initializing secure connection...",
            className: "bg-green-950 border-green-500 text-green-100",
          });
          setTimeout(() => {
            if (data.type === 'admin') setLocation('/admin');
            else setLocation('/apply');
          }, 800);
        } else {
          toast({
            variant: "destructive",
            title: "Access Denied",
            description: data.message || "Invalid clearance code.",
          });
        }
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Connection Failed",
          description: error.message || "Unable to verify clearance.",
        });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 12) {
      toast({
        variant: "destructive",
        title: "Invalid Format",
        description: "Clearance code must be exactly 12 characters.",
      });
      return;
    }
    validateMutation.mutate({ data: { code: code.toUpperCase() } });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background image from requirements.yaml */}
      <div className="absolute inset-0 z-0">
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
          alt="Tech background" 
          className="w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px]" />
      </div>

      <div className="z-10 w-full max-w-md px-4">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, type: "spring" }}
          className="glass rounded-2xl p-8 relative overflow-hidden border-glow"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
          
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center border border-primary/30 shadow-[0_0_20px_hsla(var(--primary)/0.2)]">
              <Shield className="w-8 h-8 text-primary animate-pulse" />
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-2 text-glow">
              RESTRICTED ACCESS
            </h1>
            <p className="text-muted-foreground text-sm">
              Enter your 12-character clearance code to access the Krazy Development Team portal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="relative">
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="XXXX-XXXX-XXXX"
                  maxLength={12}
                  className="h-14 text-center text-xl font-mono tracking-[0.2em] bg-black/50 border-primary/20 focus:border-primary text-white uppercase placeholder:text-muted-foreground/30"
                  disabled={validateMutation.isPending}
                />
              </div>
            </div>
            <Button 
              type="submit" 
              variant="glow"
              size="lg" 
              className="w-full"
              disabled={validateMutation.isPending || code.length === 0}
            >
              {validateMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  INITIALIZE CONNECTION <ChevronRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </form>

        </motion.div>
      </div>
    </div>
  );
}
