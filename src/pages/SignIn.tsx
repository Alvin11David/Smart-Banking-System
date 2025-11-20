"use client";

import { useState, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2,
  Users,
  Shield,
  LogIn,
  ChevronRight,
  User,
  AlertCircle,
  DollarSign,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Canvas } from "@react-three/fiber";
import { DroneModel } from "@/components/DroneModel";

// ──────────────────────────────
//  ALL ROLES
// ──────────────────────────────
type UserRole = "branch_manager" | "head_office_admin" | "teller" | "customer";

interface RoleInfo {
  label: string;
  icon: React.ElementType;
  color: string;
}

const roleInfo: Record<UserRole, RoleInfo> = {
  branch_manager: { label: "Branch Manager", icon: Building2, color: "from-black to-yellow-500" },
  head_office_admin: { label: "Head Office Admin", icon: Shield, color: "from-black to-yellow-500" },
  teller: { label: "Teller", icon: DollarSign, color: "from-green-600 to-green-700" },
  customer: { label: "Customer", icon: CreditCard, color: "from-blue-600 to-blue-700" },
};

export default function SignIn() {
  const navigate = useNavigate();
  const [employeeId, setEmployeeId] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole | "">("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<any>(null);

  // ──────────────────────────────────────────────────────────────
  //  API BASE – use Vite proxy
  // ──────────────────────────────────────────────────────────────
  const API_BASE = import.meta.env.DEV ? "/api" : "http://127.0.0.1:8000/api";

  const handleSignIn = async () => {
  if (!employeeId || !selectedRole) {
    setError("Please enter ID and select role");
    return;
  }

  setError("");
  setIsLoading(true);

  try {
    const response = await fetch(`${API_BASE}/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_id: employeeId.trim(),
        role: selectedRole,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    // Save user
    localStorage.setItem("bankUser", JSON.stringify(data.user));
    setUser(data.user);

    // NAVIGATE BASED ON ROLE
    const role = data.user.role;

    setTimeout(() => {
      if (role === "teller") {
        navigate("/teller-dashboard");  // TELLER DASHBOARD
      } else if (role === "branch_manager") {
        navigate("/manager-dashboard");
      } else if (role === "head_office_admin") {
        navigate("/head-office");
      } else if (role === "customer") {
        navigate("/dashboard");
      } else {
        navigate("/dashboard");  // fallback
      }
    }, 800);

  } catch (err: any) {
    console.error("Login error:", err);
    setError(err.message || "Login failed. Check console.");
  } finally {
    setIsLoading(false);
  }
};

  const role = selectedRole ? roleInfo[selectedRole] : null;
  const Icon = role?.icon;

  return (
    <>
      {/* Background */}
      <div className="fixed inset-0 bg-white -z-10" />
      <div className="fixed inset-0 pointer-events-none">
        <Canvas
          camera={{ position: [0, 0, 20], fov: 50 }}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
          onError={(e) => console.warn("WebGL error:", e)}
        >
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} intensity={1} />
          <Suspense fallback={null}>
            <DroneModel scale={0.5} />
          </Suspense>
        </Canvas>
      </div>

      {/* Blobs */}
      <motion.div
        animate={{ x: [0, 120, 0], y: [0, -120, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
        className="fixed top-20 left-20 w-96 h-96 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full blur-3xl opacity-10"
      />
      <motion.div
        animate={{ x: [0, -140, 0], y: [0, 140, 0] }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
        className="fixed bottom-20 right-20 w-80 h-80 bg-gradient-to-r from-black/10 to-yellow-500/20 rounded-full blur-3xl opacity-10"
      />

      <div className="min-h-screen flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="w-full max-w-md"
        >
          <Card className="bg-white/95 backdrop-blur-lg border border-gray-200 shadow-2xl">
            <CardHeader className="text-center pb-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r from-black to-yellow-500 mb-6 shadow-xl"
              >
                <LogIn className="w-10 h-10 text-white" />
              </motion.div>
              <CardTitle className="text-4xl font-bold bg-gradient-to-r from-black to-yellow-500 bg-clip-text text-transparent">
                Smart Banking Portal
              </CardTitle>
              <CardDescription className="text-gray-600 mt-3 text-base">
                Sign in with your Employee / Customer ID and Role
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* ID Input */}
              <div className="space-y-3">
                <Label className="text-gray-800 text-base font-medium flex items-center gap-2">
                  <User className="w-5 h-5" />
                  {selectedRole === "customer" ? "Customer ID" : "Employee ID"}
                </Label>
                <Input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSignIn()}
                  placeholder={selectedRole === "customer" ? "e.g., 1001" : "e.g., 2"}
                  className="h-14 text-base bg-gray-50 border-gray-300 focus:ring-2 focus:ring-yellow-500"
                />
              </div>

              {/* Role Selector */}
              <div className="space-y-3">
                <Label className="text-gray-800 text-base font-medium">Your Role</Label>
                <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as UserRole)}>
                  <SelectTrigger className="h-14 text-base bg-gray-50 border-gray-300">
                    <SelectValue placeholder="Select your role..." />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(roleInfo).map(([key, info]) => {
                      const RoleIcon = info.icon;
                      return (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg bg-gradient-to-r ${info.color}`}>
                              <RoleIcon className="w-5 h-5 text-white" />
                            </div>
                            <span className="font-medium">{info.label}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* Role Preview */}
              {selectedRole && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="p-4 rounded-xl bg-gradient-to-r from-gray-100 to-yellow-50 border border-yellow-200"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-gradient-to-r ${role?.color}`}>
                      {Icon && <Icon className="w-5 h-5 text-white" />}
                    </div>
                    <p className="font-medium text-gray-900">{role?.label}</p>
                  </div>
                </motion.div>
              )}

              {/* Error */}
              {error && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                  <Alert className="bg-red-50 border-red-200 text-red-800">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </motion.div>
              )}

              {/* Success Preview */}
              {user && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-5 rounded-xl bg-gradient-to-r from-gray-100 to-green-50 border border-green-200"
                >
                  <p className="font-bold text-lg text-green-800">
                    Welcome, {user.first_name} {user.last_name}!
                  </p>
                  <p className="text-sm text-gray-700">
                    {user.position || user.account_type} • {user.branch_name || "Main Branch"}
                  </p>
                </motion.div>
              )}

              {/* Sign In Button */}
              <Button
                onClick={handleSignIn}
                disabled={!employeeId || !selectedRole || isLoading}
                className="w-full h-14 text-lg font-bold bg-gradient-to-r from-black to-yellow-500 hover:from-black/90 hover:to-yellow-600 text-white shadow-lg"
              >
                {isLoading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-6 h-6 border-3 border-white border-t-transparent rounded-full"
                  />
                ) : (
                  <>
                    Sign In
                    <ChevronRight className="ml-2 w-6 h-6" />
                  </>
                )}
              </Button>

              <p className="text-center text-xs text-gray-500">
                Try:{" "}
                <code className="bg-gray-100 px-2 py-1 rounded">1</code> + <strong>Branch Manager</strong> •{" "}
                <code className="bg-gray-100 px-2 py-1 rounded">2</code> + <strong>Teller</strong> •{" "}
                <code className="bg-gray-100 px-2 py-1 rounded">1001</code> + <strong>Customer</strong>
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </>
  );
}