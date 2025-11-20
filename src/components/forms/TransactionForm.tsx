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

export interface TransactionFormData {
  account_number: string; // Exactly 11 digits
  type: string; // 'deposit' or 'withdraw'
  amount: number; // >0, DECIMAL(15,2)
}

interface Account {
  account_number: string;
}

interface TransactionFormProps {
  onSubmit: (data: TransactionFormData) => void;
  onCancel: () => void;
}

const transactionFormSchema = z.object({
  account_number: z
    .string()
    .min(1, "Account number is required")
    .length(11, "Account number must be exactly 11 digits")
    .regex(/^\d{11}$/, "Account number must be numeric"),
  type: z.enum(["deposit", "withdraw"], {
    errorMap: () => ({ message: "Type must be 'deposit' or 'withdraw'" }),
  }),
  amount: z
    .number({ invalid_type_error: "Amount must be a number" })
    .positive("Amount must be greater than 0")
    .max(9999999999999.99, "Amount exceeds maximum value (15 digits, 2 decimals)"),
});

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export const TransactionForm = ({ onSubmit, onCancel }: TransactionFormProps) => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      account_number: "",
      type: "deposit",
      amount: 0,
    },
    mode: "onChange",
  });

  const selectedAccount = watch("account_number");
  const selectedType = watch("type");

  useEffect(() => {
    const fetchAccounts = async () => {
      setIsLoadingAccounts(true);
      try {
        console.log("Fetching from: http://127.0.0.1:8000/api/get_accounts/");
        const response = await fetch("http://127.0.0.1:8000/api/get_accounts/", {
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") || "",
          },
        });
        if (!response.ok) {
          console.error("API response not OK:", response.status, response.statusText);
          throw new Error(`Failed to fetch accounts: ${response.statusText}`);
        }
        const data = await response.json();
        console.log("Fetched accounts:", data);
        if (!Array.isArray(data)) {
          console.error("Expected array, got:", data);
          throw new Error("Invalid response: Expected an array of accounts");
        }
        // Filter accounts to ensure only valid 11-digit numeric account_numbers
        const validAccounts = data.filter((account: Account) =>
          /^\d{11}$/.test(account.account_number)
        );
        setAccounts(validAccounts);
        if (validAccounts.length !== data.length) {
          console.warn("Some accounts filtered out due to invalid account_number format");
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
      } finally {
        setIsLoadingAccounts(false);
      }
    };
    fetchAccounts();
  }, [toast]);

  const handleAccountNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, "").slice(0, 11);
    setValue("account_number", value, { shouldValidate: true });
  };

  const onFormSubmit = (data: TransactionFormData) => {
    console.log("Form data:", data);
    // Validate if entered account number matches any fetched account
    if (accounts.length > 0 && !accounts.some((acc) => acc.account_number === data.account_number)) {
      toast({
        title: "Warning",
        description: "The entered account number does not match any known accounts.",
        variant: "default",
      });
    }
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
          disabled={isLoadingAccounts}
        >
          <SelectTrigger className="glass" aria-label="Select account number">
            <SelectValue
              placeholder={
                isLoadingAccounts
                  ? "Loading accounts..."
                  : accounts.length === 0
                  ? "Enter account number manually"
                  : "Select an account"
              }
            />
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
          aria-invalid={errors.account_number ? "true" : "false"}
          disabled={selectedAccount && accounts.some((acc) => acc.account_number === selectedAccount)}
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
        <Label htmlFor="type">Transaction Type *</Label>
        <Select
          value={selectedType}
          onValueChange={(value) => setValue("type", value, { shouldValidate: true })}
        >
          <SelectTrigger className="glass" aria-label="Select transaction type">
            <SelectValue placeholder="Select transaction type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="deposit">Deposit</SelectItem>
            <SelectItem value="withdraw">Withdraw</SelectItem>
          </SelectContent>
        </Select>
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
        <Label htmlFor="amount">Amount (UGX) * (&gt;0, max 13 digits + 2 decimals)</Label>
        <Input
          id="amount"
          type="number"
          min="0.01"
          step="0.01"
          {...register("amount", { valueAsNumber: true })}
          placeholder="0.00"
          className="glass"
          aria-invalid={errors.amount ? "true" : "false"}
        />
        {errors.amount && (
          <p className="text-sm text-destructive">{errors.amount.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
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
          Process Transaction
        </Button>
      </motion.div>
    </form>
  );
};