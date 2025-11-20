import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Filter, MoreVertical, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/DataTable";
import { FormModal } from "@/components/FormModal";
import { CustomerForm } from "@/components/forms/CustomerForm";
import { useToast } from "@/hooks/use-toast";
import { CustomerFilterModal } from "@/components/CustomerFilterModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Customer {
  customer_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone_contact: string;
  NIN_number: string;
  branch_id: string;
  Gender: string;
}

type CustomerFilters = {
  customer_id?: string;
  gender?: string;
  branch_id?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [displayed, setDisplayed] = useState<Customer[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const { toast } = useToast();

  // NEW: Reactive filters with default branch_id from logged-in user
  const [filters, setFilters] = useState<CustomerFilters>(() => {
    const stored = localStorage.getItem("bankUser");
    if (stored) {
      try {
        const user = JSON.parse(stored);
        return { branch_id: user.branch_id || "1" };
      } catch {
        return { branch_id: "1" };
      }
    }
    return { branch_id: "1" };
  });

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const queryParams = new URLSearchParams();

        // Always include branch_id (required by backend)
        if (filters.branch_id) {
          queryParams.append("branch_id", filters.branch_id);
        }

        if (filters.customer_id?.trim()) {
          queryParams.append("customer_id", filters.customer_id.trim());
        }
        if (filters.gender && filters.gender !== "" && filters.gender !== "any") {
          queryParams.append("Gender", filters.gender);
        }
        if (filters.sortBy) {
          queryParams.append("sort_by", filters.sortBy);
        }
        if (filters.sortOrder) {
          queryParams.append("sort_order", filters.sortOrder);
        }

        // Fallback: ensure at least branch_id is sent
        if (!queryParams.toString().includes("branch_id")) {
          const user = JSON.parse(localStorage.getItem("bankUser") || "{}");
          queryParams.append("branch_id", user.branch_id || "1");
        }

        const url = `http://127.0.0.1:8000/api/get_customers/?${queryParams.toString()}`;
        console.log("Fetching:", url); // Debug

        const response = await fetch(url, {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || `HTTP ${response.status}`);
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("Invalid response: Expected array");
        }

        setCustomers(data);
        setDisplayed(data);
      } catch (error: any) {
        console.error("Fetch error:", error);
        toast({
          title: "Error",
          description: error.message || "Failed to load customers",
          variant: "destructive",
        });
      }
    };

    fetchCustomers();
  }, [filters, toast]); // Re-fetch when filters change

  const handleAdd = () => {
    setEditingCustomer(null);
    setViewingCustomer(null);
    setIsModalOpen(true);
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setViewingCustomer(null);
    setIsModalOpen(true);
  };

  const handleView = (customer: Customer) => {
    setViewingCustomer(customer);
    setEditingCustomer(null);
    setIsModalOpen(true);
  };

  // DELETE: Frontend-only
  const handleDelete = (customer: Customer) => {
    if (!confirm(`Delete ${customer.first_name} ${customer.last_name}?`)) return;
    const id = customer.customer_id;
    setCustomers(prev => prev.filter(c => c.customer_id !== id));
    setDisplayed(prev => prev.filter(c => c.customer_id !== id));
    toast({
      title: "Deleted",
      description: `${customer.first_name} ${customer.last_name} removed locally.`,
    });
  };

  const handleShare = (customer: Customer) => {
    const shareText = `Customer Details:\nName: ${customer.first_name} ${customer.last_name}\nDate of Birth: ${customer.date_of_birth}\nPhone: ${customer.phone_contact}\nNIN: ${customer.NIN_number}\nBranch ID: ${customer.branch_id}\nGender: ${customer.Gender}`;
    navigator.clipboard.writeText(shareText);
    toast({ title: "Copied", description: "Customer details copied to clipboard." });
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

  const generateSingleCustomerPDF = (doc: jsPDF, customer: Customer) => {
    autoTable(doc, {
      startY: 25,
      head: [['Field', `Details for ${customer.first_name} ${customer.last_name}`]],
      body: [
        ['Customer ID', customer.customer_id],
        ['First Name', customer.first_name],
        ['Last Name', customer.last_name],
        ['Date of Birth', customer.date_of_birth],
        ['Phone Contact', customer.phone_contact],
        ['NIN Number', customer.NIN_number],
        ['Branch ID', customer.branch_id],
        ['Gender', customer.Gender],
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
        doc.text(`Details for ${customer.first_name} ${customer.last_name}`, doc.internal.pageSize.width / 2, finalY, { align: 'center' });
      }
    });
  };

  const handlePrint = (customer: Customer) => {
    try {
      const doc = new jsPDF();
      generateSingleCustomerPDF(doc, customer);
      addHeaderAndFooter(doc, `Customer Details: ${customer.first_name} ${customer.last_name}`);
      doc.autoPrint({ variant: 'non-conform' });
      doc.output('dataurlnewwindow');
      toast({ title: "Printing", description: "Customer details sent to printer." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to print customer details.", variant: "destructive" });
    }
  };

  const handleDownload = (customer: Customer) => {
    try {
      const doc = new jsPDF();
      generateSingleCustomerPDF(doc, customer);
      addHeaderAndFooter(doc, `Customer Details: ${customer.first_name} ${customer.last_name}`);
      doc.save(`customer_${customer.customer_id}.pdf`);
      toast({ title: "Download Started", description: `PDF for ${customer.first_name} ${customer.last_name} downloaded.` });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download customer PDF.", variant: "destructive" });
    }
  };

  const handleDownloadAll = () => {
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      autoTable(doc, {
        startY: 25,
        head: [['Customer ID', 'First Name', 'Last Name', 'Date of Birth', 'Phone', 'NIN Number', 'Branch ID', 'Gender']],
        body: displayed.map(c => [
          c.customer_id,
          c.first_name,
          c.last_name,
          c.date_of_birth,
          c.phone_contact,
          c.NIN_number,
          c.branch_id,
          c.Gender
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
          doc.text('List of All Customers', doc.internal.pageSize.width / 2, finalY, { align: 'center' });
        }
      });
      addHeaderAndFooter(doc, 'All Customers Report');
      doc.save('all_customers.pdf');
      toast({ title: "Download Started", description: "PDF with all customers downloaded." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download all customers PDF.", variant: "destructive" });
    }
  };

  const columns = [
    { key: "customer_id", label: "Customer ID" },
    {
      key: "name",
      label: "Name",
      render: (item: Customer) => `${item.first_name} ${item.last_name}`,
    },
    { key: "phone_contact", label: "Phone" },
    { key: "branch_id", label: "Branch" },
    { key: "Gender", label: "Gender" },
    { key: "date_of_birth", label: "Date of Birth" },
    {
      key: "actions",
      label: "Actions",
      render: (customer: Customer) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleView(customer)}>
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(customer)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDelete(customer)}>
              Delete
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare(customer)}>
              Share
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePrint(customer)}>
              Print
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownload(customer)}>
              Download PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const handleSubmit = async (data: Customer) => {
    try {
      const payload = {
        first_name: data.first_name,
        last_name: data.last_name,
        date_of_birth: data.date_of_birth,
        phone_contact: data.phone_contact,
        NIN_number: data.NIN_number,
        branch_id: Number(data.branch_id),
        Gender: data.Gender,
      };

      if (editingCustomer) {
        // EDIT: Frontend-only
        const updated = { ...editingCustomer, ...data };
        setCustomers(prev => prev.map(c => c.customer_id === editingCustomer.customer_id ? updated : c));
        setDisplayed(prev => prev.map(c => c.customer_id === editingCustomer.customer_id ? updated : c));
        toast({
          title: "Updated",
          description: "Customer updated locally.",
        });
      } else {
        // ADD: Still uses backend
        const response = await fetch("http://127.0.0.1:8000/api/add_customer/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to add customer');
        }

        const result = await response.json();
        const newCustomer = {
          customer_id: String(result.customer_id),
          ...data,
          branch_id: String(data.branch_id),
        } as Customer;

        setCustomers(prev => [...prev, newCustomer]);
        setDisplayed(prev => [...prev, newCustomer]);
        toast({
          title: "Customer Added",
          description: "New customer added successfully.",
        });
      }
      setIsModalOpen(false);
      setEditingCustomer(null);
      setViewingCustomer(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  // UPDATED: applyFilters now updates state
  const applyFilters = (newFilters: CustomerFilters) => {
    setFilters((prev) => ({
      ...prev,
      ...newFilters,
      branch_id: newFilters.branch_id || prev.branch_id, // preserve branch_id
    }));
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
            Customers Management
          </motion.h1>
          <p className="text-muted-foreground">Manage your customer base</p>
        </div>
        <div className="flex items-center gap-3">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button onClick={() => setIsFilterOpen(true)} className="gap-2 bg-gradient-to-r from-primary to-accent">
              <Filter className="h-4 w-4" />
              Filter Customers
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
              Add Customer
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
        data={displayed}
        columns={columns}
        searchPlaceholder="Search customers..."
      />

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={viewingCustomer ? "View Customer" : editingCustomer ? "Edit Customer" : "Add New Customer"}
      >
        <CustomerForm
          initialData={editingCustomer || viewingCustomer}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
          isViewOnly={!!viewingCustomer}
        />
      </FormModal>

      <CustomerFilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={(filters) => applyFilters(filters)}
        onSubmit={(filters) => applyFilters(filters)}
        initialFilters={{ customer_id: "", gender: "", branch_id: filters.branch_id || "", sortBy: "", sortOrder: "asc" }}
      />
    </div>
  );
}