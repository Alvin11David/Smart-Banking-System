import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, DollarSign, Download, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/DataTable";
import { FormModal } from "@/components/FormModal";
import { LoanForm } from "@/components/forms/LoanForm";
import { LoanPaymentForm } from "@/components/forms/LoanPaymentForm";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface Loan {
  loan_id: string;
  account_number: string;
  amount: number;
  interest: number;
  term: number;
  start_date: string;
  end_date: string;
  branch_id: string;
  status: string;
}

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export default function Loans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [viewingLoan, setViewingLoan] = useState<Loan | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/get_loans/", {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to fetch loans');
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("Invalid response: Expected an array of loans");
        }
        setLoans(data);
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to load loans",
          variant: "destructive",
        });
      }
    };
    fetchLoans();
  }, [toast]);

  const handleCreate = () => {
    setIsCreateModalOpen(true);
  };

  const handlePay = () => {
    setIsPayModalOpen(true);
  };

  const handleView = (loan: Loan) => {
    setViewingLoan(loan);
    setIsViewModalOpen(true);
  };

  // EDIT: Frontend-only
  const handleEdit = (loan: Loan) => {
    setEditingLoan(loan);
    setIsEditModalOpen(true);
  };

  // DELETE: Frontend-only
  const handleDelete = (loan: Loan) => {
    if (!confirm(`Delete loan ${loan.loan_id}?`)) return;
    const id = loan.loan_id;
    setLoans(prev => prev.filter(l => l.loan_id !== id));
    toast({
      title: "Deleted",
      description: `Loan ${id} removed locally.`,
    });
  };

  const handleShare = (loan: Loan) => {
    const shareText = `Loan Details:\nLoan ID: ${loan.loan_id}\nAccount Number: ${loan.account_number}\nAmount: UGX ${loan.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\nInterest: ${loan.interest}%\nTerm: ${loan.term} months\nStart Date: ${loan.start_date}\nEnd Date: ${loan.end_date}\nBranch ID: ${loan.branch_id}\nStatus: ${loan.status}`;
    navigator.clipboard.writeText(shareText);
    toast({ title: "Copied", description: "Loan details copied to clipboard." });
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

  const generateSingleLoanPDF = (doc: jsPDF, loan: Loan) => {
    autoTable(doc, {
      startY: 25,
      head: [['Field', `Details for Loan ${loan.loan_id}`]],
      body: [
        ['Loan ID', loan.loan_id],
        ['Account Number', loan.account_number],
        ['Amount', `UGX ${loan.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
        ['Interest', `${loan.interest}%`],
        ['Term', `${loan.term} months`],
        ['Start Date', loan.start_date],
        ['End Date', loan.end_date],
        ['Branch ID', loan.branch_id],
        ['Status', loan.status.charAt(0).toUpperCase() + loan.status.slice(1)],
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
        doc.text(`Details for Loan ${loan.loan_id}`, doc.internal.pageSize.width / 2, finalY, { align: 'center' });
      }
    });
  };

  const handlePrint = (loan: Loan) => {
    try {
      const doc = new jsPDF();
      generateSingleLoanPDF(doc, loan);
      addHeaderAndFooter(doc, `Loan Details: ${loan.loan_id}`);
      doc.autoPrint({ variant: 'non-conform' });
      doc.output('dataurlnewwindow');
      toast({ title: "Printing", description: "Loan details sent to printer." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to print loan details.", variant: "destructive" });
    }
  };

  const handleDownload = (loan: Loan) => {
    try {
      const doc = new jsPDF();
      generateSingleLoanPDF(doc, loan);
      addHeaderAndFooter(doc, `Loan Details: ${loan.loan_id}`);
      doc.save(`loan_${loan.loan_id}.pdf`);
      toast({ title: "Download Started", description: `PDF for loan ${loan.loan_id} downloaded.` });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download loan PDF.", variant: "destructive" });
    }
  };

  const handleDownloadAll = () => {
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      autoTable(doc, {
        startY: 25,
        head: [['Loan ID', 'Account Number', 'Amount', 'Interest', 'Term', 'Start Date', 'End Date', 'Branch ID', 'Status']],
        body: loans.map(l => [
          l.loan_id,
          l.account_number,
          `UGX ${l.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          `${l.interest}%`,
          `${l.term} months`,
          l.start_date,
          l.end_date,
          l.branch_id,
          l.status.charAt(0).toUpperCase() + l.status.slice(1)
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
          doc.text('List of All Loans', doc.internal.pageSize.width / 2, finalY, { align: 'center' });
        }
      });
      addHeaderAndFooter(doc, 'All Loans Report');
      doc.save('all_loans.pdf');
      toast({ title: "Download Started", description: "PDF with all loans downloaded." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download all loans PDF.", variant: "destructive" });
    }
  };

  const columns = [
    { key: "loan_id", label: "Loan ID" },
    { key: "account_number", label: "Account Number" },
    {
      key: "amount",
      label: "Amount",
      render: (item: Loan) => `UGX ${item.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    },
    {
      key: "interest",
      label: "Interest",
      render: (item: Loan) => `${item.interest}%`,
    },
    {
      key: "term",
      label: "Term",
      render: (item: Loan) => `${item.term} months`,
    },
    { key: "start_date", label: "Start Date" },
    { key: "end_date", label: "End Date" },
    { key: "branch_id", label: "Branch" },
    {
      key: "status",
      label: "Status",
      render: (item: Loan) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            item.status === "active"
              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
              : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
          }`}
        >
          {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (loan: Loan) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleView(loan)}>
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(loan)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDelete(loan)}>
              Delete
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare(loan)}>
              Share
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePrint(loan)}>
              Print
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownload(loan)}>
              Download PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const handleCreateSubmit = async (data: Loan) => {
    try {
      const payload = {
        account_number: data.account_number,
        amount: Number(data.amount),
        interest: Number(data.interest),
        term: Number(data.term),
        start_date: data.start_date,
        branch_id: Number(data.branch_id),
      };
      const response = await fetch("http://127.0.0.1:8000/api/create_loan/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to create loan');
      }

      const result = await response.json();
      const newLoan = {
        ...result,
        loan_id: String(result.loan_id),
        amount: Number(result.amount),
        interest: Number(result.interest),
        term: Number(result.term),
        branch_id: String(result.branch_id),
      } as Loan;
      setLoans(prev => [...prev, newLoan]);
      toast({
        title: "Loan Created",
        description: `Loan of UGX ${data.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })} created successfully.`,
      });
      setIsCreateModalOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  // EDIT: Frontend-only
  const handleEditSubmit = (data: Loan) => {
    const updated = { ...data };
    setLoans(prev => prev.map(l => l.loan_id === editingLoan?.loan_id ? updated : l));
    toast({
      title: "Updated",
      description: `Loan ${data.loan_id} updated locally.`,
    });
    setIsEditModalOpen(false);
    setEditingLoan(null);
  };

  const handlePaySubmit = async (data: any) => {
    try {
      const payload = {
        loan_id: Number(data.loan_id),
        amount_paid: Number(data.amount_paid),
      };
      const response = await fetch("http://127.0.0.1:8000/api/pay_loan/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to process payment');
      }

      const refreshResponse = await fetch("http://127.0.0.1:8000/api/get_loans/", {
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken") || "",
        },
      });
      if (refreshResponse.ok) {
        const refreshedData = await refreshResponse.json();
        setLoans(refreshedData);
      }
      toast({
        title: "Payment Processed",
        description: `Payment of UGX ${data.amount_paid.toLocaleString("en-US", { minimumFractionDigits: 2 })} processed successfully.`,
      });
      setIsPayModalOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    }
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
            Loans Management
          </motion.h1>
          <p className="text-muted-foreground">Manage loans and payments</p>
        </div>
        <div className="flex gap-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button onClick={handlePay} variant="outline" className="gap-2 glass">
              <DollarSign className="h-4 w-4" />
              Pay Loan
            </Button>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button onClick={handleCreate} className="gap-2 bg-gradient-to-r from-primary to-primary-glow">
              <Plus className="h-4 w-4" />
              Create Loan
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
        data={loans}
        columns={columns}
        searchPlaceholder="Search loans..."
      />

      <FormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Loan"
      >
        <LoanForm
          onSubmit={handleCreateSubmit}
          onCancel={() => setIsCreateModalOpen(false)}
        />
      </FormModal>

      <FormModal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        title="Pay Loan"
      >
        <LoanPaymentForm
          onSubmit={handlePaySubmit}
          onCancel={() => setIsPayModalOpen(false)}
        />
      </FormModal>

      <FormModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="View Loan"
      >
        <LoanForm
          initialData={viewingLoan}
          onSubmit={() => {}}
          onCancel={() => setIsViewModalOpen(false)}
          isViewOnly={true}
        />
      </FormModal>

      <FormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Loan"
      >
        <LoanForm
          initialData={editingLoan}
          onSubmit={handleEditSubmit}
          onCancel={() => setIsEditModalOpen(false)}
        />
      </FormModal>
    </div>
  );
}