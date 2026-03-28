import { Link, useLocation } from "wouter";
import { useEffect } from "react";
import { useGetSession } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { CheckCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Success() {
  const [, setLocation] = useLocation();
  const { data: session, isLoading } = useGetSession();

  useEffect(() => {
    if (!isLoading && (!session?.authenticated || session.role !== 'candidate')) {
      setLocation('/');
    }
  }, [session, isLoading, setLocation]);

  if (isLoading) return null;

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass rounded-2xl p-8 md:p-12 text-center max-w-lg w-full border-t border-green-500/30"
      >
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center shadow-[0_0_30px_hsla(142,71%,45%,0.2)]">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
        </div>
        
        <h1 className="text-3xl font-display font-bold text-white mb-4">Application Received</h1>
        <p className="text-muted-foreground mb-8">
          Thank you for applying to the Krazy Development Team. Your application has been securely transmitted and is pending review by our administration team.
        </p>

        <div className="p-4 rounded-xl bg-secondary border border-white/5 mb-8">
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Your Access Code</p>
          <p className="font-mono text-xl text-primary tracking-widest">{session?.code || 'XXXX-XXXX-XXXX'}</p>
        </div>

        <Link href="/">
          <Button variant="outline" className="w-full group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" /> 
            Return to Homepage
          </Button>
        </Link>
      </motion.div>
    </div>
  );
}
