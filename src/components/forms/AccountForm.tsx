import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface AccountFormData {
  account_number: string; // Exactly 11 digits
  customer_id: string; // Positive integer, exists in customers
  account_type: string; // 'Savings', 'Fixed', 'Current'
  balance: number; // DECIMAL(15,2), >= 0
  loan_value: number; // DECIMAL(10,2), >= 0
  loan_value_to_pay: number; // DECIMAL(10,2), >= 0, <= loan_value
  date_opened: string; // YYYY-MM-DD
  status: string; // 'active', 'frozen', 'closed'
}

interface Customer {
  customer_id: string;
  first_name: string;
  last_name: string;
}

interface AccountFormProps {
  initialData?: Partial<AccountFormData> | null;
  onSubmit: (data: AccountFormData) => void;
  onCancel: () => void;
}

const accountFormSchema = z.object({
  account_number: z
    .string()
    .min(1, "Account number is required")
    .length(11, "Account number must be exactly 11 digits")
    .regex(/^\d{11}$/, "Account number must be numeric"),
  customer_id: z
    .string()
    .min(1, "Customer ID is required")
    .regex(/^\d+$/, "Customer ID must be a positive integer"),
  account_type: z.enum(["Savings", "Fixed", "Current"], {
    errorMap: () => ({ message: "Account type must be 'Savings', 'Fixed', or 'Current'" }),
  }),
  balance: z
    .number({ invalid_type_error: "Balance must be a number" })
    .min(0, "Balance cannot be negative")
    .max(9999999999999.99, "Balance exceeds maximum value"),
  loan_value: z
    .number({ invalid_type_error: "Loan value must be a number" })
    .min(0, "Loan value cannot be negative")
    .max(99999999.99, "Loan value exceeds maximum value"),
  loan_value_to_pay: z
    .number({ invalid_type_error: "Loan to pay must be a number" })
    .min(0, "Loan to pay cannot be negative")
    .max(99999999.99, "Loan to pay exceeds maximum value"),
  date_opened: z
    .string()
    .min(1, "Date opened is required")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date opened must be in YYYY-MM-DD format"),
  status: z.enum(["active", "frozen", "closed"], {
    errorMap: () => ({ message: "Status must be 'active', 'frozen', or 'closed'" }),
  }),
}).refine((data) => data.loan_value_to_pay <= data.loan_value, {
  message: "Loan to pay cannot exceed loan value",
  path: ["loan_value_to_pay"],
});

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export const AccountForm = ({ initialData, onSubmit, onCancel }: AccountFormProps) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<AccountFormData>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: initialData || {
      account_number: "",
      customer_id: "",
      account_type: "Savings",
      balance: 0,
      loan_value: 0,
      loan_value_to_pay: 0,
      date_opened: new Date().toISOString().split("T")[0],
      status: "active",
    },
    mode: "onChange",
  });

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        console.log("Fetching from: http://127.0.0.1:8000/api/get_customers/");
        const response = await fetch("http://127.0.0.1:8000/api/get_customers/", {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) {
          console.error("API response not OK:", response.status, response.statusText);
          throw new Error(`Failed to fetch customers: ${response.statusText}`);
        }
        const data = await response.json();
        console.log("Fetched customers:", data);
        if (!Array.isArray(data)) {
          console.error("Expected array, got:", data);
          throw new Error("Invalid response: Expected an array of customers");
        }
        setCustomers(data);
      } catch (error) {
        console.error("Error fetching customers:", error);
        setCustomers([]);
        toast({
          title: "Warning",
          description: "Failed to load customers. Enter a valid Customer ID manually.",
          variant: "default",
        });
      }
    };
    fetchCustomers();
  }, [toast]);

  const selectedType = watch("account_type");
  const selectedStatus = watch("status");
  const selectedCustomer = watch("customer_id");

  const onFormSubmit = (data: AccountFormData) => {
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
        <Label htmlFor="account_number">Account Number * (11 digits)</Label>
        <Input
          id="account_number"
          {...register("account_number")}
          placeholder="12345678901"
          className="glass"
          maxLength={11}
        />
        {errors.account_number && (
          <p className="text-sm text-destructive">{errors.account_number.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="space-y-2"
      >
        <Label htmlFor="customer_id">Customer ID * (select or enter)</Label>
        <Select
          value={selectedCustomer}
          onValueChange={(value) => setValue("customer_id", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder={customers.length === 0 ? "Enter Customer ID manually" : "Select a customer"} />
          </SelectTrigger>
          <SelectContent>
            {customers.length > 0 ? (
              customers.map((customer) => (
                <SelectItem key={customer.customer_id} value={String(customer.customer_id)}>
                  {customer.first_name} {customer.last_name} (ID: {customer.customer_id})
                </SelectItem>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-muted-foreground">
                No customers available, enter ID manually
              </div>
            )}
          </SelectContent>
        </Select>
        <Input
          id="customer_id"
          {...register("customer_id")}
          placeholder="Enter Customer ID (e.g., 1)"
          className="glass mt-2"
          type="number"
          min="1"
        />
        {errors.customer_id && (
          <p className="text-sm text-destructive">{errors.customer_id.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <Label htmlFor="account_type">Account Type *</Label>
        <Select
          value={selectedType}
          onValueChange={(value) => setValue("account_type", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder="Select account type" />
          </SelectTrigger>
          <SelectContent>
            {["Savings", "Fixed", "Current"].map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.account_type && (
          <p className="text-sm text-destructive">{errors.account_type.message}</p>
        )}
      </motion.div>

      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="space-y-2"
        >
          <Label htmlFor="balance">Balance (UGX) * (≥0)</Label>
          <Input
            id="balance"
            type="number"
            min="0"
            step="0.01"
            {...register("balance", { valueAsNumber: true })}
            placeholder="0.00"
            className="glass"
          />
          {errors.balance && (
            <p className="text-sm text-destructive">{errors.balance.message}</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-2"
        >
          <Label htmlFor="loan_value">Loan Value (UGX) * (≥0)</Label>
          <Input
            id="loan_value"
            type="number"
            min="0"
            step="0.01"
            {...register("loan_value", { valueAsNumber: true })}
            placeholder="0.00"
            className="glass"
          />
          {errors.loan_value && (
            <p className="text-sm text-destructive">{errors.loan_value.message}</p>
          )}
        </motion.div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="space-y-2"
        >
          <Label htmlFor="loan_value_to_pay">Loan to Pay (UGX) * (≥0, ≤loan_value)</Label>
          <Input
            id="loan_value_to_pay"
            type="number"
            min="0"
            step="0.01"
            {...register("loan_value_to_pay", { valueAsNumber: true })}
            placeholder="0.00"
            className="glass"
          />
          {errors.loan_value_to_pay && (
            <p className="text-sm text-destructive">{errors.loan_value_to_pay.message}</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-2"
        >
          <Label htmlFor="date_opened">Date Opened * (YYYY-MM-DD)</Label>
          <Input
            id="date_opened"
            type="date"
            {...register("date_opened")}
            className="glass"
          />
          {errors.date_opened && (
            <p className="text-sm text-destructive">{errors.date_opened.message}</p>
          )}
        </motion.div>
      </div>


      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="space-y-2"
      >
        <Label htmlFor="status">Status *</Label>
        <Select
          value={selectedStatus}
          onValueChange={(value) => setValue("status", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {["active", "frozen", "closed"].map((status) => (
              <SelectItem key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
          {initialData ? "Update" : "Create"} Account
        </Button>
      </motion.div>
    </form>
  );
};