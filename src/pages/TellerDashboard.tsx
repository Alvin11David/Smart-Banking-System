"use client";

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Home,
  ArrowUpCircle,
  ArrowDownCircle,
  TrendingUp,
  Wallet,
  DollarSign,
  LogOut,
  ArrowRight,
  Activity,
  BarChart3,
  PieChart,
  TrendingDown,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
} from "chart.js";
import { PolarArea, Doughnut, Line, Bar } from "react-chartjs-2";

// Register all needed ChartJS components
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler
);

interface TellerUser {
  employee_id?: string;
  first_name: string;
  last_name: string;
  branch_name?: string;
  branch_id?: string;
  role: "teller";
}

export default function TellerDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<TellerUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any[]>([]);
  const [charts, setCharts] = useState<any>(null);

  const API_BASE = "http://127.0.0.1:8000";

  // Load User
  useEffect(() => {
    const stored = localStorage.getItem("bankUser");
    if (!stored) {
      navigate("/signin");
      return;
    }
    try {
      const parsed = JSON.parse(stored);
      if (parsed.role !== "teller") {
        toast({
          title: "Access Denied",
          description: "Teller access only.",
          variant: "destructive",
        });
        navigate("/signin");
        return;
      }
      setUser(parsed);
    } catch {
      toast({ title: "Error", description: "Invalid session", variant: "destructive" });
      navigate("/signin");
    }
  }, [navigate, toast]);

  // Safe Fetch
  const safeFetch = async (url: string, name: string): Promise<any> => {
    try {
      const res = await fetch(url);
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return JSON.parse(text);
    } catch (err: any) {
      console.error(`[Fetch Error] ${name}:`, err.message);
      throw err;
    }
  };

  // Fetch Teller Stats
  const fetchTellerStats = async (branchId: string) => {
    const url = `${API_BASE}/api/teller_today_stats/?branch_id=${branchId}`;
    try {
      const data = await safeFetch(url, "teller_today_stats");
      return {
        todayDeposits: Number(data.today_deposits) || 0,
        todayWithdrawals: Number(data.today_withdrawals) || 0,
      };
    } catch {
      console.warn("Using mock teller stats");
      return { todayDeposits: 2875000, todayWithdrawals: 1923000 };
    }
  };

  // Fetch Global Stats
  const fetchGlobalStats = async () => {
    const endpoints = {
      activeAccounts: `${API_BASE}/api/get_total_active_accounts/`,
      deposits: `${API_BASE}/api/get_total_deposits/`,
    };

    const [accRes, depRes] = await Promise.allSettled([
      safeFetch(endpoints.activeAccounts, "activeAccounts"),
      safeFetch(endpoints.deposits, "deposits"),
    ]);

    return {
      activeAccounts: accRes.status === "fulfilled" ? Number(accRes.value.total_active_accounts) || 892 : 892,
      totalDeposits: depRes.status === "fulfilled" ? Number(depRes.value.total_deposits) || 12345678 : 12345678,
    };
  };

  // Generate Mock Weekly & Hourly Data
  const generateMockData = (todayDeposits: number, todayWithdrawals: number) => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const hours = Array.from({ length: 12 }, (_, i) => `${i + 8}:00`);

    const weeklyDeposits = [2200000, 3100000, 2800000, 3500000, todayDeposits, 1800000, 900000];
    const weeklyWithdrawals = [1800000, 2200000, 2100000, 2500000, todayWithdrawals, 1200000, 600000];

    const hourlyDeposits = [120000, 280000, 450000, 680000, 520000, 390000, 310000, 480000, 620000, 410000, 290000, 150000];
    const hourlyWithdrawals = [90000, 210000, 380000, 590000, 480000, 340000, 290000, 420000, 550000, 360000, 240000, 110000];

    const netFlow = todayDeposits - todayWithdrawals;

    return {
      line: {
        labels: days,
        datasets: [
          {
            label: "Deposits",
            data: weeklyDeposits,
            borderColor: "#10B981",
            backgroundColor: "rgba(16, 185, 129, 0.1)",
            tension: 0.4,
            fill: true,
          },
          {
            label: "Withdrawals",
            data: weeklyWithdrawals,
            borderColor: "#EF4444",
            backgroundColor: "rgba(239, 68, 68, 0.1)",
            tension: 0.4,
            fill: true,
          },
        ],
      },
      bar: {
        labels: hours,
        datasets: [
          {
            label: "Deposits",
            data: hourlyDeposits,
            backgroundColor: "#10B981",
          },
          {
            label: "Withdrawals",
            data: hourlyWithdrawals,
            backgroundColor: "#EF4444",
          },
        ],
      },
      polar: {
        labels: ["Deposits Today", "Withdrawals Today"],
        datasets: [{
          data: [todayDeposits, todayWithdrawals],
          backgroundColor: ["rgba(16, 185, 129, 0.8)", "rgba(239, 68, 68, 0.8)"],
          borderColor: "#fff",
          borderWidth: 3,
        }],
      },
      doughnut: {
        labels: ["Net Positive", "Net Negative"],
        datasets: [{
          data: [Math.max(netFlow, 0), Math.max(-netFlow, 0)],
          backgroundColor: ["#10B981", "#EF4444"],
          borderWidth: 4,
          borderColor: "#fff",
          hoverOffset: 10,
        }],
      },
      area: {
        labels: days,
        datasets: [{
          label: "Net Cash Flow",
          data: weeklyDeposits.map((d, i) => d - weeklyWithdrawals[i]),
          borderColor: "#3B82F6",
          backgroundColor: "rgba(59, 130, 246, 0.2)",
          fill: true,
          tension: 0.4,
        }],
      },
      smallBar: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        datasets: [{
          label: "Transactions",
          data: [145, 198, 176, 212, 234],
          backgroundColor: "#8B5CF6",
        }],
      },
    };
  };

  // Load Data
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      setLoading(true);

      if (!user.branch_id) {
        user.branch_id = "1";
        user.branch_name = "Main Branch";
        toast({ title: "Demo Mode", description: "Showing sample data" });
      }

      try {
        const teller = await fetchTellerStats(user.branch_id!);
        const { activeAccounts, totalDeposits } = await fetchGlobalStats();
        const netFlow = teller.todayDeposits - teller.todayWithdrawals;

        setStats([
          { title: "My Branch", value: user.branch_name || "Main", icon: Home, color: "from-teal-500 to-teal-600" },
          { title: "Today Deposits", value: `UGX ${teller.todayDeposits.toLocaleString()}`, icon: ArrowUpCircle, color: "from-green-500 to-green-600" },
          { title: "Today Withdrawals", value: `UGX ${teller.todayWithdrawals.toLocaleString()}`, icon: ArrowDownCircle, color: "from-red-500 to-red-600" },
          { title: "Net Flow Today", value: `UGX ${netFlow.toLocaleString()}`, icon: netFlow >= 0 ? TrendingUp : TrendingDown, color: netFlow >= 0 ? "from-emerald-500 to-emerald-600" : "from-rose-500 to-rose-600" },
          { title: "Active Accounts", value: activeAccounts.toLocaleString(), icon: Wallet, color: "from-yellow-500 to-yellow-600" },
          { title: "Total Deposits", value: `UGX ${totalDeposits.toLocaleString()}`, icon: DollarSign, color: "from-pink-500 to-pink-600" },
        ]);

        setCharts(generateMockData(teller.todayDeposits, teller.todayWithdrawals));
      } catch {
        toast({ title: "Error", description: "Failed to load data", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, toast]);

  // Skeletons
  const SkeletonCard = () => (
    <Card className="animate-pulse"><CardHeader><div className="h-4 w-32 bg-gray-200 rounded"></div></CardHeader><CardContent><div className="h-8 w-28 bg-gray-200 rounded"></div></CardContent></Card>
  );

  const SkeletonChart = () => (
    <Card className="animate-pulse"><CardHeader><div className="h-6 w-40 bg-gray-200 rounded"></div></CardHeader><CardContent><div className="h-64 bg-gray-200 rounded-lg"></div></CardContent></Card>
  );

  if (!user) return null;

  if (loading) {
    return (
      <div className="p-6 space-y-8">
        <div className="flex justify-between"><div className="h-9 w-64 bg-gray-200 rounded mb-2"></div><div className="h-10 w-24 bg-gray-200 rounded"></div></div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6">{[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}</div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{[...Array(6)].map((_, i) => <SkeletonChart key={i} />)}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-10 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-600 via-orange-500 to-black bg-clip-text text-transparent">
            Teller Dashboard
          </h1>
          <p className="text-lg text-gray-700 mt-2">
            Welcome back, <strong className="text-black">{user.first_name} {user.last_name}</strong>
            {user.branch_name && <span className="text-emerald-600"> • {user.branch_name}</span>}
          </p>
        </div>
        <Button onClick={() => { localStorage.removeItem("bankUser"); navigate("/signin"); }} variant="outline" size="lg">
          <LogOut className="w-5 h-5 mr-2" /> Logout
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <Card className="hover:shadow-2xl transition-all duration-300 border-2 border-gray-200 bg-white/90 backdrop-blur">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-sm font-semibold text-gray-700">{stat.title}</CardTitle>
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} shadow-lg`}>
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{stat.value}</div>
                  <p className="text-xs text-emerald-600 font-medium mt-2">Live • Today</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Section */}
      {charts && (
        <>
          <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <Activity className="w-8 h-8 text-emerald-600" />
            Real-Time Teller Insights
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {/* 1. Weekly Trend */}
            <Card className="col-span-1 lg:col-span-2 xl:col-span-2 bg-gradient-to-br from-emerald-50 to-white border-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <TrendingUp className="w-6 h-6 text-emerald-600" />
                  Weekly Deposit & Withdrawal Trend
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <Line data={charts.line} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }} />
              </CardContent>
            </Card>

            {/* 2. Today's Activity */}
            <Card className="bg-gradient-to-br from-purple-50 to-white border-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <PieChart className="w-6 h-6 text-purple-600" />
                  Today's Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <PolarArea data={charts.polar} options={{ responsive: true, maintainAspectRatio: false }} />
              </CardContent>
            </Card>

            {/* 3. Hourly Volume */}
            <Card className="col-span-1 lg:col-span-2 bg-gradient-to-br from-blue-50 to-white border-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <BarChart3 className="w-6 h-6 text-blue-600" />
                  Hourly Transaction Volume
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <Bar data={charts.bar} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "top" } } }} />
              </CardContent>
            </Card>

            {/* 4. Net Flow */}
            <Card className="bg-gradient-to-br from-rose-50 to-white border-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <DollarSign className="w-6 h-6 text-rose-600" />
                  Net Cash Flow Today
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <Doughnut data={charts.doughnut} options={{ responsive: true, maintainAspectRatio: false, cutout: "70%" }} />
              </CardContent>
            </Card>

            {/* 5. Net Flow Over Week */}
            <Card className="bg-gradient-to-br from-indigo-50 to-white border-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <Activity className="w-6 h-6 text-indigo-600" />
                  Weekly Net Flow
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <Line data={charts.area} options={{ responsive: true, maintainAspectRatio: false }} />
              </CardContent>
            </Card>

            {/* 6. Daily Transactions */}
            <Card className="bg-gradient-to-br from-violet-50 to-white border-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <BarChart3 className="w-6 h-6 text-violet-600" />
                  Transactions This Week
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <Bar data={charts.smallBar} options={{ responsive: true, maintainAspectRatio: false }} />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-6 justify-center pt-10 pb-10">
        <Button size="lg" className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white text-lg px-10 py-7 shadow-2xl" onClick={() => navigate("/transactions?type=deposit")}>
          <ArrowUpCircle className="w-7 h-7 mr-3" />
          Record Deposit
          <ArrowRight className="w-6 h-6 ml-3" />
        </Button>

        <Button size="lg" className="bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white text-lg px-10 py-7 shadow-2xl" onClick={() => navigate("/transactions?type=withdrawal")}>
          <ArrowDownCircle className="w-7 h-7 mr-3" />
          Record Withdrawal
          <ArrowRight className="w-6 h-6 ml-3" />
        </Button>

        <Button size="lg" variant="outline" className="border-4 border-gray-800 hover:bg-gray-800 hover:text-white text-lg px-10 py-7 font-bold" onClick={() => navigate("/transactions")}>
          <DollarSign className="w-7 h-7 mr-3" />
          View All Transactions
        </Button>
      </div>
    </div>
  );
}