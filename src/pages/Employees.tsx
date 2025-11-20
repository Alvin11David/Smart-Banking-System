import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Filter, MoreVertical, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/DataTable";
import { FormModal } from "@/components/FormModal";
import { EmployeeFilterModal } from "@/components/EmployeeFilterModal";
import { EmployeeForm } from "@/components/forms/EmployeeForm";
import { useToast } from "@/hooks/use-toast";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface EmployeeFormData {
  employee_id?: string;
  first_name: string;
  last_name: string;
  position: string;
  branch_id: string;
  phone_number: string;
  gender: string;
  NIN_number: string;
  date_hired: string;
  date_of_birth: string;
}

interface Employee {
  employee_id: number;
  first_name: string;
  last_name: string;
  position: string;
  branch_id: number;
  phone_number: string;
  gender: string;
  NIN_number: string;
  date_hired: string;
  date_of_birth: string;
}

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<{
    position?: string;
    gender?: string;
    branch_id?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }>({});
  const { toast } = useToast();

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setViewingEmployee(null);
    setIsModalOpen(true);
  };

  const handleView = (employee: Employee) => {
    setViewingEmployee(employee);
    setEditingEmployee(null);
    setIsModalOpen(true);
  };

  // DELETE: Frontend-only
  const handleDelete = (employee: Employee) => {
    if (!confirm(`Delete ${employee.first_name} ${employee.last_name}?`)) return;
    setEmployees(employees.filter(e => e.employee_id !== employee.employee_id));
    toast({
      title: "Deleted",
      description: `${employee.first_name} ${employee.last_name} removed locally.`,
    });
  };

  const handleShare = (employee: Employee) => {
    const shareText = `Employee Details:\nName: ${employee.first_name} ${employee.last_name}\nPosition: ${employee.position}\nBranch ID: ${employee.branch_id}\nPhone: ${employee.phone_number}\nGender: ${employee.gender}\nNIN: ${employee.NIN_number}\nDate Hired: ${employee.date_hired}\nDate of Birth: ${employee.date_of_birth}`;
    navigator.clipboard.writeText(shareText);
    toast({ title: "Copied", description: "Employee details copied to clipboard." });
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

  const generateSingleEmployeePDF = (doc: jsPDF, employee: Employee) => {
    autoTable(doc, {
      startY: 25,
      head: [['Field', `Details for ${employee.first_name} ${employee.last_name}`]],
      body: [
        ['Employee ID', employee.employee_id.toString()],
        ['First Name', employee.first_name],
        ['Last Name', employee.last_name],
        ['Position', employee.position],
        ['Branch ID', employee.branch_id.toString()],
        ['Phone Number', employee.phone_number],
        ['Gender', employee.gender],
        ['NIN Number', employee.NIN_number],
        ['Date Hired', employee.date_hired],
        ['Date of Birth', employee.date_of_birth],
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
        doc.text(`Details for ${employee.first_name} ${employee.last_name}`, doc.internal.pageSize.width / 2, finalY, { align: 'center' });
      }
    });
  };

  const handlePrint = (employee: Employee) => {
    try {
      const doc = new jsPDF();
      generateSingleEmployeePDF(doc, employee);
      addHeaderAndFooter(doc, `Employee Details: ${employee.first_name} ${employee.last_name}`);
      doc.autoPrint({ variant: 'non-conform' });
      doc.output('dataurlnewwindow');
      toast({ title: "Printing", description: "Employee details sent to printer." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to print employee details.", variant: "destructive" });
    }
  };

  const handleDownload = (employee: Employee) => {
    try {
      const doc = new jsPDF();
      generateSingleEmployeePDF(doc, employee);
      addHeaderAndFooter(doc, `Employee Details: ${employee.first_name} ${employee.last_name}`);
      doc.save(`employee_${employee.employee_id}.pdf`);
      toast({ title: "Download Started", description: `PDF for ${employee.first_name} ${employee.last_name} downloaded.` });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download employee PDF.", variant: "destructive" });
    }
  };

  const handleDownloadAll = () => {
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      autoTable(doc, {
        startY: 25,
        head: [['Employee ID', 'First Name', 'Last Name', 'Position', 'Branch ID', 'Phone', 'Gender', 'NIN Number', 'Date Hired', 'Date of Birth']],
        body: employees.map(e => [
          e.employee_id,
          e.first_name,
          e.last_name,
          e.position,
          e.branch_id,
          e.phone_number,
          e.gender,
          e.NIN_number,
          e.date_hired,
          e.date_of_birth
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
          doc.text('List of All Employees', doc.internal.pageSize.width / 2, finalY, { align: 'center' });
        }
      });
      addHeaderAndFooter(doc, 'All Employees Report');
      doc.save('all_employees.pdf');
      toast({ title: "Download Started", description: "PDF with all employees downloaded." });
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to download all employees PDF.", variant: "destructive" });
    }
  };

  const columns = [
    { key: "employee_id", label: "Employee ID" },
    {
      key: "name",
      label: "Name",
      render: (item: Employee) => `${item.first_name} ${item.last_name}`,
    },
    { key: "position", label: "Position" },
    { key: "branch_id", label: "Branch ID" },
    { key: "phone_number", label: "Phone" },
    { key: "gender", label: "Gender" },
    {
      key: "actions",
      label: "Actions",
      render: (employee: Employee) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleView(employee)}>
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(employee)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDelete(employee)}>
              Delete
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleShare(employee)}>
              Share
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePrint(employee)}>
              Print
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownload(employee)}>
              Download PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (filters.position) queryParams.append("position", filters.position);
      if (filters.gender && filters.gender !== "") queryParams.append("gender", filters.gender);
      if (filters.branch_id) queryParams.append("branch_id", filters.branch_id);
      if (filters.sortBy) queryParams.append("sort_by", filters.sortBy);
      if (filters.sortOrder) queryParams.append("sort_order", filters.sortOrder);

      const response = await fetch(`http://127.0.0.1:8000/api/get_employees/?${queryParams.toString()}`);
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to fetch employees');
      }
      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error("Invalid response: Expected an array of employees");
      }
      setEmployees(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load employees",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [filters]);

  const handleAdd = () => {
    setEditingEmployee(null);
    setViewingEmployee(null);
    setIsModalOpen(true);
  };

  const handleFilter = () => {
    setIsFilterModalOpen(true);
  };

  const handleApplyFilters = (newFilters: {
    position?: string;
    gender?: string;
    branch_id?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => {
    setFilters(newFilters);
  };

  const handleSubmit = async (data: EmployeeFormData) => {
    let phone_number = data.phone_number.replace(/[\s()-]/g, "");
    if (phone_number.startsWith("+256")) {
      phone_number = "0" + phone_number.slice(4);
    }

    const employeeData = {
      ...data,
      branch_id: Number(data.branch_id),
      phone_number,
    };

    try {
      if (editingEmployee) {
        // EDIT: Frontend-only
        setEmployees(employees.map(e =>
          e.employee_id === editingEmployee.employee_id
            ? { ...e, ...employeeData }
            : e
        ));
        toast({
          title: "Updated",
          description: "Employee updated locally.",
        });
      } else {
        // ADD: Still uses backend
        const payload = {
          first_name: data.first_name,
          last_name: data.last_name,
          position: data.position,
          branch_id: Number(data.branch_id),
          phone_number: employeeData.phone_number,
          gender: data.gender,
          NIN_number: data.NIN_number,
          date_hired: data.date_hired,
          date_of_birth: data.date_of_birth,
        };

        const response = await fetch("http://127.0.0.1:8000/api/add_employee/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Failed to add employee');
        }

        const result = await response.json();
        const newEmployee = {
          employee_id: result.employee_id,
          ...data,
          branch_id: Number(data.branch_id),
          phone_number: employeeData.phone_number,
        } as Employee;

        setEmployees([...employees, newEmployee]);
        toast({
          title: "Employee Added",
          description: "New employee added successfully.",
        });
      }
      setIsModalOpen(false);
      setEditingEmployee(null);
      setViewingEmployee(null);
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
            className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"
          >
            Employees Management
          </motion.h1>
          <p className="text-muted-foreground">Manage your workforce</p>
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
              Filter Employees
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
              Add Employee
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
        <p className="text-center">Loading employees...</p>
      ) : (
        <ErrorBoundary>
          <DataTable
            data={employees}
            columns={columns}
            searchPlaceholder="Search employees..."
          />
        </ErrorBoundary>
      )}

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={viewingEmployee ? "View Employee" : editingEmployee ? "Edit Employee" : "Add New Employee"}
      >
        <ErrorBoundary>
          <EmployeeForm
            initialData={
              editingEmployee || viewingEmployee
                ? {
                    ...editingEmployee || viewingEmployee,
                    branch_id: String((editingEmployee || viewingEmployee)?.branch_id),
                    employee_id: String((editingEmployee || viewingEmployee)?.employee_id),
                  }
                : null
            }
            onSubmit={handleSubmit}
            onCancel={() => setIsModalOpen(false)}
            isViewOnly={!!viewingEmployee}
          />
        </ErrorBoundary>
      </FormModal>

      <EmployeeFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onSubmit={handleApplyFilters}
        initialFilters={filters}
      />
    </div>
  );
}