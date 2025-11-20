// src/pages/TellerBranch.tsx
"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  DollarSign,
  TrendingUp,
  Users,
  Building2,
  Activity,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface TellerInfo {
  employee_id: string;
  first_name: string;
  last_name: string;
  branch_name: string;
  branch_id?: number;
}

interface TellerTodayStats {
  teller_id: string;
  today_deposits: number;
  today_withdrawals: number;
  transaction_count: number;
}

interface BranchStats {
  branch_name: string;
  total_employees: number;
  total_customers: number;
  total_accounts: number;
  today_deposits: number;
  today_withdrawals: number;
}

export default function TellerBranch() {
  const [teller, setTeller] = useState<TellerInfo | null>(null);
  const [todayStats, setTodayStats] = useState<TellerTodayStats | null>(null);
  const [branchStats, setBranchStats] = useState<BranchStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  // === GET CURRENT TELLER ONCE ===
  const getCurrentTeller = () => {
    const raw = localStorage.getItem("bankUser");
    if (!raw) return null;

    try {
      const user = JSON.parse(raw);
      if (user.role === "teller" && user.employee_id) {
        return {
          employee_id: user.employee_id,
          first_name: user.first_name || "Teller",
          last_name: user.last_name || "",
          branch_name: user.branch_name || "Unknown Branch",
        };
      }
    } catch (e) {
      console.error("Failed to parse bankUser:", e);
    }
    return null;
  };

  const loggedInTeller = getCurrentTeller();
  const tellerId = loggedInTeller?.employee_id || "unknown";

  // === CSRF HELPER ===
  const getCookie = (name: string): string | null => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()?.split(";").shift() || null;
    return null;
  };

  // === FETCH DATA FUNCTION ===
  const fetchAllData = async () => {
    if (!tellerId || tellerId === "unknown") return;

    setLoading(true);
    const csrf = getCookie("csrftoken") || "";
    const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

    try {
      // 1. Teller Info
      const tellerRes = await fetch(`${API_URL}/get_teller_info/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrf,
          // Add authentication header
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
          // Add credentials mode
          credentials: "include",
        },
        body: JSON.stringify({ teller_ids: [tellerId] }),
      });

      if (!tellerRes.ok) throw new Error("Failed to fetch teller info");

      const tellerData = await tellerRes.json();
      if (!Array.isArray(tellerData) || tellerData.length === 0)
        throw new Error("Teller not found");

      const tellerInfo = tellerData[0] as TellerInfo;
      setTeller(tellerInfo);

      // 2. Get branch_id
      let branchId = tellerInfo.branch_id;
      if (!branchId) {
        const branchRes = await fetch(
          `${API_URL}/get_branches/?branch_name=${encodeURIComponent(
            tellerInfo.branch_name
          )}`
        );
        if (branchRes.ok) {
          const branches = await branchRes.json();
          branchId =
            branches.branches?.[0]?.branch_id || branches[0]?.branch_id;
        }
      }

      if (!branchId) throw new Error("Branch not found");

      // 3. Today Stats
      const todayRes = await fetch(
        `${API_URL}/teller_today_stats/?branch_id=${branchId}&teller_id=${tellerId}`
      );
      if (todayRes.ok) {
        setTodayStats(await todayRes.json());
      } else {
        setTodayStats({
          teller_id: tellerId,
          today_deposits: 0,
          today_withdrawals: 0,
          transaction_count: 0,
        });
      }

      // 4. Branch Stats
      const branchRes = await fetch(
        `${API_URL}/branch_stats/?branch_id=${branchId}`
      );
      if (branchRes.ok) {
        setBranchStats(await branchRes.json());
      }
    } catch (error: any) {
      console.error("[TellerBranch] Fetch error:", error);
      toast({
        title: "Data Load Failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // === AUTO-REFRESH EVERY 30 SECONDS ===
  useEffect(() => {
    if (!loggedInTeller) {
      toast({
        title: "Access Denied",
        description: "Please log in as a teller.",
        variant: "destructive",
      });
      navigate("/signin");
      return;
    }

    fetchAllData(); // Initial load
    const interval = setInterval(fetchAllData, 30_000); // Every 30s

    return () => clearInterval(interval); // Cleanup
  }, [loggedInTeller, navigate, toast]); // ← Dependencies are stable

  // === CURRENCY FORMATTER ===
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-UG", {
      style: "currency",
      currency: "UGX",
      minimumFractionDigits: 0,
    }).format(amount);

  // === NOT LOGGED IN ===
  if (!loggedInTeller) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="w-96 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-red-600">Access Denied</CardTitle>
          </CardHeader>
          <CardContent>
            <button
              onClick={() => navigate("/signin")}
              className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              Go to Sign In
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
            Teller Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Welcome back,{" "}
            <strong>
              {teller?.first_name || loggedInTeller.first_name}{" "}
              {teller?.last_name || loggedInTeller.last_name}
            </strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="secondary" className="text-sm">
            <Building2 className="h-3 w-3 mr-1" />
            {teller?.branch_name || loggedInTeller.branch_name}
          </Badge>
          <Badge variant="outline" className="text-xs">
            ID: {teller?.employee_id || tellerId}
          </Badge>
          <Badge variant="default" className="bg-green-600">
            <Activity className="h-3 w-3 mr-1" />
            Live
          </Badge>
        </div>
      </motion.div>

      {/* Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-9 w-40" />
                <Skeleton className="h-4 w-24 mt-2" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="border-green-200 dark:border-green-800">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Today's Deposits
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(todayStats?.today_deposits || 0)}
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center mt-1">
                    <TrendingUp className="h-3 w-3 mr-1 text-green-600" />
                    {todayStats?.transaction_count || 0} deposits
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="border-red-200 dark:border-red-800">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Today's Withdrawals
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-red-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(todayStats?.today_withdrawals || 0)}
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center mt-1">
                    <Activity className="h-3 w-3 mr-1 text-red-600" />
                    Net:{" "}
                    {formatCurrency(
                      (todayStats?.today_deposits || 0) -
                        (todayStats?.today_withdrawals || 0)
                    )}
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
            >
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Branch Customers
                  </CardTitle>
                  <Users className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {branchStats?.total_customers?.toLocaleString() || "0"}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {branchStats?.total_accounts?.toLocaleString() || "0"}{" "}
                    accounts
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
            >
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Branch Staff
                  </CardTitle>
                  <Users className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {branchStats?.total_employees?.toLocaleString() || "0"}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Active tellers
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          </>
        )}
      </div>

      {/* Branch Summary */}
      {branchStats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                {branchStats.branch_name} - Today's Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Deposits
                  </p>
                  <p className="text-3xl font-bold text-green-600">
                    {formatCurrency(branchStats.today_deposits)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Withdrawals
                  </p>
                  <p className="text-3xl font-bold text-red-600">
                    {formatCurrency(branchStats.today_withdrawals)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Net Flow</p>
                  <p
                    className={`text-3xl font-bold ${
                      branchStats.today_deposits -
                        branchStats.today_withdrawals >=
                      0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {formatCurrency(
                      branchStats.today_deposits - branchStats.today_withdrawals
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Footer */}
      <div className="flex flex-col sm:flex-row justify-between items-center text-xs text-muted-foreground pt-4 border-t">
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Auto-refreshes every 30 seconds
        </div>
        <div>Updated: {new Date().toLocaleTimeString()}</div>
      </div>
    </div>
  );
}
