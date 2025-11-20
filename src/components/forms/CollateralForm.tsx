import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface CollateralFormData {
  loan_id: string; // Positive integer, exists in LOANS
  type: string; // <= 100 chars
  description: string; // <= 255 chars
  value: number; // >0, DECIMAL(15,2)
  ownership_details: string; // <= 500 chars
  status: string; // <= 30 chars
}

interface CollateralFormProps {
  initialData?: Partial<CollateralFormData> | null;
  onSubmit: (data: CollateralFormData) => void;
  onCancel: () => void;
}

interface Loan {
  loan_id: string;
  account_number: string;
}

const collateralFormSchema = z.object({
  loan_id: z
    .string()
    .min(1, "Loan ID is required")
    .regex(/^\d+$/, "Loan ID must be a positive integer"),
  type: z
    .string()
    .min(1, "Collateral type is required")
    .max(100, "Collateral type must not exceed 100 characters"),
  description: z
    .string()
    .min(1, "Description is required")
    .max(255, "Description must not exceed 255 characters"),
  value: z
    .number({ invalid_type_error: "Value must be a number" })
    .positive("Value must be greater than 0")
    .max(9999999999999.99, "Value exceeds maximum (15 digits, 2 decimals)"),
  ownership_details: z
    .string()
    .min(1, "Ownership details are required")
    .max(500, "Ownership details must not exceed 500 characters"),
  status: z
    .string()
    .min(1, "Status is required")
    .max(30, "Status must not exceed 30 characters"),
});

const collateralTypes = ["Property", "Vehicle", "Equipment", "Inventory", "Other"];
const statusOptions = ["Good Condition", "Fair Condition", "Needs Repair", "Under Evaluation"];

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export const CollateralForm = ({ initialData, onSubmit, onCancel }: CollateralFormProps) => {
  const [loans, setLoans] = useState<Loan[]>([]);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<CollateralFormData>({
    resolver: zodResolver(collateralFormSchema),
    defaultValues: initialData || {
      loan_id: "",
      type: "",
      description: "",
      value: 0,
      ownership_details: "",
      status: "",
    },
    mode: "onChange",
  });

  const selectedLoan = watch("loan_id");
  const selectedType = watch("type");
  const selectedStatus = watch("status");

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        console.log("Fetching from: http://127.0.0.1:8000/api/get_loans/?status=active");
        const response = await fetch("http://127.0.0.1:8000/api/get_loans/?status=active", {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) throw new Error(`Failed to fetch loans: ${response.statusText}`);
        const data = await response.json();
        console.log("Fetched loans:", data);
        setLoans(data);
      } catch (error) {
        console.error("Error fetching loans:", error);
        setLoans([]);
        toast({
          title: "Warning",
          description: "Failed to load loans. Enter a valid loan ID manually.",
          variant: "default",
        });
      }
    };
    fetchLoans();
  }, [toast]);

  const handleLoanIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, "");
    setValue("loan_id", value, { shouldValidate: true });
  };

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    setValue("value", isNaN(value) ? 0 : value, { shouldValidate: true });
  };

  const onFormSubmit = (data: CollateralFormData) => {
    console.log("Form data:", data);
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-2"
      >
        <Label htmlFor="loan_id">Loan ID * (integer)</Label>
        <Select
          value={selectedLoan}
          onValueChange={(value) => setValue("loan_id", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder={loans.length === 0 ? "Enter loan ID manually" : "Select a loan"} />
          </SelectTrigger>
          <SelectContent>
            {loans.length > 0 ? (
              loans.map((loan) => (
                <SelectItem key={loan.loan_id} value={String(loan.loan_id)}>
                  {loan.loan_id} - {loan.account_number}
                </SelectItem>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-muted-foreground">
                No active loans available, enter ID manually
              </div>
            )}
          </SelectContent>
        </Select>
        <Input
          id="loan_id"
          {...register("loan_id")}
          onChange={handleLoanIdChange}
          placeholder="1"
          className="glass mt-2"
        />
        {errors.loan_id && (
          <p className="text-sm text-destructive">{errors.loan_id.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <Label htmlFor="type">Collateral Type * (max 100 chars)</Label>
        <Select
          value={selectedType}
          onValueChange={(value) => setValue("type", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            {collateralTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          id="type"
          {...register("type")}
          placeholder="Enter custom type (max 100 chars)"
          className="glass mt-2"
          maxLength={100}
        />
        {errors.type && (
          <p className="text-sm text-destructive">{errors.type.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="space-y-2"
      >
        <Label htmlFor="description">Description * (max 255 chars)</Label>
        <Textarea
          id="description"
          {...register("description")}
          placeholder="Enter detailed description"
          className="glass min-h-24"
          maxLength={255}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="space-y-2"
      >
        <Label htmlFor="value">Value (UGX) * (&gt;0, max 13 digits + 2 decimals)</Label>
        <Input
          id="value"
          type="number"
          min="0.01"
          step="0.01"
          {...register("value", { valueAsNumber: true })}
          onChange={handleValueChange}
          placeholder="0.00"
          className="glass"
        />
        {errors.value && (
          <p className="text-sm text-destructive">{errors.value.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="space-y-2"
      >
        <Label htmlFor="ownership_details">Ownership Details * (max 500 chars)</Label>
        <Textarea
          id="ownership_details"
          {...register("ownership_details")}
          placeholder="Enter ownership documents and details"
          className="glass min-h-20"
          maxLength={500}
        />
        {errors.ownership_details && (
          <p className="text-sm text-destructive">{errors.ownership_details.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="space-y-2"
      >
        <Label htmlFor="status">Status * (max 30 chars)</Label>
        <Select
          value={selectedStatus}
          onValueChange={(value) => setValue("status", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          id="status"
          {...register("status")}
          placeholder="Enter custom status (max 30 chars)"
          className="glass mt-2"
          maxLength={30}
        />
        {errors.status && (
          <p className="text-sm text-destructive">{errors.status.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="flex gap-4 pt-4"
      >
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 glass">
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-1 bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg transition-shadow"
          disabled={!isValid}
        >
          {initialData ? "Update" : "Create"} Collateral
        </Button>
      </motion.div>
    </form>
  );
};