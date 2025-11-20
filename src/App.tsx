// src/App.tsx
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet, Navigate } from "react-router-dom";

import { Layout } from "./components/Layout";

import Dashboard from "./pages/Dashboard";
import SignIn from "./pages/SignIn";
import Branches from "./pages/Branches";
import Employees from "./pages/Employees";
import Customers from "./pages/Customers";
import Accounts from "./pages/Accounts";
import Transactions from "./pages/Transactions";
import Loans from "./pages/Loans";
import Collaterals from "./pages/Collaterals";
import NotFound from "./pages/NotFound";
import LandingPage from "./pages/Landing";
import MyBranch from "./pages/MyBranch";
import MyAccount from "./pages/MyAccount";
import Transfer from "./pages/Transfer";
import TellerBranch from "./pages/TellerBranch";
import CustomerTransactions from "./pages/CustomerTransactions";
import TellerDashboard from "./pages/TellerDashboard";
import TellerProX from "./pages/TellerProX";
import ManagerDashboard from "./pages/ManagerDashboard";

const queryClient = new QueryClient();

// Auth Guard
const RequireAuth = ({ children }: { children: JSX.Element }) => {
  const user = localStorage.getItem("bankUser");
  return user ? children : <Navigate to="/signin" replace />;
};

// Layout wrapper
const AppLayout = () => (
  <Layout>
    <Outlet />
  </Layout>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <BrowserRouter>
        <Routes>
          {/* PUBLIC PAGES */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/signin" element={<SignIn />} />

          {/* PROTECTED PAGES */}
          <Route
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/branches" element={<Branches />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/teller-dashboard" element={<TellerDashboard />} />
            <Route path="/manager-dashboard" element={<ManagerDashboard />} />
            <Route path="/customertransaction" element={<CustomerTransactions />} />
            <Route path="/my-branch" element={<MyBranch />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/teller" element={<TellerProX />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/loans" element={<Loans />} />
            <Route path="/collaterals" element={<Collaterals />} />
            <Route path="/my-account" element={<MyAccount />} />
            <Route path="/transfer" element={<Transfer />} />
            <Route path="/teller-branch" element={<TellerBranch />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;