"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowDown,
  ArrowUp,
  Filter,
  Search,
  Download,
  Calendar,
  Clock,
  DollarSign,
  User,
  CreditCard,
  AlertCircle,
} from "lucide-react";

// FIXED: Proper imports for jsPDF + autoTable
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Transaction {
  transaction_id: string;
  account_number: string;
  type: string;
  amount: number;
  date_of_transaction: string;
  time_of_transaction: string;
}

interface User {
  customer_id: string;
  first_name: string;
  last_name: string;
  account_number?: string;
  role: string;
}

export default function CustomerTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<{
    minAmount?: number;
    maxAmount?: number;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }>({ sortOrder: "desc" });

  const [user, setUser] = useState<User | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { toast } = useToast();

  // READ LOGGED-IN USER
  useEffect(() => {
    const storedUser = localStorage.getItem("bankUser");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.role === "customer" && parsed.customer_id) {
          setUser(parsed);
          setCustomerId(parsed.customer_id);
        } else {
          toast({
            title: "Access Denied",
            description: "Only customers can view this page.",
            variant: "destructive",
          });
        }
      } catch (err) {
        toast({
          title: "Error",
          description: "Invalid user data. Please sign in again.",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Not Signed In",
        description: "Please sign in to view your transactions.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  }, [toast]);

  // FETCH TRANSACTIONS
  useEffect(() => {
    if (!customerId) {
      setTransactions([]);
      setFilteredTransactions([]);
      return;
    }

    const fetchTransactions = async () => {
      setIsLoading(true);
      try {
        const queryParams = new URLSearchParams();
        queryParams.append("customer_id", customerId);

        if (filters.minAmount !== undefined && filters.minAmount > 0)
          queryParams.append("min_amount", filters.minAmount.toString());
        if (filters.maxAmount !== undefined && filters.maxAmount > 0)
          queryParams.append("max_amount", filters.maxAmount.toString());
        if (filters.type && filters.type !== "any")
          queryParams.append("type", filters.type);
        if (filters.sortBy)
          queryParams.append("sort_by", filters.sortBy);
        if (filters.sortOrder)
          queryParams.append("sort_order", filters.sortOrder);

        const response = await fetch(
          `http://127.0.0.1:8000/api/get_transactions/?${queryParams.toString()}`,
          {
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || "Failed to load transactions");
        }

        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid data format");

        setTransactions(data);
        setFilteredTransactions(data);

        toast({
          title: "Loaded",
          description: `${data.length} transaction${data.length !== 1 ? "s" : ""} loaded`,
        });
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchTransactions();
  }, [customerId, filters, toast]);

  // SEARCH FILTER
  useEffect(() => {
    if (!searchTerm) {
      setFilteredTransactions(transactions);
      return;
    }

    const filtered = transactions.filter((t) =>
      t.transaction_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.account_number.includes(searchTerm)
    );
    setFilteredTransactions(filtered);
  }, [searchTerm, transactions]);

  const handleViewDetails = (txn: Transaction) => {
    setViewingTransaction(txn);
    setIsModalOpen(true);
  };

  // FIXED: WORKING PDF DOWNLOAD
  const downloadPDF = () => {
    const doc = new jsPDF();

    // Title
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("Bank Transaction Statement", 14, 20);

    // Customer Info
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Customer: ${user?.first_name} ${user?.last_name}`, 14, 32);
    doc.text(`Customer ID: ${user?.customer_id}`, 14, 40);
    doc.text(`Account: ${user?.account_number || "N/A"}`, 14, 48);
    doc.text(`Generated: ${format(new Date(), "dd MMMM yyyy, HH:mm")}`, 14, 56);

    // Table Data
    const tableData = filteredTransactions.map((t) => [
      t.transaction_id,
      t.account_number,
      t.type.charAt(0).toUpperCase() + t.type.slice(1),
      `UGX ${t.amount.toLocaleString()}`,
      format(new Date(t.date_of_transaction), "dd MMM yyyy"),
      t.time_of_transaction.substring(0, 5), // HH:MM only
    ]);

    // AutoTable with proper typing
    autoTable(doc, {
      head: [["TXN ID", "Account", "Type", "Amount", "Date", "Time"]],
      body: tableData,
      startY: 70,
      theme: "grid",
      styles: { fontSize: 10, cellPadding: 4 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.text(`Page ${i} of ${pageCount}`, 180, 290);
    }

    // Save
    const fileName = `Statement_${user?.customer_id}_${format(new Date(), "yyyyMMdd_HHmm")}.pdf`;
    doc.save(fileName);

    toast({
      title: "Downloaded",
      description: `Saved as ${fileName}`,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user || user.role !== "customer") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <AlertCircle className="w-8 h-8 text-red-500" />
              Access Restricted
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              This page is only available to signed-in customers.
            </p>
            <Button className="mt-4" onClick={() => window.location.href = "/signin"}>
              Go to Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto"
        >
          {/* Header */}
          <div className="mb-8">
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl font-bold mb-2 bg-gradient-to-r from-black to-yellow-600 bg-clip-text text-transparent"
            >
              {user.first_name} {user.last_name}'s Transactions
            </motion.h1>
            <p className="text-gray-600 flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Account: <strong>{user.account_number || "N/A"}</strong> • ID: <strong>{user.customer_id}</strong>
            </p>
          </div>

          {/* Controls */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-64">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      placeholder="Search by transaction ID or account..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Button variant="outline" onClick={() => setIsFilterModalOpen(true)}>
                  <Filter className="w-4 h-4 mr-2" />
                  Filters
                </Button>
                <Button onClick={downloadPDF} className="bg-green-600 hover:bg-green-700">
                  <Download className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Transactions</p>
                    <p className="text-2xl font-bold">{filteredTransactions.length}</p>
                  </div>
                  <DollarSign className="w-10 h-10 text-yellow-600 opacity-20" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Deposits</p>
                    <p className="text-2xl font-bold text-green-600">
                      UGX {filteredTransactions
                        .filter(t => t.type === "deposit")
                        .reduce((sum, t) => sum + t.amount, 0)
                        .toLocaleString()}
                    </p>
                  </div>
                  <ArrowUp className="w-10 h-10 text-green-600 opacity-20" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Withdrawals</p>
                    <p className="text-2xl font-bold text-red-600">
                      UGX {filteredTransactions
                        .filter(t => t.type === "withdraw")
                        .reduce((sum, t) => sum + t.amount, 0)
                        .toLocaleString()}
                    </p>
                  </div>
                  <ArrowDown className="w-10 h-10 text-red-600 opacity-20" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Net Change</p>
                    <p className="text-2xl font-bold">
                      UGX {(filteredTransactions
                        .filter(t => t.type === "deposit")
                        .reduce((sum, t) => sum + t.amount, 0) -
                        filteredTransactions
                          .filter(t => t.type === "withdraw")
                          .reduce((sum, t) => sum + t.amount, 0)
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Transactions List */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>
                {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? "s" : ""} found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredTransactions.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <CreditCard className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p>No transactions found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredTransactions.map((txn) => (
                    <motion.div
                      key={txn.transaction_id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleViewDetails(txn)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-full ${txn.type === "deposit" ? "bg-green-100" : "bg-red-100"}`}>
                            {txn.type === "deposit" ? (
                              <ArrowUp className="w-6 h-6 text-green-600" />
                            ) : (
                              <ArrowDown className="w-6 h-6 text-red-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold">TXN {txn.transaction_id}</p>
                            <p className="text-sm text-gray-600">
                              {format(new Date(txn.date_of_transaction), "dd MMM yyyy")} at {txn.time_of_transaction.substring(0, 5)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-2xl font-bold ${txn.type === "deposit" ? "text-green-600" : "text-red-600"}`}>
                            {txn.type === "deposit" ? "+" : "-"}UGX {txn.amount.toLocaleString()}
                          </p>
                          <Badge variant={txn.type === "deposit" ? "default" : "destructive"}>
                            {txn.type.toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Modals remain the same */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Transaction Details</DialogTitle>
              <DialogDescription>Complete transaction information</DialogDescription>
            </DialogHeader>
            {viewingTransaction && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Transaction ID</Label>
                    <p className="font-mono font-bold">{viewingTransaction.transaction_id}</p>
                  </div>
                  <div>
                    <Label>Account Number</Label>
                    <p className="font-mono">{viewingTransaction.account_number}</p>
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Badge variant={viewingTransaction.type === "deposit" ? "default" : "destructive"} className="text-lg">
                      {viewingTransaction.type.toUpperCase()}
                    </Badge>
                  </div>
                  <div>
                    <Label>Amount</Label>
                    <p className={`text-3xl font-bold ${viewingTransaction.type === "deposit" ? "text-green-600" : "text-red-600"}`}>
                      {viewingTransaction.type === "deposit" ? "+" : "-"}UGX {viewingTransaction.amount.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <Label>Date</Label>
                    <p className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(viewingTransaction.date_of_transaction), "EEEE, dd MMMM yyyy")}
                    </p>
                  </div>
                  <div>
                    <Label>Time</Label>
                    <p className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      {viewingTransaction.time_of_transaction}
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600">This transaction was processed successfully.</p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={isFilterModalOpen} onOpenChange={setIsFilterModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Filter Transactions</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Amount Range</Label>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    type="number"
                    placeholder="Min amount"
                    value={filters.minAmount || ""}
                    onChange={(e) => setFilters({ ...filters, minAmount: Number(e.target.value) || undefined })}
                  />
                  <Input
                    type="number"
                    placeholder="Max amount"
                    value={filters.maxAmount || ""}
                    onChange={(e) => setFilters({ ...filters, maxAmount: Number(e.target.value) || undefined })}
                  />
                </div>
              </div>
              <div>
                <Label>Transaction Type</Label>
                <Select
                  value={filters.type || "any"}
                  onValueChange={(v) => setFilters({ ...filters, type: v === "any" ? undefined : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">All Types</SelectItem>
                    <SelectItem value="deposit">Deposit Only</SelectItem>
                    <SelectItem value="withdraw">Withdraw Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  setIsFilterModalOpen(false);
                  toast({ title: "Filters Applied", description: "List updated" });
                }}
              >
                Apply Filters
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}