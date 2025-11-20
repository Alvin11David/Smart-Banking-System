import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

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

interface Branch {
  branch_id: number;
  name: string;
}

interface EmployeeFormProps {
  initialData?: Partial<EmployeeFormData> | null;
  onSubmit: (data: EmployeeFormData) => void;
  onCancel: () => void;
}

const positions = ["Accountant", "Loan Officer", "Teller", "Manager", "Customer Service"];

const employeeFormSchema = z.object({
  employee_id: z.string().optional(),
  first_name: z
    .string()
    .min(1, "First name is required")
    .max(50, "First name must be 50 characters or less"),
  last_name: z
    .string()
    .min(1, "Last name is required")
    .max(50, "Last name must be 50 characters or less"),
  position: z
    .string()
    .min(1, "Position is required")
    .max(100, "Position must be 100 characters or less"),
  branch_id: z
    .string()
    .min(1, "Branch ID is required")
    .regex(/^\d+$/, "Branch ID must be a positive integer"),
  phone_number: z
    .string()
    .min(1, "Phone number is required")
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits (e.g., 0700123456)"),
  gender: z.enum(["F", "M"], {
    errorMap: () => ({ message: "Gender must be 'F' or 'M'" }),
  }),
  NIN_number: z
    .string()
    .min(1, "NIN number is required")
    .max(14, "NIN number must be 14 characters or less")
    .regex(/^[A-Z]{2}\d{10,12}$/, "NIN number must be 2 letters followed by 10-12 digits (e.g., CM1234567890)"),
  date_hired: z
    .string()
    .min(1, "Date hired is required")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date hired must be in YYYY-MM-DD format"),
  date_of_birth: z
    .string()
    .min(1, "Date of birth is required")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format"),
});

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export const EmployeeForm = ({ initialData, onSubmit, onCancel }: EmployeeFormProps) => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const { toast } = useToast();

  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: initialData || {
      first_name: "",
      last_name: "",
      position: "",
      branch_id: "",
      phone_number: "",
      gender: "",
      NIN_number: "",
      date_hired: "",
      date_of_birth: "",
    },
  });

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        console.log("Fetching from: http://127.0.0.1:8000/api/get_branches/");
        const response = await fetch("http://127.0.0.1:8000/api/get_branches/", {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) {
          console.error("API response not OK:", response.status, response.statusText);
          throw new Error(`Failed to fetch branches: ${response.statusText}`);
        }
        const data = await response.json();
        console.log("Fetched data:", data);
        let branches = Array.isArray(data) ? data : data.branches || [];
        if (!Array.isArray(branches)) {
          console.error("Expected array, got:", branches);
          throw new Error("Invalid response: Expected an array of branches");
        }
        setBranches(branches);
      } catch (error) {
        console.error("Error fetching branches:", error);
        setBranches([]);
        toast({
          title: "Error",
          description: "Failed to load branches. Please ensure the backend is running and try again.",
          variant: "destructive",
        });
      }
    };
    fetchBranches();
  }, [toast]);

  const handleSubmit = (data: EmployeeFormData) => {
    console.log("Form data:", data);
    onSubmit(data);
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
      {initialData?.employee_id && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="space-y-2"
        >
          <Label htmlFor="employee_id">Employee ID</Label>
          <Input
            id="employee_id"
            value={initialData.employee_id}
            disabled
            className="glass"
          />
        </motion.div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-2"
        >
          <Label htmlFor="first_name">First Name *</Label>
          <Input
            id="first_name"
            {...form.register("first_name")}
            placeholder="Enter first name"
            className="glass"
            maxLength={50}
          />
          {form.formState.errors.first_name && (
            <p className="text-sm text-destructive">{form.formState.errors.first_name.message}</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="space-y-2"
        >
          <Label htmlFor="last_name">Last Name *</Label>
          <Input
            id="last_name"
            {...form.register("last_name")}
            placeholder="Enter last name"
            className="glass"
            maxLength={50}
          />
          {form.formState.errors.last_name && (
            <p className="text-sm text-destructive">{form.formState.errors.last_name.message}</p>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <Label htmlFor="position">Position *</Label>
        <Select
          value={form.watch("position")}
          onValueChange={(value) => form.setValue("position", value)}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder="Select position" />
          </SelectTrigger>
          <SelectContent>
            {positions.map((pos) => (
              <SelectItem key={pos} value={pos}>
                {pos}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.position && (
          <p className="text-sm text-destructive">{form.formState.errors.position.message}</p>
        )}
      </motion.div>

      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="space-y-2"
        >
          <Label htmlFor="branch_id">Branch *</Label>
          <Select
            value={form.watch("branch_id")}
            onValueChange={(value) => form.setValue("branch_id", value)}
            disabled={branches.length === 0}
          >
            <SelectTrigger className="glass">
              <SelectValue placeholder={branches.length === 0 ? "No branches available" : "Select a branch"} />
            </SelectTrigger>
            <SelectContent>
              {branches.length > 0 ? (
                branches.map((branch) => (
                  <SelectItem key={branch.branch_id} value={String(branch.branch_id)}>
                    {branch.name}
                  </SelectItem>
                ))
              ) : (
                <div className="px-4 py-2 text-sm text-muted-foreground">
                  No branches available
                </div>
              )}
            </SelectContent>
          </Select>
          {form.formState.errors.branch_id && (
            <p className="text-sm text-destructive">{form.formState.errors.branch_id.message}</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-2"
        >
          <Label htmlFor="phone_number">Phone Number *</Label>
          <Input
            id="phone_number"
            {...form.register("phone_number")}
            placeholder="0700123456"
            className="glass"
            maxLength={10}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9]/g, "");
              form.setValue("phone_number", value);
            }}
          />
          {form.formState.errors.phone_number && (
            <p className="text-sm text-destructive">{form.formState.errors.phone_number.message}</p>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="space-y-2"
      >
        <Label htmlFor="gender">Gender *</Label>
        <Select
          value={form.watch("gender")}
          onValueChange={(value) => form.setValue("gender", value)}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder="Select gender" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="M">Male</SelectItem>
            <SelectItem value="F">Female</SelectItem>
          </SelectContent>
        </Select>
        {form.formState.errors.gender && (
          <p className="text-sm text-destructive">{form.formState.errors.gender.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="space-y-2"
      >
        <Label htmlFor="NIN_number">NIN Number *</Label>
        <Input
          id="NIN_number"
          {...form.register("NIN_number")}
          placeholder="CM1234567890"
          className="glass"
          maxLength={14}
          onChange={(e) => {
            const value = e.target.value.toUpperCase();
            form.setValue("NIN_number", value);
          }}
        />
        {form.formState.errors.NIN_number && (
          <p className="text-sm text-destructive">{form.formState.errors.NIN_number.message}</p>
        )}
      </motion.div>

      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="space-y-2"
        >
          <Label htmlFor="date_hired">Date Hired *</Label>
          <Input
            id="date_hired"
            type="date"
            {...form.register("date_hired")}
            className="glass"
          />
          {form.formState.errors.date_hired && (
            <p className="text-sm text-destructive">{form.formState.errors.date_hired.message}</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="space-y-2"
        >
          <Label htmlFor="date_of_birth">Date of Birth *</Label>
          <Input
            id="date_of_birth"
            type="date"
            {...form.register("date_of_birth")}
            className="glass"
          />
          {form.formState.errors.date_of_birth && (
            <p className="text-sm text-destructive">{form.formState.errors.date_of_birth.message}</p>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55 }}
        className="flex gap-4 pt-4"
      >
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 glass">
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-1 bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg transition-shadow"
          disabled={branches.length === 0}
        >
          {initialData ? "Update" : "Create"} Employee
        </Button>
      </motion.div>
    </form>
  );
};