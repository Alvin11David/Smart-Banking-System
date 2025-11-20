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
import { Loan } from "../../pages";

interface LoanFormData {
  account_number: string; // Exactly 11 digits
  amount: number; // >0, DECIMAL(15,2)
  interest: number; // >0, INT
  term: number; // >=1, INT
  start_date: string; // YYYY-MM-DD
  branch_id: string; // Positive integer
}

interface Account {
  account_number: string;
}

interface Branch {
  branch_id: string;
  branch_name: string;
}

interface LoanFormProps {
  initialData?: Loan;
  onSubmit: (data: Loan) => Promise<void>;
  onCancel?: () => void;
  isViewOnly?: boolean;
}

const loanFormSchema = z.object({
  account_number: z
    .string()
    .min(1, "Account number is required")
    .length(11, "Account number must be exactly 11 digits")
    .regex(/^\d{11}$/, "Account number must be numeric"),
  amount: z
    .number({ invalid_type_error: "Amount must be a number" })
    .positive("Amount must be greater than 0")
    .max(9999999999999.99, "Amount exceeds maximum value (15 digits, 2 decimals)"),
  interest: z
    .number({ invalid_type_error: "Interest must be a number" })
    .positive("Interest rate must be greater than 0")
    .int("Interest must be an integer"),
  term: z
    .number({ invalid_type_error: "Term must be a number" })
    .min(1, "Term must be at least 1 month")
    .int("Term must be an integer"),
  start_date: z
    .string()
    .min(1, "Start date is required")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be in YYYY-MM-DD format"),
  branch_id: z
    .string()
    .min(1, "Branch ID is required")
    .regex(/^\d+$/, "Branch ID must be a positive integer"),
});

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export const LoanForm = ({ onSubmit, onCancel }: LoanFormProps) => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<LoanFormData>({
    resolver: zodResolver(loanFormSchema),
    defaultValues: {
      account_number: "",
      amount: 0,
      interest: 0,
      term: 1,
      start_date: new Date().toISOString().split("T")[0],
      branch_id: "",
    },
    mode: "onChange",
  });

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        console.log("Fetching from: http://127.0.0.1:8000/api/get_accounts/");
        const response = await fetch("http://127.0.0.1:8000/api/get_accounts/", {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) throw new Error(`Failed to fetch accounts: ${response.statusText}`);
        const data = await response.json();
        console.log("Fetched accounts:", data);
        const validAccounts = data.filter((account: Account) => /^\d{11}$/.test(account.account_number));
        setAccounts(validAccounts);
        if (validAccounts.length !== data.length) {
          toast({
            title: "Warning",
            description: "Some accounts were excluded due to invalid account number format.",
            variant: "default",
          });
        }
      } catch (error) {
        console.error("Error fetching accounts:", error);
        setAccounts([]);
        toast({
          title: "Warning",
          description: "Failed to load accounts. Enter a valid account number manually.",
          variant: "default",
        });
      }
    };

    const fetchBranches = async () => {
      try {
        console.log("Fetching from: http://127.0.0.1:8000/api/get_branches/");
        const response = await fetch("http://127.0.0.1:8000/api/get_branches/", {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) throw new Error(`Failed to fetch branches: ${response.statusText}`);
        const data = await response.json();
        console.log("Fetched branches:", data);
        setBranches(data);
      } catch (error) {
        console.error("Error fetching branches:", error);
        setBranches([]);
        toast({
          title: "Warning",
          description: "Failed to load branches. Enter a valid branch ID manually.",
          variant: "default",
        });
      }
    };

    fetchAccounts();
    fetchBranches();
  }, [toast]);

  const selectedAccount = watch("account_number");
  const selectedBranch = watch("branch_id");

  const handleAccountNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, "").slice(0, 11);
    setValue("account_number", value, { shouldValidate: true });
  };

  const handleBranchIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, "");
    setValue("branch_id", value, { shouldValidate: true });
  };

  const onFormSubmit = (data: LoanFormData) => {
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
        <Select
          value={selectedAccount}
          onValueChange={(value) => setValue("account_number", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder={accounts.length === 0 ? "Enter account number manually" : "Select an account"} />
          </SelectTrigger>
          <SelectContent>
            {accounts.length > 0 ? (
              accounts.map((account) => (
                <SelectItem key={account.account_number} value={account.account_number}>
                  {account.account_number}
                </SelectItem>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-muted-foreground">
                No accounts available, enter number manually
              </div>
            )}
          </SelectContent>
        </Select>
        <Input
          id="account_number"
          {...register("account_number")}
          onChange={handleAccountNumberChange}
          placeholder="12345678901"
          className="glass mt-2"
          maxLength={11}
        />
        {errors.account_number && (
          <p className="text-sm text-destructive">{errors.account_number.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <Label htmlFor="amount">Loan Amount (UGX) * (&gt;0, max 13 digits + 2 decimals)</Label>
        <Input
          id="amount"
          type="number"
          min="0.01"
          step="0.01"
          {...register("amount", { valueAsNumber: true })}
          placeholder="0.00"
          className="glass"
        />
        {errors.amount && (
          <p className="text-sm text-destructive">{errors.amount.message}</p>
        )}
      </motion.div>

      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-2"
        >
          <Label htmlFor="interest">Interest Rate (%) * (&gt;0, integer)</Label>
          <Input
            id="interest"
            type="number"
            min="1"
            step="1"
            {...register("interest", { valueAsNumber: true })}
            placeholder="15"
            className="glass"
          />
          {errors.interest && (
            <p className="text-sm text-destructive">{errors.interest.message}</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="space-y-2"
        >
          <Label htmlFor="term">Term (months) * (≥1, integer)</Label>
          <Input
            id="term"
            type="number"
            min="1"
            step="1"
            {...register("term", { valueAsNumber: true })}
            placeholder="24"
            className="glass"
          />
          {errors.term && (
            <p className="text-sm text-destructive">{errors.term.message}</p>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="space-y-2"
      >
        <Label htmlFor="start_date">Start Date * (YYYY-MM-DD)</Label>
        <Input
          id="start_date"
          type="date"
          {...register("start_date")}
          className="glass"
        />
        {errors.start_date && (
          <p className="text-sm text-destructive">{errors.start_date.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="space-y-2"
      >
        <Label htmlFor="branch_id">Branch ID * (integer)</Label>
        <Select
          value={selectedBranch}
          onValueChange={(value) => setValue("branch_id", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder={branches.length === 0 ? "Enter branch ID manually" : "Select a branch"} />
          </SelectTrigger>
          <SelectContent>
            {branches.length > 0 ? (
              branches.map((branch) => (
                <SelectItem key={branch.branch_id} value={String(branch.branch_id)}>
                  {branch.branch_name} (ID: {branch.branch_id})
                </SelectItem>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-muted-foreground">
                No branches available, enter ID manually
              </div>
            )}
          </SelectContent>
        </Select>
        <Input
          id="branch_id"
          {...register("branch_id")}
          onChange={handleBranchIdChange}
          placeholder="1"
          className="glass mt-2"
        />
        {errors.branch_id && (
          <p className="text-sm text-destructive">{errors.branch_id.message}</p>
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
          Create Loan
        </Button>
      </motion.div>
    </form>
  );
};