"use client";

import { ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2,
  Users,
  UserCircle,
  Wallet,
  ArrowRightLeft,
  Banknote,
  FileText,
  LayoutDashboard,
  Menu,
  X,
  Home,
  CreditCard,
  ArrowUpCircle,
  LogOut,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./ui/button";
import { ParticleBackground } from "./ParticleBackground";
import { useNavigate } from "react-router-dom";

type UserRole = "branch_manager" | "teller" | "customer";

interface BankUser {
  role: UserRole;
  first_name: string;
  last_name: string;
  position?: string;
  branch_name?: string;
  account_type?: string;
}

interface NavItem {
  path: string;
  label: string;
  icon: any;
  roles: UserRole[];
}

const ALL_NAV_ITEMS: NavItem[] = [
  { path: "/dashboard",    label: "Dashboard",    icon: LayoutDashboard, roles: ["customer"] },
  { path: "/manager-dashboard",    label: "Dashboard",    icon: LayoutDashboard, roles: ["branch_manager"] },
  { path: "/teller-dashboard",    label: "Dashboard",    icon: LayoutDashboard, roles: ["teller"] },
  { path: "/branches",     label: "Branches",     icon: Building2,       roles: ["branch_manager"] },
  { path: "/employees",    label: "Employees",    icon: Users,           roles: ["branch_manager"] },
  { path: "/customers",    label: "Customers",    icon: UserCircle,      roles: ["branch_manager"] },
  { path: "/accounts",     label: "Accounts",     icon: Wallet,          roles: ["branch_manager", "teller"] },
  { path: "/transactions", label: "Transactions", icon: ArrowRightLeft,  roles: ["branch_manager", "teller"] },
  { path: "/customertransaction", label: "Transactions", icon: ArrowRightLeft,  roles: ["customer"] },
  { path: "/loans",        label: "Loans",        icon: Banknote,        roles: ["branch_manager"] },
  { path: "/collaterals",  label: "Collaterals",  icon: FileText,        roles: ["branch_manager"] },
  { path: "/my-account",   label: "My Account",   icon: CreditCard,      roles: ["customer"] },
  { path: "/transfer",     label: "Transfer",     icon: ArrowUpCircle,   roles: ["customer"] },
];

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState<BankUser | null>(null);
  const navigate = useNavigate();
  // Load user
  useEffect(() => {
    const stored = localStorage.getItem("bankUser");
    if (stored) {
      setUser(JSON.parse(stored));
    }
  }, []);

  // Filter nav items
  const navItems = user
    ? ALL_NAV_ITEMS.filter((i) => i.roles.includes(user.role))
    : [];

  // Bypass layout for landing page
  if (location.pathname === "/") {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col h-screen max-h-screen relative">
      <ParticleBackground />

      {/* ---------- Header ---------- */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="glass sticky top-0 z-50 border-b border-border/50"
      >
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Left: Logo */}
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden"
            >
              {sidebarOpen ? <X /> : <Menu />}
            </Button>

            <motion.div
              className="flex items-center gap-2"
              whileHover={{ scale: 1.05 }}
            >
              <Banknote className="h-8 w-8 text-accent animate-glow" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Smart Banking System
              </h1>
            </motion.div>
          </div>

          {/* Right: Greeting + Theme + Logout */}
          <div className="flex items-center gap-4">
            {/* Greeting */}
            {user && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="hidden md:flex items-center gap-3 text-sm font-medium text-gray-700"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center text-white font-bold">
                  {user.first_name[0]}
                </div>
                <div>
                  <p className="font-semibold">
                    Welcome, {user.first_name} {user.last_name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user.position || user.account_type} • {user.branch_name || "Main Branch"}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Logout */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                localStorage.removeItem("bankUser");
                navigate("/signin");
              }}
              className="text-gray-600 hover:text-red-600"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </motion.header>

      <div className="flex flex-1 max-h-[calc(100vh-4rem)]">
        {/* ---------- Sidebar ---------- */}
        <motion.aside
          initial={{ x: -300 }}
          animate={{ x: sidebarOpen ? 0 : -300 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className={`fixed lg:sticky top-[4rem] left-0 h-[calc(100vh-4rem)] w-64 glass border-r border-border/50 z-40 ${
            sidebarOpen ? "block" : "hidden lg:block"
          }`}
        >
          <nav className="p-4 space-y-2 h-full flex flex-col overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Link key={item.path} to={item.path}>
                  <motion.div
                    whileHover={{ scale: 1.05, x: 5 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      variant={isActive ? "default" : "ghost"}
                      className={`w-full justify-start gap-3 ${
                        isActive
                          ? "bg-gradient-to-r from-primary to-primary-glow text-primary-foreground shadow-lg"
                          : "hover:glass"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </Button>
                  </motion.div>
                </Link>
              );
            })}
          </nav>
        </motion.aside>

        {/* ---------- Main Content ---------- */}
        <main className="flex-1 p-6 lg:p-8 flex flex-col max-h-[calc(100vh-4rem)]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex-1 overflow-y-auto"
          >
            {children || <div className="flex-1" />}
          </motion.div>
        </main>
      </div>
    </div>
  );
};