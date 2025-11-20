import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import InputMask from "react-input-mask";

interface BranchFormData {
  branch_name: string;
  location: string;
  phone_contact: string;
  manager_id: string;
}

interface BranchFormProps {
  initialData?: Partial<BranchFormData> | null;
  onSubmit: (data: BranchFormData) => void;
  onCancel: () => void;
}

export const BranchForm = ({ initialData, onSubmit, onCancel }: BranchFormProps) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BranchFormData>({
    defaultValues: initialData || {},
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-2"
      >
        <Label htmlFor="branch_name">Branch Name *</Label>
        <Input
          id="branch_name"
          {...register("branch_name", { required: "Branch name is required" })}
          placeholder="Enter branch name"
          className="glass"
        />
        {errors.branch_name && (
          <p className="text-sm text-destructive">{errors.branch_name.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <Label htmlFor="location">Location *</Label>
        <Input
          id="location"
          {...register("location", { required: "Location is required" })}
          placeholder="Enter location"
          className="glass"
        />
        {errors.location && (
          <p className="text-sm text-destructive">{errors.location.message}</p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="space-y-2"
      >
        <Label htmlFor="phone_contact">Phone Contact *</Label>
        <InputMask
          mask="+256 999 999 999"
          {...register("phone_contact", {
            required: "Phone contact is required",
            pattern: {
              value: /^\+256 \d{3} \d{3} \d{3}$/,
              message: "Invalid phone format",
            },
          })}
        >
          {(inputProps: any) => (
            <Input
              {...inputProps}
              id="phone_contact"
              placeholder="+256 XXX XXX XXX"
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
        transition={{ delay: 0.4 }}
        className="space-y-2"
      >
        <Label htmlFor="manager_id">Manager ID *</Label>
        <Input
          id="manager_id"
          {...register("manager_id", { required: "Manager ID is required" })}
          placeholder="Enter manager ID"
          className="glass"
        />
        {errors.manager_id && (
          <p className="text-sm text-destructive">{errors.manager_id.message}</p>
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
        >
          {initialData ? "Update" : "Create"} Branch
        </Button>
      </motion.div>
    </form>
  );
};
