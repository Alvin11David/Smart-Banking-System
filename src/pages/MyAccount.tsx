"use client";

import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  User,
  Phone,
  CreditCard,
  DollarSign,
  ArrowUpCircle,
  ArrowDownCircle,
  Building,
  Calendar,
  FileText,
  AlertCircle,
  Download,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import html2pdf from "html2pdf.js";
import React from "react";

// ---------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------
interface Customer {
  customer_id: string;
  first_name: string;
  last_name: string;
  phone_contact: string;
  NIN_number: string;
  branch_name: string;
  Gender: string;
}

interface AccountInfo {
  account_number: string;
  account_type: string;
  balance: number;
  loan_value: number;
  loan_value_to_pay: number;
  account_status: string;
  date_opened?: string;
}

interface Transaction {
  transaction_id: number;
  date_of_transaction: string;
  time_of_transaction: string;
  transaction_type: "deposit" | "withdraw";
  transaction_amount: number;
  entry_type: "Credit" | "Debit";
}

interface AccountSummary {
  account_info: AccountInfo;
  transaction_summary: {
    total_transactions: number;
    total_deposits: number;
    total_withdrawals: number;
    net_change: number;
  };
  transactions: Transaction[];
}

// ---------------------------------------------------------------------
// PDF Template Component (Hidden, Print-Ready)
// ---------------------------------------------------------------------
const StatementPDF = React.forwardRef<HTMLDivElement, { data: AccountSummary; customer: Customer }>(
  ({ data, customer }, ref) => {
    const { account_info, transaction_summary, transactions } = data;
    const { total_deposits, total_withdrawals, net_change } = transaction_summary;

    return (
      <div
        ref={ref}
        className="p-10 bg-white text-black"
        style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif", fontSize: "12px" }}
      >
        {/* Header */}
        <div className="text-center mb-8 pb-4 border-b-2 border-green-700">
          <h1 className="text-3xl font-bold text-green-700">Smart Banking System</h1>
          <p className="text-lg font-medium text-gray-700 mt-1">Account Statement</p>
          <p className="text-sm text-gray-500 mt-1">
            Generated on {format(new Date(), "dd MMMM yyyy 'at' HH:mm")}
          </p>
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-1 mb-6 text-sm">
          <div><strong>Customer:</strong> {customer.first_name} {customer.last_name}</div>
          <div><strong>Account:</strong> {account_info.account_number}</div>
          <div><strong>Phone:</strong> {customer.phone_contact}</div>
          <div><strong>Type:</strong> {account_info.account_type}</div>
          <div><strong>NIN:</strong> {customer.NIN_number}</div>
          <div><strong>Status:</strong> <span className="text-green-600 font-bold">{account_info.account_status}</span></div>
          <div><strong>Branch:</strong> {customer.branch_name}</div>
          <div><strong>Balance:</strong> <span className="text-xl font-bold text-blue-700">UGX {account_info.balance.toLocaleString()}</span></div>
        </div>

        {/* Summary Boxes */}
        <div className="grid grid-cols-3 gap-4 mb-8 text-center">
          <div className="p-4 bg-green-50 border-2 border-green-300 rounded">
            <p className="text-xs font-medium text-green-600">Total Deposits</p>
            <p className="text-lg font-bold text-green-700">UGX {total_deposits.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-red-50 border-2 border-red-300 rounded">
            <p className="text-xs font-medium text-red-600">Total Withdrawals</p>
            <p className="text-lg font-bold text-red-700">UGX {total_withdrawals.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-blue-50 border-2 border-blue-300 rounded">
            <p className="text-xs font-medium text-blue-600">Net Change</p>
            <p className={`text-lg font-bold ${net_change >= 0 ? "text-green-700" : "text-red-700"}`}>
              {net_change >= 0 ? "+" : ""}UGX {Math.abs(net_change).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Transactions Table */}
        <h2 className="text-lg font-bold mb-3 text-gray-800 border-b pb-1">Transaction History</h2>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 p-2 text-left font-bold">Date</th>
              <th className="border border-gray-300 p-2 text-left font-bold">Type</th>
              <th className="border border-gray-300 p-2 text-right font-bold">Amount</th>
              <th className="border border-gray-300 p-2 text-center font-bold">Entry</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-4 text-gray-500 border border-gray-300">
                  No transactions recorded.
                </td>
              </tr>
            ) : (
              transactions.map((tx) => (
                <tr key={tx.transaction_id} className="hover:bg-gray-50">
                  <td className="border border-gray-300 p-2">
                    {format(new Date(tx.date_of_transaction), "dd MMM yyyy")}
                  </td>
                  <td className="border border-gray-300 p-2 capitalize">{tx.transaction_type}</td>
                  <td className="border border-gray-300 p-2 text-right font-medium">
                    UGX {tx.transaction_amount.toLocaleString()}
                  </td>
                  <td className="border border-gray-300 p-2 text-center">
                    <span
                      className={`inline-block px-3 py-1 text-xs font-bold rounded-full ${
                        tx.entry_type === "Credit"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {tx.entry_type}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Footer */}
        <div className="mt-12 pt-6 border-t-2 border-gray-300 text-center text-xs text-gray-500">
          <p className="font-medium">Smart Banking System • Confidential • Do not share</p>
          <p className="mt-1">This is a system-generated statement. For inquiries, contact your branch.</p>
        </div>
      </div>
    );
  }
);
StatementPDF.displayName = "StatementPDF";

// ---------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------
export default function MyAccount() {
  const { toast } = useToast();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  const rawUser = JSON.parse(localStorage.getItem("bankUser") || "{}");
  const customerId = rawUser.customer_id;

  // -----------------------------------------------------------------
  // PDF Download Handler (REAL DOWNLOAD)
  // -----------------------------------------------------------------
  const handleDownloadPDF = () => {
    if (!printRef.current || !summary) {
      toast({
        title: "Error",
        description: "Statement not ready. Please wait.",
        variant: "destructive",
      });
      return;
    }

    const element = printRef.current;

    const opt = {
      margin: [0.5, 0.5, 0.5, 0.5],
      filename: `Statement_${summary.account_info.account_number}_${format(new Date(), "yyyyMMdd_HHmm")}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true },
      jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
    };

    toast({
      title: "Generating PDF...",
      description: "Please wait while we prepare your statement.",
    });

    html2pdf()
      .set(opt)
      .from(element)
      .save()
      .then(() => {
        toast({
          title: "Downloaded!",
          description: "Your account statement has been saved as PDF.",
        });
      })
      .catch((err: any) => {
        console.error("PDF generation error:", err);
        toast({
          title: "PDF Failed",
          description: "Could not generate PDF. Please try again.",
          variant: "destructive",
        });
      });
  };

  // -----------------------------------------------------------------
  // Fetch Data
  // -----------------------------------------------------------------
  useEffect(() => {
    if (!customerId) {
      toast({
        title: "Access Denied",
        description: "Customer not logged in.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const fetchCustomer = async () => {
      try {
        const res = await fetch(`/api/get_customers/?customer_id=${customerId}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setCustomer(data[0] as Customer);
        } else {
          throw new Error("Customer not found");
        }
      } catch (err: any) {
        toast({
          title: "Profile Error",
          description: err.message,
          variant: "destructive",
        });
      }
    };

    const fetchStatement = async () => {
      try {
        const url = `/api/get_account_statement/?customer_id=${customerId}`;
        const res = await fetch(url);
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`HTTP ${res.status}: ${txt}`);
        }
        const data: AccountSummary = await res.json();
        setSummary(data);
      } catch (err: any) {
        toast({
          title: "Account Error",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCustomer();
    fetchStatement();
  }, [customerId, toast]);

  // -----------------------------------------------------------------
  // Loading & Error States
  // -----------------------------------------------------------------
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-medium text-gray-600 animate-pulse">
          Loading your account...
        </div>
      </div>
    );
  }

  if (!customer || !summary) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-red-600">
          <AlertCircle className="inline-block w-6 h-6 mr-2" />
          Failed to load account information.
        </div>
      </div>
    );
  }

  const { account_info, transaction_summary, transactions } = summary;
  const { total_deposits, total_withdrawals, net_change } = transaction_summary;

  // -----------------------------------------------------------------
  // Render UI
  // -----------------------------------------------------------------
  return (
    <>
      {/* Hidden PDF Template */}
      <div className="hidden">
        <StatementPDF ref={printRef} data={summary} customer={customer} />
      </div>

      <div className="p-6 space-y-8 max-w-7xl mx-auto">
        {/* Header + Download Button */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center"
        >
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 to-black bg-clip-text text-transparent">
              My Account
            </h1>
            <p className="text-muted-foreground mt-1">
              Welcome back, {customer.first_name} {customer.last_name}
            </p>
          </div>
          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl shadow-lg hover:from-green-700 hover:to-green-800 transition-all font-medium"
          >
            <Download className="w-5 h-5" />
            Download PDF
          </button>
        </motion.div>

        {/* Profile Card */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center gap-3">
            <User className="h-6 w-6 text-blue-600" />
            <CardTitle>Customer Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-gray-500" />
              <span>{customer.phone_contact}</span>
            </div>
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-gray-500" />
              <span>NIN: {customer.NIN_number}</span>
            </div>
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-gray-500" />
              <span>{customer.branch_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-500" />
              <span>Gender: {customer.Gender === "M" ? "Male" : "Female"}</span>
            </div>
          </CardContent>
        </Card>

        {/* Account Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Account Number</CardTitle>
              <CreditCard className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{account_info.account_number}</div>
              <p className="text-xs text-muted-foreground">
                {account_info.account_type} • {account_info.account_status}
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Current Balance</CardTitle>
              <DollarSign className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                UGX {account_info.balance.toLocaleString()}
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Loan Outstanding</CardTitle>
              <FileText className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                UGX {account_info.loan_value_to_pay.toLocaleString()}
              </div>
              {account_info.loan_value_to_pay > 0 && (
                <p className="text-xs text-red-600 mt-1">
                  Total loan: UGX {account_info.loan_value.toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Transaction Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Deposits</CardTitle>
              <ArrowUpCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                UGX {total_deposits.toLocaleString()}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Withdrawals</CardTitle>
              <ArrowDownCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                UGX {total_withdrawals.toLocaleString()}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Net Change</CardTitle>
              <DollarSign className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${net_change >= 0 ? "text-green-600" : "text-red-600"}`}>
                {net_change >= 0 ? "+" : ""}UGX {Math.abs(net_change).toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Recent Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-center text-muted-foreground py-6">No transactions yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Date</th>
                      <th className="text-left py-2">Type</th>
                      <th className="text-right py-2">Amount</th>
                      <th className="text-center py-2">Entry</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.transaction_id} className="border-b">
                        <td className="py-2">
                          {format(new Date(tx.date_of_transaction), "dd MMM yyyy")}
                        </td>
                        <td className="py-2 capitalize">{tx.transaction_type}</td>
                        <td className="text-right py-2 font-medium">
                          UGX {tx.transaction_amount.toLocaleString()}
                        </td>
                        <td className="text-center py-2">
                          <span
                            className={`inline-block px-2 py-1 text-xs rounded-full ${
                              tx.entry_type === "Credit"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {tx.entry_type}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}