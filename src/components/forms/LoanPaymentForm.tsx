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

interface LoanPaymentFormData {
  loan_id: string; // Positive integer
  amount_paid: number; // >0, DECIMAL(15,2)
}

interface Loan {
  loan_id: string;
  account_number: string;
  amount: number;
  loan_value_to_pay: number; // From ACCOUNTS
}

interface LoanPaymentFormProps {
  onSubmit: (data: LoanPaymentFormData) => void;
  onCancel: () => void;
}

const loanPaymentFormSchema = z.object({
  loan_id: z
    .string()
    .min(1, "Loan ID is required")
    .regex(/^\d+$/, "Loan ID must be a positive integer"),
  amount_paid: z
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

export const LoanPaymentForm = ({ onSubmit, onCancel }: LoanPaymentFormProps) => {
  const [loans, setLoans] = useState<Loan[]>([]);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<LoanPaymentFormData>({
    resolver: zodResolver(loanPaymentFormSchema),
    defaultValues: {
      loan_id: "",
      amount_paid: 0,
    },
    mode: "onChange",
  });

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
        // Join with ACCOUNTS to get loan_value_to_pay
        const enrichedLoans = await Promise.all(
          data.map(async (loan: any) => {
            const accountResponse = await fetch(`http://127.0.0.1:8000/api/get_accounts/?account_number=${loan.account_number}`, {
              headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCookie("csrftoken") || "",
              },
            });
            if (!accountResponse.ok) return null;
            const accountData = await accountResponse.json();
            return {
              ...loan,
              loan_value_to_pay: accountData[0]?.loan_value_to_pay || 0,
            };
          })
        );
        setLoans(enrichedLoans.filter((loan): loan is Loan => loan !== null));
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

  const selectedLoan = watch("loan_id");

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    setValue("amount_paid", isNaN(value) ? 0 : value, { shouldValidate: true });
  };

  const onFormSubmit = (data: LoanPaymentFormData) => {
    const selectedLoanData = loans.find((loan) => loan.loan_id === data.loan_id);
    if (selectedLoanData && data.amount_paid > selectedLoanData.loan_value_to_pay) {
      toast({
        title: "Error",
        description: "Payment amount exceeds remaining loan balance",
        variant: "destructive",
      });
      return;
    }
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
        <Label htmlFor="loan_id">Select Loan * (integer)</Label>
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
                  {loan.loan_id} - {loan.account_number} (UGX {loan.loan_value_to_pay.toLocaleString("en-US", { minimumFractionDigits: 2 })})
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
          placeholder="1"
          className="glass mt-2"
          onChange={(e) => setValue("loan_id", e.target.value.replace(/[^0-9]/g, ""), { shouldValidate: true })}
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
        <Label htmlFor="amount_paid">Payment Amount (UGX) * (&gt;0, max 13 digits + 2 decimals)</Label>
        <Input
          id="amount_paid"
          type="number"
          min="0.01"
          step="0.01"
          {...register("amount_paid", { valueAsNumber: true })}
          onChange={handleAmountChange}
          placeholder="0.00"
          className="glass"
        />
        {errors.amount_paid && (
          <p className="text-sm text-destructive">{errors.amount_paid.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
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
          Process Payment
        </Button>
      </motion.div>
    </form>
  );
};