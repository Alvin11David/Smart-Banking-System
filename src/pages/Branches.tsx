import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Filter, MoreVertical, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/DataTable";
import { FormModal } from "@/components/FormModal";
import { FilterModal } from "@/components/FilterModal";
import { BranchForm } from "@/components/forms/BranchForm";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ADDED: CSRF Token Helper (only addition)
const getCookie = (name: string): string | undefined => {
  if (typeof document === "undefined") return undefined;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return undefined;
};

interface Branch {
  branch_id: number;
  branch_name: string;
  location: string;
  phone_contact: string;
  manager_id: string;
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function Branches() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [viewingBranch, setViewingBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<{
    branch_id?: string;
    branch_name?: string;
    location?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }>({});
  const { toast } = useToast();

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setViewingBranch(null);
    setIsModalOpen(true);
  };

  const handleView = (branch: Branch) => {
    setViewingBranch(branch);
    setEditingBranch(null);
    setIsModalOpen(true);
  };

  // ENHANCED: Delete with confirmation + CSRF + MySQL removal
  const handleDelete = async (branchId: number) => {
    const branch = branches.find(b => b.branch_id === branchId);
    if (!branch) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete branch "${branch.branch_name}"?\nThis action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      const response = await fetch(`${API_BASE}/api/delete_branch/${branchId}`, {
        method: 'DELETE',
        headers: {
          'X-CSRFToken': getCookie('csrftoken') || '',
        },
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to delete branch');
      }

      setBranches(prev => prev.filter(b => b.branch_id !== branchId));
      toast({ 
        title: "Branch Deleted", 
        description: `"${branch.branch_name}" has been permanently removed.` 
      });
    } catch (error: any) {
      toast({ 
        title: "Error", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  };

  const handleShare = (branch: Branch) => {
    const shareText = `Branch Details:\nName: ${branch.branch_name}\nLocation: ${branch.location}\nPhone: ${branch.phone_contact}\nManager ID: ${branch.manager_id}`;
    navigator.clipboard.writeText(shareText);
    toast({ title: "Branch Info Copied", description: "Branch details copied to clipboard." });
  };

  const addHeaderAndFooter = (doc: jsPDF, title: string) => {
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      // Header
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(41, 128, 185);
      doc.text(title, doc.internal.pageSize.width / 2, 15, { align: 'center' });
      // Footer
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 20, doc.internal.pageSize.height - 10, { align: 'right' });
      doc.text(`Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 20, doc.internal.pageSize.height - 10);
    }
  };

  const generateSingleBranchPDF = (doc: jsPDF, branch: Branch) => {
    autoTable(doc, {
      startY: 25,
      head: [['Field', `Details for ${branch.branch_name}`]],
      body: [
        ['Branch ID', branch.branch_id.toString()],
        ['Branch Name', branch.branch_name],
        ['Location', branch.location],
        ['Phone Contact', branch.phone_contact],
        ['Manager ID', branch.manager_id],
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
        // Add caption below table
        const finalY = (data.table?.finalY || 0) + 10;
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Details for Branch ${branch.branch_name}`, doc.internal.pageSize.width / 2, finalY, { align: 'center' });
      }
    });
  };

  const handlePrint = (branch: Branch) => {
    try {
      const doc = new jsPDF();
      generateSingleBranchPDF(doc, branch);
      addHeaderAndFooter(doc, `Branch Details: ${branch.branch_name}`);
      doc.autoPrint({ variant: 'non-conform' });
      doc.output('dataurlnewwindow');
      toast({ title: "Printing", description: "Branch details sent to printer." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to print branch details.", variant: "destructive" });
    }
  };

  const handleDownload = (branch: Branch) => {
    try {
      const doc = new jsPDF();
      generateSingleBranchPDF(doc, branch);
      addHeaderAndFooter(doc, `Branch Details: ${branch.branch_name}`);
      doc.save(`branch_${branch.branch_id}.pdf`);
      toast({ title: "Download Started", description: `PDF for branch ${branch.branch_name} downloaded.` });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download branch PDF.", variant: "destructive" });
    }
  };

  const handleDownloadAll = () => {
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      autoTable(doc, {
        startY: 25,
        head: [['Branch ID', 'Branch Name', 'Location', 'Phone Contact', 'Manager ID']],
        body: branches.map(b => [b.branch_id, b.branch_name, b.location, b.phone_contact, b.manager_id]),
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
          // Add caption below table
          const finalY = (data.table?.finalY || 0) + 10;
          doc.setFontSize(10);
          doc.setTextColor(100);
          doc.text('List of All Branches', doc.internal.pageSize.width / 2, finalY, { align: 'center' });
        }
      });
      addHeaderAndFooter(doc, 'All Branches Report');
      doc.save('all_branches.pdf');
      toast({ title: "Download Started", description: "PDF with all branches downloaded." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download all branches PDF.", variant: "destructive" });
    }
  };

  const columns = [
    { key: "branch_id", label: "Branch ID" },
    { key: "branch_name", label: "Branch Name" },
    { key: "location", label: "Location" },
    { key: "phone_contact", label: "Phone" },
    { key: "manager_id", label: "Manager ID" },
    {
      key: "actions",
      label: "Actions",
      render: (branch: Branch) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleView(branch)}>
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(branch)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => handleDelete(branch.branch_id)}
              className="text-red-600 hover:text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare(branch)}>
              Share
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePrint(branch)}>
              Print
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownload(branch)}>
              Download PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const fetchBranches = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (filters.branch_id) queryParams.append("branch_id", filters.branch_id);
      if (filters.branch_name) queryParams.append("branch_name", filters.branch_name);
      if (filters.location) queryParams.append("location", filters.location);
      if (filters.sortBy) queryParams.append("sort_by", filters.sortBy);
      if (filters.sortOrder) queryParams.append("sort_order", filters.sortOrder);

      const response = await fetch(`${API_BASE}/api/get_branches/?${queryParams.toString()}`);
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to fetch branches');
      }
      const data = await response.json();
      setBranches(Array.isArray(data) ? data : data.branches || []);
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to load branches", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, [filters]);

  const handleAdd = () => {
    setEditingBranch(null);
    setViewingBranch(null);
    setIsModalOpen(true);
  };

  const handleFilter = () => {
    setIsFilterModalOpen(true);
  };

  const handleApplyFilters = (newFilters: {
    branch_id?: string;
    branch_name?: string;
    location?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => {
    setFilters(newFilters);
  };

  // ENHANCED: CSRF on POST/PUT
  const handleSubmit = async (data: Partial<Branch>) => {
    try {
      const payload = {
        ...data,
        phone_contact: data.phone_contact?.replace(/\s/g, '') || '',
      } as Omit<Branch, 'branch_id'>;

      const csrfToken = getCookie('csrftoken') || '';
      let response;
      let result;

      if (editingBranch) {
        response = await fetch(`${API_BASE}/api/update_branch/${editingBranch.branch_id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfToken,
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to update branch');
        }

        result = await response.json();
        setBranches(prev => prev.map(branch => 
          branch.branch_id === editingBranch.branch_id ? { ...branch, ...result.branch } : branch
        ));
      } else {
        response = await fetch(`${API_BASE}/api/add_branch/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfToken,
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to add branch');
        }

        result = await response.json();
        setBranches(prev => [...prev, result.branch]);
      }

      toast({ 
        title: editingBranch ? "Branch Updated" : "Branch Added", 
        description: result?.message || "Operation successful." 
      });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsModalOpen(false);
      setEditingBranch(null);
      setViewingBranch(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"
          >
            Branches Management
          </motion.h1>
          <p className="text-muted-foreground">Manage all your branch locations</p>
        </div>
        <div className="flex gap-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button onClick={handleFilter} className="gap-2 bg-gradient-to-r from-primary to-accent">
              <Filter className="h-4 w-4" />
              Filter Branches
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
              Add Branch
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

      {loading ? (
        <p className="text-center">Loading branches...</p>
      ) : (
        <DataTable
          data={branches}
          columns={columns}
          searchPlaceholder="Search branches..."
        />
      )}

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={viewingBranch ? "View Branch" : editingBranch ? "Edit Branch" : "Add New Branch"}
      >
        <BranchForm
          initialData={editingBranch || viewingBranch || undefined}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
          isViewOnly={!!viewingBranch}
        />
      </FormModal>

      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onSubmit={handleApplyFilters}
        initialFilters={filters}
      />
    </div>
  );
}