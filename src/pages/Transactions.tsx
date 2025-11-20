import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Filter, MoreVertical, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/DataTable";
import { FormModal } from "@/components/FormModal";
import { TransactionForm, TransactionFormData } from "@/components/forms/TransactionForm";
import { TransactionFilterModal } from "@/components/TransactionFilterModal";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Transaction {
  transaction_id: string;
  account_number: string;
  type: string;
  amount: number;
  date_of_transaction: string;
  time_of_transaction: string;
}

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<{
    minAmount?: number;
    maxAmount?: number;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }>({ sortOrder: "asc" });
  const { toast } = useToast();

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const queryParams = new URLSearchParams();
        if (filters.minAmount !== undefined) queryParams.append("min_amount", filters.minAmount.toString());
        if (filters.maxAmount !== undefined) queryParams.append("max_amount", filters.maxAmount.toString());
        if (filters.type && filters.type !== "any") queryParams.append("type", filters.type);
        if (filters.sortBy) queryParams.append("sort_by", filters.sortBy);
        if (filters.sortOrder) queryParams.append("sort_order", filters.sortOrder);

        const response = await fetch(`http://127.0.0.1:8000/api/get_transactions/?${queryParams.toString()}`, {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to fetch transactions');
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("Invalid response: Expected an array of transactions");
        }
        setTransactions(data);
        setFilteredTransactions(data);
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to load transactions",
          variant: "destructive",
        });
      }
    };
    fetchTransactions();
  }, [toast, filters]);

  const handleAdd = () => {
    setViewingTransaction(null);
    setIsModalOpen(true);
  };

  const handleView = (transaction: Transaction) => {
    setViewingTransaction(transaction);
    setIsModalOpen(true);
  };

  // DELETE: Frontend-only
  const handleDelete = (transaction: Transaction) => {
    if (!confirm(`Delete transaction ${transaction.transaction_id}?`)) return;
    const id = transaction.transaction_id;
    setTransactions(prev => prev.filter(t => t.transaction_id !== id));
    setFilteredTransactions(prev => prev.filter(t => t.transaction_id !== id));
    toast({
      title: "Deleted",
      description: `Transaction ${id} removed locally.`,
    });
  };

  const handleShare = (transaction: Transaction) => {
    const shareText = `Transaction Details:\nTransaction ID: ${transaction.transaction_id}\nAccount Number: ${transaction.account_number}\nType: ${transaction.type}\nAmount: UGX ${transaction.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\nDate: ${transaction.date_of_transaction}\nTime: ${transaction.time_of_transaction}`;
    navigator.clipboard.writeText(shareText);
    toast({ title: "Copied", description: "Transaction details copied to clipboard." });
  };

  const addHeaderAndFooter = (doc: jsPDF, title: string) => {
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(41, 128, 185);
      doc.text(title, doc.internal.pageSize.width / 2, 15, { align: 'center' });
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 20, doc.internal.pageSize.height - 10, { align: 'right' });
      doc.text(`Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 20, doc.internal.pageSize.height - 10);
    }
  };

  const generateSingleTransactionPDF = (doc: jsPDF, transaction: Transaction) => {
    autoTable(doc, {
      startY: 25,
      head: [['Field', `Details for Transaction ${transaction.transaction_id}`]],
      body: [
        ['Transaction ID', transaction.transaction_id],
        ['Account Number', transaction.account_number],
        ['Type', transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)],
        ['Amount', `UGX ${transaction.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
        ['Date', transaction.date_of_transaction],
        ['Time', transaction.time_of_transaction],
      ],
      theme: 'grid',
      styles: { 
        fontSize: 11, 
        cellPadding: 6, 
        font: 'helvetica',
        lineColor: [200, 200, 200],
        lineWidth: 0.2
      },
      headStyles: { 
        fillColor: [41, 128, 185], 
        textColor: 255, 
        fontStyle: 'bold',
        fontSize: 12,
        halign: 'center'
      },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { left: 20, right: 20 },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          doc.setTextColor(0);
          doc.setFont('helvetica', 'normal');
        }
      },
      didDrawPage: (data) => {
        const finalY = (data.table?.finalY || 0) + 10;
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Details for Transaction ${transaction.transaction_id}`, doc.internal.pageSize.width / 2, finalY, { align: 'center' });
      }
    });
  };

  const handlePrint = (transaction: Transaction) => {
    try {
      const doc = new jsPDF();
      generateSingleTransactionPDF(doc, transaction);
      addHeaderAndFooter(doc, `Transaction Details: ${transaction.transaction_id}`);
      doc.autoPrint({ variant: 'non-conform' });
      doc.output('dataurlnewwindow');
      toast({ title: "Printing", description: "Transaction details sent to printer." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to print transaction details.", variant: "destructive" });
    }
  };

  const handleDownload = (transaction: Transaction) => {
    try {
      const doc = new jsPDF();
      generateSingleTransactionPDF(doc, transaction);
      addHeaderAndFooter(doc, `Transaction Details: ${transaction.transaction_id}`);
      doc.save(`transaction_${transaction.transaction_id}.pdf`);
      toast({ title: "Download Started", description: `PDF for transaction ${transaction.transaction_id} downloaded.` });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download transaction PDF.", variant: "destructive" });
    }
  };

  const handleDownloadAll = () => {
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      autoTable(doc, {
        startY: 25,
        head: [['Transaction ID', 'Account Number', 'Type', 'Amount', 'Date', 'Time']],
        body: filteredTransactions.map(t => [
          t.transaction_id,
          t.account_number,
          t.type.charAt(0).toUpperCase() + t.type.slice(1),
          `UGX ${t.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          t.date_of_transaction,
          t.time_of_transaction
        ]),
        theme: 'striped',
        styles: { 
          fontSize: 10, 
          cellPadding: 5, 
          font: 'helvetica',
          lineColor: [200, 200, 200],
          lineWidth: 0.2
        },
        headStyles: { 
          fillColor: [41, 128, 185], 
          textColor: 255, 
          fontStyle: 'bold',
          fontSize: 11,
          halign: 'center'
        },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { left: 10, right: 10 },
        tableWidth: 'auto',
        didDrawPage: (data) => {
          const finalY = (data.table?.finalY || 0) + 10;
          doc.setFontSize(10);
          doc.setTextColor(100);
          doc.text('List of All Transactions', doc.internal.pageSize.width / 2, finalY, { align: 'center' });
        }
      });
      addHeaderAndFooter(doc, 'All Transactions Report');
      doc.save('all_transactions.pdf');
      toast({ title: "Download Started", description: "PDF with all transactions downloaded." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download all transactions PDF.", variant: "destructive" });
    }
  };

  const columns = [
    { key: "transaction_id", label: "Transaction ID" },
    { key: "account_number", label: "Account Number" },
    {
      key: "type",
      label: "Type",
      render: (item: Transaction) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            item.type === "deposit"
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
          }`}
        >
          {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
        </span>
      ),
    },
    {
      key: "amount",
      label: "Amount",
      render: (item: Transaction) => `UGX ${item.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    },
    { key: "date_of_transaction", label: "Date" },
    { key: "time_of_transaction", label: "Time" },
    {
      key: "actions",
      label: "Actions",
      render: (transaction: Transaction) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleView(transaction)}>
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDelete(transaction)}>
              Delete
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare(transaction)}>
              Share
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePrint(transaction)}>
              Print
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownload(transaction)}>
              Download PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const handleSubmit = async (data: TransactionFormData) => {
    try {
      const payload = {
        account_number: data.account_number,
        type: data.type,
        amount: Number(data.amount),
      };

      const response = await fetch("http://127.0.0.1:8000/api/make_transaction/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to process transaction');
      }

      const result = await response.json();
      const newTransaction = {
        transaction_id: result.transaction_id,
        account_number: data.account_number,
        type: data.type,
        amount: Number(data.amount),
        date_of_transaction: result.date_of_transaction || new Date().toISOString().split('T')[0],
        time_of_transaction: result.time_of_transaction || new Date().toTimeString().split(' ')[0],
      } as Transaction;

      setTransactions(prev => [...prev, newTransaction]);
      setFilteredTransactions(prev => [...prev, newTransaction]);
      toast({
        title: "Transaction Completed",
        description: `${data.type} of UGX ${data.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} processed successfully.`,
      });
      setIsModalOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  const handleFilterSubmit = (newFilters: {
    minAmount?: number;
    maxAmount?: number;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => {
    setFilters(newFilters);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent"
          >
            Transactions Management
          </motion.h1>
          <p className="text-muted-foreground">Track all financial transactions</p>
        </div>
        <div className="flex gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              onClick={() => setIsFilterModalOpen(true)}
              className="gap-2 bg-gradient-to-r from-primary to-accent"
            >
              <Filter className="h-4 w-4" />
              Filter Transactions
            </Button>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button onClick={handleAdd} className="gap-2 bg-gradient-to-r from-primary to-primary-glow">
              <Plus className="h-4 w-4" />
              Make Transaction
            </Button>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button onClick={handleDownloadAll} className="gap-2 bg-gradient-to-r from-primary to-accent">
              <Download className="h-4 w-4" />
              Download All PDF
            </Button>
          </motion.div>
        </div>
      </div>

      <DataTable
        data={filteredTransactions}
        columns={columns}
        searchPlaceholder="Search transactions..."
      />

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={viewingTransaction ? "View Transaction" : "Make Transaction"}
      >
        <TransactionForm
          initialData={viewingTransaction}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
          isViewOnly={!!viewingTransaction}
        />
      </FormModal>

      <TransactionFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onSubmit={handleFilterSubmit}
        initialFilters={filters}
      />
    </div>
  );
}