import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Filter, MoreVertical, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/DataTable";
import { FormModal } from "@/components/FormModal";
import { CollateralForm } from "@/components/forms/CollateralForm";
import { CollateralFilterModal } from "@/components/CollateralFilterModal";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Collateral {
  collateral_id: string;
  loan_id: string;
  type: string;
  description: string;
  value: number;
  ownership_details: string;
  status: string;
  loan_status: string;
}

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export default function Collaterals() {
  const [collaterals, setCollaterals] = useState<Collateral[]>([]);
  const [filteredCollaterals, setFilteredCollaterals] = useState<Collateral[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [editingCollateral, setEditingCollateral] = useState<Collateral | null>(null);
  const [viewingCollateral, setViewingCollateral] = useState<Collateral | null>(null);
  const [filters, setFilters] = useState<{
    minValue?: number;
    maxValue?: number;
    status?: string;
    loanStatus?: string;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }>({ sortOrder: "asc" });
  const { toast } = useToast();

  useEffect(() => {
    const fetchCollaterals = async () => {
      try {
        const queryParams = new URLSearchParams();
        if (filters.minValue !== undefined) queryParams.append("min_value", filters.minValue.toString());
        if (filters.maxValue !== undefined) queryParams.append("max_value", filters.maxValue.toString());
        if (filters.status && filters.status !== "any") queryParams.append("status", filters.status);
        if (filters.loanStatus && filters.loanStatus !== "any") queryParams.append("loan_status", filters.loanStatus);
        if (filters.type && filters.type !== "any") queryParams.append("type", filters.type);
        if (filters.sortBy) queryParams.append("sort_by", filters.sortBy);
        if (filters.sortOrder) queryParams.append("sort_order", filters.sortOrder);

        const response = await fetch(`http://127.0.0.1:8000/api/get_collaterals/?${queryParams.toString()}`, {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to fetch collaterals');
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("Invalid response: Expected an array of collaterals");
        }
        setCollaterals(data);
        setFilteredCollaterals(data);
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to load collaterals",
          variant: "destructive",
        });
      }
    };
    fetchCollaterals();
  }, [toast, filters]);

  const handleAdd = () => {
    setEditingCollateral(null);
    setViewingCollateral(null);
    setIsModalOpen(true);
  };

  const handleEdit = (collateral: Collateral) => {
    setEditingCollateral(collateral);
    setViewingCollateral(null);
    setIsModalOpen(true);
  };

  const handleView = (collateral: Collateral) => {
    setViewingCollateral(collateral);
    setEditingCollateral(null);
    setIsModalOpen(true);
  };

  // DELETE: Frontend-only
  const handleDelete = (collateral: Collateral) => {
    if (!confirm(`Delete collateral ${collateral.collateral_id}?`)) return;
    const id = collateral.collateral_id;
    setCollaterals(prev => prev.filter(c => c.collateral_id !== id));
    setFilteredCollaterals(prev => prev.filter(c => c.collateral_id !== id));
    toast({
      title: "Deleted",
      description: `Collateral ${id} removed locally.`,
    });
  };

  const handleShare = (collateral: Collateral) => {
    const shareText = `Collateral Details:\nCollateral ID: ${collateral.collateral_id}\nLoan ID: ${collateral.loan_id}\nType: ${collateral.type}\nDescription: ${collateral.description}\nValue: UGX ${collateral.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\nOwnership Details: ${collateral.ownership_details}\nStatus: ${collateral.status}\nLoan Status: ${collateral.loan_status}`;
    navigator.clipboard.writeText(shareText);
    toast({ title: "Copied", description: "Collateral details copied to clipboard." });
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

  const generateSingleCollateralPDF = (doc: jsPDF, collateral: Collateral) => {
    autoTable(doc, {
      startY: 25,
      head: [['Field', `Details for Collateral ${collateral.collateral_id}`]],
      body: [
        ['Collateral ID', collateral.collateral_id],
        ['Loan ID', collateral.loan_id],
        ['Type', collateral.type],
        ['Description', collateral.description],
        ['Value', `UGX ${collateral.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
        ['Ownership Details', collateral.ownership_details],
        ['Status', collateral.status],
        ['Loan Status', collateral.loan_status.charAt(0).toUpperCase() + collateral.loan_status.slice(1)],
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
        doc.text(`Details for Collateral ${collateral.collateral_id}`, doc.internal.pageSize.width / 2, finalY, { align: 'center' });
      }
    });
  };

  const handlePrint = (collateral: Collateral) => {
    try {
      const doc = new jsPDF();
      generateSingleCollateralPDF(doc, collateral);
      addHeaderAndFooter(doc, `Collateral Details: ${collateral.collateral_id}`);
      doc.autoPrint({ variant: 'non-conform' });
      doc.output('dataurlnewwindow');
      toast({ title: "Printing", description: "Collateral details sent to printer." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to print collateral details.", variant: "destructive" });
    }
  };

  const handleDownload = (collateral: Collateral) => {
    try {
      const doc = new jsPDF();
      generateSingleCollateralPDF(doc, collateral);
      addHeaderAndFooter(doc, `Collateral Details: ${collateral.collateral_id}`);
      doc.save(`collateral_${collateral.collateral_id}.pdf`);
      toast({ title: "Download Started", description: `PDF for collateral ${collateral.collateral_id} downloaded.` });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download collateral PDF.", variant: "destructive" });
    }
  };

  const handleDownloadAll = () => {
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      autoTable(doc, {
        startY: 25,
        head: [['Collateral ID', 'Loan ID', 'Type', 'Description', 'Value', 'Ownership Details', 'Status', 'Loan Status']],
        body: filteredCollaterals.map(c => [
          c.collateral_id,
          c.loan_id,
          c.type,
          c.description,
          `UGX ${c.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          c.ownership_details,
          c.status,
          c.loan_status.charAt(0).toUpperCase() + c.loan_status.slice(1)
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
          doc.text('List of All Collaterals', doc.internal.pageSize.width / 2, finalY, { align: 'center' });
        }
      });
      addHeaderAndFooter(doc, 'All Collaterals Report');
      doc.save('all_collaterals.pdf');
      toast({ title: "Download Started", description: "PDF with all collaterals downloaded." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download all collaterals PDF.", variant: "destructive" });
    }
  };

  const columns = [
    { key: "collateral_id", label: "Collateral ID" },
    { key: "loan_id", label: "Loan ID" },
    { key: "type", label: "Type" },
    { key: "description", label: "Description" },
    {
      key: "value",
      label: "Value",
      render: (item: Collateral) => `UGX ${item.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    },
    { key: "ownership_details", label: "Ownership Details" },
    {
      key: "status",
      label: "Status",
      render: (item: Collateral) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            item.status.includes("Good")
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : item.status.includes("Fair")
              ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
              : item.status.includes("Repair")
              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
              : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
          }`}
        >
          {item.status}
        </span>
      ),
    },
    {
      key: "loan_status",
      label: "Loan Status",
      render: (item: Collateral) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            item.loan_status === "unsettled"
              ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
              : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
          }`}
        >
          {item.loan_status.charAt(0).toUpperCase() + item.loan_status.slice(1)}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (collateral: Collateral) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleView(collateral)}>
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(collateral)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDelete(collateral)}>
              Delete
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare(collateral)}>
              Share
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePrint(collateral)}>
              Print
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownload(collateral)}>
              Download PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const handleSubmit = async (data: Collateral) => {
    try {
      if (editingCollateral) {
        // EDIT: Frontend-only
        const updated = { ...editingCollateral, ...data };
        setCollaterals(prev => prev.map(c => c.collateral_id === editingCollateral.collateral_id ? updated : c));
        setFilteredCollaterals(prev => prev.map(c => c.collateral_id === editingCollateral.collateral_id ? updated : c));
        toast({
          title: "Updated",
          description: "Collateral updated locally.",
        });
      } else {
        // ADD: Still uses backend
        const payload = {
          loan_id: String(data.loan_id),
          type: data.type,
          description: data.description,
          value: Number(data.value),
          ownership_details: data.ownership_details,
          status: data.status,
        };
        const response = await fetch("http://127.0.0.1:8000/api/add_collateral/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to add collateral');
        }

        const result = await response.json();
        const newCollateral = {
          ...result,
          collateral_id: String(result.collateral_id),
          loan_id: String(result.loan_id),
          value: Number(result.value),
        } as Collateral;

        setCollaterals(prev => [...prev, newCollateral]);
        setFilteredCollaterals(prev => [...prev, newCollateral]);
        toast({
          title: "Added",
          description: "New collateral added.",
        });
      }

      setIsModalOpen(false);
      setEditingCollateral(null);
      setViewingCollateral(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  const handleFilterSubmit = (newFilters: {
    minValue?: number;
    maxValue?: number;
    status?: string;
    loanStatus?: string;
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
            Collaterals Management
          </motion.h1>
          <p className="text-muted-foreground">Manage loan collaterals</p>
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
              Filter Collateral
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
              Add Collateral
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
        data={filteredCollaterals}
        columns={columns}
        searchPlaceholder="Search collaterals..."
      />

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={viewingCollateral ? "View Collateral" : editingCollateral ? "Edit Collateral" : "Add New Collateral"}
      >
        <CollateralForm
          initialData={editingCollateral || viewingCollateral}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
          isViewOnly={!!viewingCollateral}
        />
      </FormModal>

      <CollateralFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onSubmit={handleFilterSubmit}
        initialFilters={filters}
      />
    </div>
  );
}