import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useGetSession, useSubmitApplication } from "@workspace/api-client-react";
import { useSocket } from "@/hooks/use-socket";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileText, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

const COUNTRIES = [
  "United States", "Canada", "United Kingdom", "Germany", "France", 
  "Australia", "Japan", "South Korea", "Brazil", "Mexico", "India", "Philippines", "Other"
];

const formSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(200),
  age: z.coerce.number().min(18, "You must be at least 18 years old").max(120),
  country: z.string().min(1, "Please select a country"),
  stateRegion: z.string().min(1, "State/Region is required"),
  whyJoin: z.string().min(50, "Please provide at least 50 characters").max(5000),
  experience: z.string().max(5000).optional(),
  agreedToTos: z.literal(true, { errorMap: () => ({ message: "You must agree to the Terms of Service" }) }),
});

type FormValues = z.infer<typeof formSchema>;

export default function Apply() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { socket } = useSocket();
  const [tosOpen, setTosOpen] = useState(false);

  // Auth protection
  const { data: session, isLoading: sessionLoading } = useGetSession();
  
  useEffect(() => {
    if (!sessionLoading) {
      if (!session?.authenticated) setLocation('/');
      else if (session.role !== 'candidate') setLocation('/admin');
      else if (session.applicationSubmitted) setLocation('/success');
    }
  }, [session, sessionLoading, setLocation]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      age: undefined,
      country: "",
      stateRegion: "",
      whyJoin: "",
      experience: "",
    }
  });

  const watchAllFields = form.watch();

  // Emit live updates to admins
  useEffect(() => {
    if (socket && session?.authenticated && session.role === 'candidate') {
      // Emit connection start
      socket.emit('session-start', { code: session.code });
      
      const timer = setTimeout(() => {
        // Sanitize data for privacy while spectating
        const sanitized = {
          fullNameLength: watchAllFields.fullName?.length || 0,
          hasAge: !!watchAllFields.age,
          hasCountry: !!watchAllFields.country,
          whyJoinLength: watchAllFields.whyJoin?.length || 0,
          currentStep: "filling_form"
        };
        socket.emit('form-update', sanitized);
      }, 500); // Debounce

      return () => clearTimeout(timer);
    }
  }, [watchAllFields, socket, session]);

  const submitMutation = useSubmitApplication({
    mutation: {
      onSuccess: (data) => {
        socket?.emit('session-end', { success: true });
        setLocation('/success');
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Submission Failed",
          description: error.message || "An error occurred while submitting your application.",
        });
      }
    }
  });

  const onSubmit = (data: FormValues) => {
    submitMutation.mutate({ data });
  };

  if (sessionLoading || !session) {
    return <div className="min-h-[50vh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass rounded-2xl p-6 md:p-10 border-t border-primary/30"
      >
        <div className="mb-8 border-b border-white/10 pb-6">
          <h1 className="text-3xl font-display font-bold text-white mb-2">Candidate Application</h1>
          <p className="text-muted-foreground">Complete the form below to apply for the Krazy Development Team.</p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-white">Legal Full Name <span className="text-primary">*</span></label>
              <Input {...form.register("fullName")} className="bg-background/80" />
              {form.formState.errors.fullName && <p className="text-xs text-destructive">{form.formState.errors.fullName.message}</p>}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-white">Age <span className="text-primary">*</span></label>
              <Input type="number" {...form.register("age")} className="bg-background/80" />
              {form.formState.errors.age && <p className="text-xs text-destructive">{form.formState.errors.age.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-white">Country <span className="text-primary">*</span></label>
              <select 
                {...form.register("country")}
                className="flex h-10 w-full rounded-md border border-input bg-background/80 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 text-white appearance-none"
              >
                <option value="">Select a country...</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {form.formState.errors.country && <p className="text-xs text-destructive">{form.formState.errors.country.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-white">State / Region <span className="text-primary">*</span></label>
              <Input {...form.register("stateRegion")} className="bg-background/80" />
              {form.formState.errors.stateRegion && <p className="text-xs text-destructive">{form.formState.errors.stateRegion.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white">Why do you want to join KDT? <span className="text-primary">*</span></label>
            <p className="text-xs text-muted-foreground mb-2">Minimum 50 characters. Be specific about what you bring to the team.</p>
            <Textarea 
              {...form.register("whyJoin")} 
              className="min-h-[120px] bg-background/80" 
            />
            {form.formState.errors.whyJoin && <p className="text-xs text-destructive">{form.formState.errors.whyJoin.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white">Relevant Experience (Optional)</label>
            <Textarea 
              {...form.register("experience")} 
              className="min-h-[100px] bg-background/80" 
              placeholder="List any past projects, roles, or relevant skills..."
            />
          </div>

          <div className="p-4 rounded-xl bg-secondary/50 border border-white/5 flex items-start space-x-3">
            <Checkbox 
              id="tos" 
              checked={watchAllFields.agreedToTos} 
              onCheckedChange={(c) => form.setValue("agreedToTos", c === true, { shouldValidate: true })}
              className="mt-1 border-primary/50 data-[state=checked]:bg-primary"
            />
            <div className="space-y-1 leading-none">
              <label htmlFor="tos" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-white">
                Accept Terms of Service <span className="text-primary">*</span>
              </label>
              <p className="text-xs text-muted-foreground pt-1">
                By submitting this application, you agree to our 
                <Dialog open={tosOpen} onOpenChange={setTosOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="text-primary hover:underline ml-1 outline-none">Terms of Service</button>
                  </DialogTrigger>
                  <DialogContent className="bg-card border-border sm:max-w-[600px] text-foreground">
                    <DialogHeader>
                      <DialogTitle className="font-display text-2xl flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary" /> Terms of Service
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 text-sm text-muted-foreground overflow-y-auto max-h-[60vh] pr-2">
                      <p><strong>1. Data Handling:</strong> By submitting your application to Krazy Development Team (KDT), you consent to the collection, storage, and processing of your personal information provided herein for the sole purpose of evaluating your candidacy.</p>
                      <p><strong>2. Confidentiality:</strong> The application process and any communications related to it are strictly confidential. You agree not to disclose interview questions, tasks, or internal portal details to third parties.</p>
                      <p><strong>3. Data Retention:</strong> KDT will retain your application data for a period of up to 12 months for future opportunities, unless you explicitly request deletion.</p>
                      <p><strong>4. Background Checks:</strong> If advanced to final stages, you consent to standard background and reference checks as deemed necessary by KDT administration.</p>
                      <p><strong>5. Right to Reject:</strong> KDT reserves the right to reject any application at any stage without providing detailed feedback. Submission does not guarantee an interview or placement.</p>
                    </div>
                  </DialogContent>
                </Dialog>
              </p>
              {form.formState.errors.agreedToTos && <p className="text-xs text-destructive mt-2">{form.formState.errors.agreedToTos.message}</p>}
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <Button 
              type="submit" 
              size="lg" 
              className="w-full sm:w-auto"
              disabled={submitMutation.isPending}
            >
              {submitMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 mr-2" /> SUBMIT APPLICATION
                </>
              )}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
