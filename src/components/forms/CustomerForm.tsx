import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import InputMask from "react-input-mask";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface CustomerFormData {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone_contact: string;
  NIN_number: string;
  branch_id: string;
  Gender: string;
}

interface Branch {
  branch_id: number;
  name: string;
}

interface CustomerFormProps {
  initialData?: Partial<CustomerFormData> | null;
  onSubmit: (data: CustomerFormData) => void;
  onCancel: () => void;
}

const customerFormSchema = z.object({
  first_name: z
    .string()
    .min(1, "First name is required")
    .max(50, "First name must be 50 characters or less"),
  last_name: z
    .string()
    .min(1, "Last name is required")
    .max(50, "Last name must be 50 characters or less"),
  date_of_birth: z
    .string()
    .min(1, "Date of birth is required")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format"),
  phone_contact: z
    .string()
    .min(1, "Phone contact is required")
    .max(13, "Phone contact must be 13 characters or less")
    .regex(/^\+256\d{9}$/, "Phone contact must be in format +256XXXXXXXXX"),
  NIN_number: z
    .string()
    .min(1, "NIN number is required")
    .length(14, "NIN number must be exactly 14 characters")
    .regex(/^[A-Z]{2}\d{12}$/, "NIN number must be 2 letters followed by 12 digits (e.g., CF123456789012)"),
  branch_id: z
    .string()
    .min(1, "Branch ID is required")
    .regex(/^\d+$/, "Branch ID must be a positive integer"),
  Gender: z.enum(["F", "M"], {
    errorMap: () => ({ message: "Gender must be 'F' or 'M'" }),
  }),
});

function getCookie(name: string) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
  return null;
}

export const CustomerForm = ({ initialData, onSubmit, onCancel }: CustomerFormProps) => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: initialData || {
      first_name: "",
      last_name: "",
      date_of_birth: "",
      phone_contact: "",
      NIN_number: "",
      branch_id: "",
      Gender: "",
    },
  });

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        console.log("Fetching branches from: http://127.0.0.1:8000/api/get_branches/");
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
        console.log("Fetched branches data:", data);
        const branchesList = Array.isArray(data) ? data : data.branches || data.data || data.results || [];
        if (!Array.isArray(branchesList)) {
          console.error("Expected array, got:", branchesList);
          throw new Error("Invalid response: Expected an array of branches");
        }
        setBranches(branchesList);
      } catch (error) {
        console.error("Error fetching branches:", error);
        setBranches([]);
        toast({
          title: "Error",
          description: "Failed to load branches. Please select a branch manually or try again later.",
          variant: "destructive",
        });
      }
    };
    fetchBranches();
  }, [toast]);

  const selectedGender = watch("Gender");

  const onFormSubmit = (data: CustomerFormData) => {
    console.log("Form data:", data);
    const normalizedData = {
      ...data,
      phone_contact: data.phone_contact.trim(),
      NIN_number: data.NIN_number.toUpperCase(),
    };
    console.log("Normalized data:", normalizedData);
    onSubmit(normalizedData);
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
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
            {...register("first_name")}
            placeholder="Enter first name (max 50 characters)"
            className="glass"
            maxLength={50}
          />
          {errors.first_name && (
            <p className="text-sm text-destructive">{errors.first_name.message}</p>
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
            {...register("last_name")}
            placeholder="Enter last name (max 50 characters)"
            className="glass"
            maxLength={50}
          />
          {errors.last_name && (
            <p className="text-sm text-destructive">{errors.last_name.message}</p>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <Label htmlFor="date_of_birth">Date of Birth *</Label>
        <Input
          id="date_of_birth"
          type="date"
          {...register("date_of_birth")}
          className="glass"
        />
        {errors.date_of_birth && (
          <p className="text-sm text-destructive">{errors.date_of_birth.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="space-y-2"
      >
        <Label htmlFor="phone_contact">Phone Contact *</Label>
        <InputMask
          mask="+256999999999"
          {...register("phone_contact")}
          maskChar=""
        >
          {(inputProps: any) => (
            <Input
              {...inputProps}
              id="phone_contact"
              placeholder="+256123456789"
              className="glass"
            />
          )}
        </InputMask>
        {errors.phone_contact && (
          <p className="text-sm text-destructive">{errors.phone_contact.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="space-y-2"
      >
        <Label htmlFor="NIN_number">NIN Number *</Label>
        <InputMask
          mask="aa999999999999"
          {...register("NIN_number", {
            setValueAs: (value: string) => value.toUpperCase(),
          })}
          maskChar=""
        >
          {(inputProps: any) => (
            <Input
              {...inputProps}
              id="NIN_number"
              placeholder="CF123456789012"
              className="glass"
            />
          )}
        </InputMask>
        {errors.NIN_number && (
          <p className="text-sm text-destructive">{errors.NIN_number.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="space-y-2"
      >
        <Label htmlFor="branch_id">Branch *</Label>
        <Select
          onValueChange={(value) => setValue("branch_id", value, { shouldValidate: true })}
          defaultValue={watch("branch_id") || ""}
          disabled={branches.length === 0}
        >
          <SelectTrigger className="glass">
            <SelectValue placeholder={branches.length === 0 ? "No branches available" : "Select a branch"} />
          </SelectTrigger>
          <SelectContent>
            {branches.length > 0 ? (
              branches.map((branch) => (
                <SelectItem key={branch.branch_id} value={String(branch.branch_id)}>
                  {branch.name} (ID: {branch.branch_id})
                </SelectItem>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-muted-foreground">
                No branches available
              </div>
            )}
          </SelectContent>
        </Select>
        {errors.branch_id && (
          <p className="text-sm text-destructive">{errors.branch_id.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="space-y-2"
      >
        <Label>Gender *</Label>
        <RadioGroup
          onValueChange={(value) => setValue("Gender", value, { shouldValidate: true })}
          value={watch("Gender") || ""}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="M" id="male" />
            <Label htmlFor="male">Male</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="F" id="female" />
            <Label htmlFor="female">Female</Label>
          </div>
        </RadioGroup>
        {errors.Gender && (
          <p className="text-sm text-destructive">{errors.Gender.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="flex gap-4 pt-4"
      >
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 glass">
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-1 bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg transition-shadow"
        >
          {initialData ? "Update" : "Create"} Customer
        </Button>
      </motion.div>
    </form>
  );
};