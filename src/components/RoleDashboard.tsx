// components/RoleDashboard.tsx
import { motion } from "framer-motion";
import { Building2, MapPin, Users, FileText, Filter, Plus, Download, UserCheck, Shield, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type UserRole = 
  | "branch_manager"
  | "regional_manager"
  | "head_office_admin"
  | "compliance_officer"
  | "hr"
  | "marketing"
  | "customer_support"
  | "it_admin";

interface RoleDashboardProps {
  role: UserRole;
  branchName?: string;
  region?: string;
  totalBranches?: number;
  onNavigate: (path: string) => void;
}

const roleConfig = {
  branch_manager: {
    title: "Branch Manager",
    icon: Building2,
    color: "from-blue-500 to-cyan-500",
    actions: [
      { label: "Edit My Branch", icon: MapPin, path: "/branches" },
      { label: "Print Report", icon: FileText, path: "/branches" },
      { label: "Contact Support", icon: Headphones, path: "/support" },
    ],
    stats: [{ label: "Your Branch", value: (p: RoleDashboardProps) => p.branchName || "N/A" }],
  },
  regional_manager: {
    title: "Regional Manager",
    icon: Users,
    color: "from-purple-500 to-pink-500",
    actions: [
      { label: "View All Branches", icon: Filter, path: "/branches" },
      { label: "Download Report", icon: Download, path: "/branches" },
      { label: "Add New Branch", icon: Plus, path: "/branches" },
    ],
    stats: [
      { label: "Region", value: (p: RoleDashboardProps) => p.region || "N/A" },
      { label: "Total Branches", value: (p: RoleDashboardProps) => p.totalBranches?.toString() || "0" },
    ],
  },
  head_office_admin: {
    title: "Head Office Admin",
    icon: Shield,
    color: "from-red-500 to-orange-500",
    actions: [
      { label: "Manage Branches", icon: Building2, path: "/branches" },
      { label: "Add Branch", icon: Plus, path: "/branches" },
      { label: "Export All Data", icon: Download, path: "/branches" },
    ],
    stats: [
      { label: "Total Branches", value: (p: RoleDashboardProps) => p.totalBranches?.toString() || "0" },
    ],
  },
  compliance_officer: {
    title: "Compliance Officer",
    icon: FileText,
    color: "from-green-500 to-teal-500",
    actions: [
      { label: "Audit Branches", icon: Filter, path: "/branches" },
      { label: "Export PDF Report", icon: Download, path: "/branches" },
    ],
    stats: [
      { label: "Branches to Audit", value: "12" },
      { label: "Last Audit", value: "2 days ago" },
    ],
  },
  hr: {
    title: "HR Department",
    icon: UserCheck,
    color: "from-indigo-500 to-blue-500",
    actions: [
      { label: "View Manager Assignments", icon: Users, path: "/branches" },
      { label: "Print Branch List", icon: FileText, path: "/branches" },
    ],
    stats: [
      { label: "Unassigned Managers", value: "3" },
      { label: "Total Staff", value: "248" },
    ],
  },
  marketing: {
    title: "Marketing Team",
    icon: MapPin,
    color: "from-pink-500 to-rose-500",
    actions: [
      { label: "Get Branch Locations", icon: MapPin, path: "/branches" },
      { label: "Download for Flyers", icon: Download, path: "/branches" },
    ],
    stats: [
      { label: "Public Branches", value: "18" },
      { label: "New This Month", value: "2" },
    ],
  },
  customer_support: {
    title: "Customer Support",
    icon: Headphones,
    color: "from-cyan-500 to-blue-500",
    actions: [
      { label: "Find Branch", icon: Filter, path: "/branches" },
      { label: "Copy Contact Info", icon: FileText, path: "/branches" },
    ],
    stats: [
      { label: "Open Tickets", value: "7" },
      { label: "Avg. Response", value: "2 min" },
    ],
  },
  it_admin: {
    title: "IT Administrator",
    icon: Shield,
    color: "from-gray-600 to-slate-800",
    actions: [
      { label: "System Logs", icon: FileText, path: "/logs" },
      { label: "API Status", icon: Building2, path: "/api-status" },
    ],
    stats: [
      { label: "API Uptime", value: "99.9%" },
      { label: "Last Backup", value: "1 hr ago" },
    ],
  },
};

export default function RoleDashboard({ role, branchName, region, totalBranches, onNavigate }: RoleDashboardProps) {
  const config = roleConfig[role];

  if (!config) {
    return <div>Invalid role</div>;
  }

  const Icon = config.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-7xl mx-auto space-y-8"
      >
        {/* Header */}
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r from-primary to-accent mb-4 shadow-lg"
          >
            <Icon className="w-10 h-10 text-white" />
          </motion.div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Welcome, {config.title}
          </h1>
          <p className="text-muted-foreground mt-2">Manage your branch operations efficiently</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {config.stats.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-2">
                  <CardDescription>{stat.label}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {typeof stat.value === "function" ? stat.value({ branchName, region, totalBranches }) : stat.value}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {config.actions.map((action, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Card
                className="cursor-pointer hover:shadow-xl transition-all duration-300 border-2 border-transparent hover:border-primary"
                onClick={() => onNavigate(action.path)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className={`p-3 rounded-lg bg-gradient-to-r ${config.color} text-white`}>
                      <action.icon className="w-6 h-6" />
                    </div>
                    <span>{action.label}</span>
                  </CardTitle>
                </CardHeader>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Role Tip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center"
        >
          <p className="text-sm text-muted-foreground">
            Need help? Contact <a href="mailto:support@bank.com" className="text-primary underline">support@bank.com</a>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}