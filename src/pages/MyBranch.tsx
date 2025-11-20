"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Users,
  DollarSign,
  ArrowUpCircle,
  ArrowDownCircle,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface BranchStats {
  branch_name: string;
  total_employees: number;
  total_customers: number;
  total_accounts: number;
  today_deposits: number;
  today_withdrawals: number;
}

export default function MyBranch() {
  const { toast } = useToast();
  const [stats, setStats] = useState<BranchStats | null>(null);
  const [loading, setLoading] = useState(true);

  // ==============================================================
  // 1. READ USER + CLEAN branch_id (removes ":1", ":0", etc.)
  // ==============================================================
  const rawUser = JSON.parse(localStorage.getItem("bankUser") || "{}");
  const rawBranchId = rawUser.branch_id;

  // Clean: "1:1" → "1", "2:abc" → "2", "invalid" → error
  const branchId = rawBranchId
    ? String(rawBranchId).split(":")[0].trim()
    : null;

  console.log("[MyBranch] Raw branch_id:", rawBranchId, "→ Cleaned:", branchId);

  // ==============================================================
  // 2. FETCH BRANCH STATS
  // ==============================================================
  useEffect(() => {
    if (!branchId) {
      toast({
        title: "Authentication Error",
        description: "Branch ID not found. Please log in again.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    // Validate it's a number
    if (isNaN(Number(branchId))) {
      toast({
        title: "Invalid Branch ID",
        description: `Branch ID "${branchId}" is not valid.`,
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const fetchBranchStats = async () => {
      try {
        const url = `http://127.0.0.1:8000/api/branch_stats/?branch_id=${branchId}`;
        console.log("[MyBranch] Fetching →", url);

        const res = await fetch(url, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) {
          const errorText = await res.text();
          console.error("[MyBranch] HTTP Error:", res.status, errorText);
          throw new Error(`Failed to load branch stats (HTTP ${res.status})`);
        }

        const data: BranchStats = await res.json();
        console.log("[MyBranch] Success →", data);
        setStats(data);
      } catch (err: any) {
        console.error("[MyBranch] Fetch failed:", err);
        toast({
          title: "Network Error",
          description: err.message || "Could not connect to server",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBranchStats();
  }, [branchId, toast]);

  // ==============================================================
  // 3. UI: Loading / Error / Success
  // ==============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-medium text-gray-600 animate-pulse">
          Loading branch data...
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-red-600">Failed to load branch data.</div>
      </div>
    );
  }

  // ==============================================================
  // 4. RENDER DASHBOARD
  // ==============================================================
  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-600 to-black bg-clip-text text-transparent">
          {stats.branch_name}
        </h1>
        <p className="text-muted-foreground mt-1">Branch Overview • Live Data</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Total Employees */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Employees
            </CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_employees}</div>
          </CardContent>
        </Card>

        {/* Total Customers */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Customers
            </CardTitle>
            <Building2 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_customers}</div>
          </CardContent>
        </Card>

        {/* Active Accounts */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Active Accounts
            </CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_accounts}</div>
          </CardContent>
        </Card>

        {/* Today Deposits */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Today Deposits
            </CardTitle>
            <ArrowUpCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              UGX {stats.today_deposits.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        {/* Today Withdrawals */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Today Withdrawals
            </CardTitle>
            <ArrowDownCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              UGX {stats.today_withdrawals.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}