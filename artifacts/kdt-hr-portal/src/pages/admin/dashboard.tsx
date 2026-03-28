import { useListCodes, useListApplications, useGetSpectateSessions } from "@workspace/api-client-react";
import { Key, Users, Activity, Clock } from "lucide-react";
import { motion } from "framer-motion";

export default function AdminDashboard() {
  const { data: codesData } = useListCodes();
  const { data: appsData } = useListApplications();
  const { data: spectateData } = useGetSpectateSessions();

  const stats = [
    {
      title: "Total Access Codes",
      value: codesData?.total || 0,
      icon: Key,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      title: "Total Applications",
      value: appsData?.total || 0,
      icon: Users,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      title: "Pending Reviews",
      value: appsData?.applications.filter(a => a.status === 'pending').length || 0,
      icon: Clock,
      color: "text-yellow-500",
      bg: "bg-yellow-500/10",
    },
    {
      title: "Active Sessions",
      value: spectateData?.count || 0,
      icon: Activity,
      color: "text-green-500",
      bg: "bg-green-500/10",
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-white tracking-tight text-glow">OVERVIEW</h1>
        <p className="text-muted-foreground mt-1">System status and key metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.title}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: i * 0.1 }}
            className="glass p-6 rounded-2xl flex items-center gap-4 hover:border-primary/30 transition-colors"
          >
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${stat.bg}`}>
              <stat.icon className={`w-7 h-7 ${stat.color}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
              <p className="text-3xl font-bold text-white font-display mt-1">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>
      
      {/* Decorative tech element */}
      <div className="mt-8 p-8 border border-white/5 rounded-2xl bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')]">
        <div className="max-w-2xl">
          <h3 className="text-lg font-display text-white mb-2">System Diagnostics</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">API Connection</span>
              <span className="text-green-500 font-mono">STABLE [9ms]</span>
            </div>
            <div className="w-full bg-secondary h-1 rounded-full overflow-hidden">
              <div className="bg-green-500 h-full w-[98%]" />
            </div>
            
            <div className="flex items-center justify-between text-sm pt-2">
              <span className="text-muted-foreground">WebSocket Relay</span>
              <span className="text-primary font-mono">ACTIVE [ws://sys]</span>
            </div>
            <div className="w-full bg-secondary h-1 rounded-full overflow-hidden">
              <div className="bg-primary h-full w-[100%]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
