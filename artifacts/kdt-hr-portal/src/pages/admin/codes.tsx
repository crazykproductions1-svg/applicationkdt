import { useState } from "react";
import { useGenerateCodes, useListCodes } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Key, Copy, Plus, Loader2, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

export default function AdminCodes() {
  const [count, setCount] = useState("5");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data, isLoading } = useListCodes();
  const generateMutation = useGenerateCodes({
    mutation: {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: ["/api/codes/list"] });
        toast({
          title: "Codes Generated",
          description: `Successfully generated ${res.count} new access codes.`,
        });
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Generation Failed",
          description: err.message,
        });
      }
    }
  });

  const handleGenerate = () => {
    const num = parseInt(count);
    if (isNaN(num) || num < 1 || num > 50) {
      toast({ variant: "destructive", title: "Invalid Count", description: "Please enter a number between 1 and 50." });
      return;
    }
    generateMutation.mutate({ data: { count: num } });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied", description: "Code copied to clipboard", duration: 2000 });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight text-glow">ACCESS CODES</h1>
          <p className="text-muted-foreground mt-1">Manage and generate candidate entry codes</p>
        </div>
        
        <div className="flex items-center gap-3 p-2 bg-secondary/50 rounded-lg border border-white/5">
          <Input 
            type="number" 
            min="1" max="50" 
            value={count} 
            onChange={(e) => setCount(e.target.value)}
            className="w-20 h-9 bg-background/50 border-white/10 text-center"
          />
          <Button 
            onClick={handleGenerate} 
            disabled={generateMutation.isPending}
            size="sm"
            className="gap-2"
          >
            {generateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Generate
          </Button>
        </div>
      </div>

      <div className="glass rounded-xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-white/5 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4 font-medium">Access Code</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Created</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
              ) : data?.codes.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">No codes found. Generate some above.</td></tr>
              ) : (
                data?.codes.map((code) => (
                  <tr key={code.code} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-mono text-primary tracking-widest">{code.code}</td>
                    <td className="px-6 py-4">
                      {code.status === 'unused' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-medium border border-blue-500/20">
                          <Key className="w-3 h-3" /> Unused
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-medium border border-green-500/20">
                          <CheckCircle2 className="w-3 h-3" /> Used
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {format(new Date(code.createdAt), 'MMM d, yyyy HH:mm')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => copyToClipboard(code.code)}
                        className="text-muted-foreground hover:text-white"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
