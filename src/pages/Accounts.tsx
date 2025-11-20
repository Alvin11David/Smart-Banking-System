"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Filter, MoreVertical, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/DataTable";
import { FormModal } from "@/components/FormModal";
import { AccountForm } from "@/components/forms/AccountForm";
import { AccountFilterModal } from "@/components/AccountFilterModal";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Account {
  account_number: string;
  customer_id: string;
  account_type: string;
  balance: number;
  loan_value: number;
  loan_value_to_pay: number;
  date_opened: string;
  status: string;
  teller_id?: string;
  branch_id?: string;
}

interface TellerInfo {
  employee_id: string;
  first_name: string;
  last_name: string;
  branch_name?: string;
}

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [filteredAccounts, setFilteredAccounts] = useState<Account[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [viewingAccount, setViewingAccount] = useState<Account | null>(null);
  const [filters, setFilters] = useState<{
    minBalance?: number;
    maxBalance?: number;
    status?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }>({ sortOrder: "asc" });
  const [tellerMap, setTellerMap] = useState<Map<string, TellerInfo>>(new Map());
  const { toast } = useToast();

  const API_BASE = "http://127.0.0.1:8000";

  // Fetch Accounts + Teller Info
  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const queryParams = new URLSearchParams();
        if (filters.minBalance !== undefined) queryParams.append("min_balance", filters.minBalance.toString());
        if (filters.maxBalance !== undefined) queryParams.append("max_balance", filters.maxBalance.toString());
        if (filters.status && filters.status !== "any") queryParams.append("status", filters.status);
        if (filters.sortBy) queryParams.append("sort_by", filters.sortBy);
        if (filters.sortOrder) queryParams.append("sort_order", filters.sortOrder);

        const response = await fetch(`${API_BASE}/api/get_accounts/?${queryParams.toString()}`, {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || "Failed to fetch accounts");
        }
        const data: Account[] = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid response");

        setAccounts(data);
        setFilteredAccounts(data);

        // Extract unique teller_ids
        const tellerIds = [...new Set(data.map(a => a.teller_id).filter(Boolean))];
        if (tellerIds.length > 0) {
          fetchTellerInfo(tellerIds);
        }
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to load accounts",
          variant: "destructive",
        });
      }
    };

    fetchAccounts();
  }, [toast, filters]);

  // Fetch Teller Names (bulk)
  const fetchTellerInfo = async (tellerIds: string[]) => {
    try {
      const res = await fetch(`${API_BASE}/api/get_teller_info/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: JSON.stringify({ teller_ids: tellerIds }),
      });
      if (!res.ok) throw new Error("Failed to fetch teller info");
      const data: { employee_id: string; first_name: string; last_name: string; branch_name?: string }[] = await res.json();

      const map = new Map<string, TellerInfo>();
      data.forEach(t => map.set(t.employee_id, t));
      setTellerMap(map);
    } catch (err) {
      console.warn("Teller info failed:", err);
    }
  };

  // Helpers
  const getTellerName = (tellerId?: string) => {
    if (!tellerId) return "—";
    const t = tellerMap.get(tellerId);
    return t ? `${t.first_name} ${t.last_name}` : "Loading...";
  };

  const getBranchName = (account: Account) => {
    if (account.branch_id && tellerMap.get(account.teller_id || "")) {
      return tellerMap.get(account.teller_id || "")?.branch_name || "—";
    }
    return "—";
  };

  // Calculate Statistics
  const calculateStats = (data: Account[]) => {
    const totalAccounts = data.length;
    const totalBalance = data.reduce((sum, a) => sum + a.balance, 0);
    const totalLoanValue = data.reduce((sum, a) => sum + a.loan_value, 0);
    const totalLoanToPay = data.reduce((sum, a) => sum + a.loan_value_to_pay, 0);
    const activeCount = data.filter(a => a.status === "active").length;
    const inactiveCount = data.filter(a => a.status === "inactive").length;
    const avgBalance = totalAccounts > 0 ? totalBalance / totalAccounts : 0;

    return {
      totalAccounts,
      totalBalance,
      totalLoanValue,
      totalLoanToPay,
      activeCount,
      inactiveCount,
      avgBalance,
    };
  };

  // CRUD Handlers
  const handleAdd = () => {
    setEditingAccount(null);
    setViewingAccount(null);
    setIsModalOpen(true);
  };

  const handleEdit = (account: Account) => {
    setEditingAccount(account);
    setViewingAccount(null);
    setIsModalOpen(true);
  };

  const handleView = (account: Account) => {
    setViewingAccount(account);
    setEditingAccount(null);
    setIsModalOpen(true);
  };

  const handleDelete = (account: Account) => {
    if (!confirm(`Delete account ${account.account_number}?`)) return;
    const id = account.account_number;
    setAccounts(prev => prev.filter(a => a.account_number !== id));
    setFilteredAccounts(prev => prev.filter(a => a.account_number !== id));
    toast({ title: "Deleted", description: `Account ${id} removed locally.` });
  };

  const handleShare = (account: Account) => {
    const teller = tellerMap.get(account.teller_id || "") || {};
    const shareText = `Account: ${account.account_number}
Customer: ${account.customer_id}
Type: ${account.account_type}
Balance: UGX ${account.balance.toLocaleString()}
Opened: ${account.date_opened}
Status: ${account.status}
Teller: ${getTellerName(account.teller_id)}
Branch: ${getBranchName(account)}`;
    navigator.clipboard.writeText(shareText);
    toast({ title: "Copied", description: "Account + Teller info copied." });
  };

  // PDF Functions
  const addHeaderAndFooter = (doc: jsPDF, title: string) => {
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(41, 128, 185);
      doc.text(title, doc.internal.pageSize.width / 2, 15, { align: "center" });

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 20, doc.internal.pageSize.height - 10, { align: "right" });
      doc.text(`Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 20, doc.internal.pageSize.height - 10);
    }
  };

  const generateSingleAccountPDF = (doc: jsPDF, account: Account) => {
    const teller = tellerMap.get(account.teller_id || "") || {};
    const stats = calculateStats([account]); // Stats for single account

    // Account Details Table
    autoTable(doc, {
      startY: 30,
      head: [["Field", "Details"]],
      body: [
        ["Account Number", account.account_number],
        ["Customer ID", account.customer_id],
        ["Account Type", account.account_type],
        ["Balance", `UGX ${account.balance.toLocaleString()}`],
        ["Loan Value", `UGX ${account.loan_value.toLocaleString()}`],
        ["Loan to Pay", `UGX ${account.loan_value_to_pay.toLocaleString()}`],
        ["Date Opened", account.date_opened],
        ["Status", account.status],
        ["Teller", getTellerName(account.teller_id)],
        ["Branch", getBranchName(account)],
      ],
      theme: "grid",
      styles: { fontSize: 11, cellPadding: 6 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { left: 20, right: 20 },
    });

    // Statistics Summary (for single account)
    const finalY = (doc as any).lastAutoTable.finalY + 20;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Account Summary Statistics", 20, finalY);

    autoTable(doc, {
      startY: finalY + 10,
      head: [["Metric", "Value"]],
      body: [
        ["Total Balance", `UGX ${stats.totalBalance.toLocaleString()}`],
        ["Loan Value", `UGX ${stats.totalLoanValue.toLocaleString()}`],
        ["Amount to Pay", `UGX ${stats.totalLoanToPay.toLocaleString()}`],
        ["Account Status", account.status.toUpperCase()],
      ],
      theme: "striped",
      styles: { fontSize: 10 },
      headStyles: { fillColor: [46, 204, 113] },
    });
  };

  const handlePrint = (account: Account) => {
    const doc = new jsPDF();
    generateSingleAccountPDF(doc, account);
    addHeaderAndFooter(doc, `Account Report: ${account.account_number}`);
    doc.autoPrint();
    doc.output("dataurlnewwindow");
    toast({ title: "Printing", description: "Account report with stats sent to printer." });
  };

  const handleDownload = (account: Account) => {
    const doc = new jsPDF();
    generateSingleAccountPDF(doc, account);
    addHeaderAndFooter(doc, `Account: ${account.account_number}`);
    doc.save(`account_${account.account_number}_report.pdf`);
    toast({ title: "Downloaded", description: `PDF with statistics saved.` });
  };

  const handleDownloadAll = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    autoTable(doc, {
      startY: 25,
      head: [["Account", "Customer", "Type", "Balance", "Loan", "To Pay", "Opened", "Status", "Teller", "Branch"]],
      body: filteredAccounts.map(a => [
        a.account_number,
        a.customer_id,
        a.account_type,
        `UGX ${a.balance.toLocaleString()}`,
        `UGX ${a.loan_value.toLocaleString()}`,
        `UGX ${a.loan_value_to_pay.toLocaleString()}`,
        a.date_opened,
        a.status,
        getTellerName(a.teller_id),
        getBranchName(a),
      ]),
      theme: "striped",
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255 },
      margin: { left: 10, right: 10 },
    });
    addHeaderAndFooter(doc, "All Accounts Report");
    doc.save("all_accounts_with_tellers.pdf");
    toast({ title: "Downloaded", description: "Full report with Teller & Branch." });
  };

  // Table Columns
  const columns = [
    { key: "account_number", label: "Account Number" },
    { key: "customer_id", label: "Customer ID" },
    { key: "account_type", label: "Type" },
    {
      key: "balance",
      label: "Balance",
      render: (a: Account) => `UGX ${a.balance.toLocaleString()}`,
    },
    {
      key: "teller",
      label: "Teller",
      render: (a: Account) => <span className="font-medium">{getTellerName(a.teller_id)}</span>,
    },
    {
      key: "branch",
      label: "Branch",
      render: (a: Account) => <span className="text-muted-foreground">{getBranchName(a)}</span>,
    },
    { key: "date_opened", label: "Opened" },
    { key: "status", label: "Status" },
    {
      key: "actions",
      label: "Actions",
      render: (account: Account) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleView(account)}>View</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(account)}>Edit</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDelete(account)}>Delete</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare(account)}>Share</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePrint(account)}>Print</DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownload(account)}>Download PDF</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  // Form Submit
  const handleSubmit = async (data: Account) => {
    try {
      if (editingAccount) {
        const updated = { ...editingAccount, ...data };
        setAccounts(prev => prev.map(a => a.account_number === editingAccount.account_number ? updated : a));
        setFilteredAccounts(prev => prev.map(a => a.account_number === editingAccount.account_number ? updated : a));
        toast({ title: "Updated", description: "Account updated locally." });
      } else {
        const payload = {
          customer_id: data.customer_id,
          account_type: data.account_type,
          balance: data.balance,
          loan_value: data.loan_value,
          loan_value_to_pay: data.loan_value_to_pay,
          date_opened: data.date_opened,
          status: data.status,
          teller_id: data.teller_id,
          branch_id: data.branch_id,
        };

        const response = await fetch(`${API_BASE}/api/add_account/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || "Failed to add account");
        }

        const result = await response.json();
        const newAccount: Account = {
          account_number: result.account_number,
          ...data,
        };

        setAccounts(prev => [...prev, newAccount]);
        setFilteredAccounts(prev => [...prev, newAccount]);
        toast({ title: "Added", description: "New account created." });
      }

      setIsModalOpen(false);
      setEditingAccount(null);
      setViewingAccount(null);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleFilterSubmit = (newFilters: any) => {
    setFilters(newFilters);
  };

  // Render
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"
          >
            Accounts Management
          </motion.h1>
          <p className="text-muted-foreground">View accounts with Teller & Branch details</p>
        </div>
        <div className="flex gap-4">
          <Button onClick={() => setIsFilterModalOpen(true)} className="gap-2">
            <Filter className="h-4 w-4" /> Filter
          </Button>
          <Button onClick={handleAdd} className="gap-2 bg-gradient-to-r from-primary to-primary-glow">
            <Plus className="h-4 w-4" /> Add Account
          </Button>
          <Button onClick={handleDownloadAll} variant="outline" className="gap-2 border-primary text-primary hover:bg-primary/10">
            <Download className="h-4 w-4" /> Download All Report
          </Button>
        </div>
      </div>

      <DataTable
        data={filteredAccounts}
        columns={columns}
        searchPlaceholder="Search accounts..."
      />

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={viewingAccount ? "View Account" : editingAccount ? "Edit Account" : "Create Account"}
      >
        <AccountForm
          initialData={editingAccount || viewingAccount}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
          isViewOnly={!!viewingAccount}
        />
      </FormModal>

      <AccountFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onSubmit={handleFilterSubmit}
        initialFilters={filters}
      />
    </div>
  );
}