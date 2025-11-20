import { useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: any) => void;
  onSubmit: (filters: {
    customer_id?: string;
    gender?: string;
    branch_id?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => void;
  initialFilters: {
    customer_id?: string;
    gender?: string;
    branch_id?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  };
}

export const CustomerFilterModal = ({ isOpen, onClose, onSubmit, initialFilters }: FilterModalProps) => {
  const [filters, setFilters] = useState(initialFilters);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(filters);
    onClose();
  };

  const handleClear = () => {
    const clearedFilters: {
      customer_id?: string;
      gender?: string;
      branch_id?: string;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = { customer_id: "", gender: "", branch_id: "", sortBy: "", sortOrder: "asc" };
    setFilters(clearedFilters);
    onSubmit(clearedFilters);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="glass max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="filter-dialog-description">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Filter Customers
          </DialogTitle>
          <DialogDescription id="filter-dialog-description" className="sr-only">
            Form for filtering customers
          </DialogDescription>
        </DialogHeader>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3 }}
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="space-y-2"
            >
              <Label htmlFor="customer_id">Customer ID</Label>
              <Input
                id="customer_id"
                type="number"
                value={filters.customer_id || ""}
                onChange={(e) => setFilters({ ...filters, customer_id: e.target.value })}
                placeholder="Enter customer ID"
                className="glass"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-2"
            >
              <Label htmlFor="gender">Gender</Label>
              <Select
                value={filters.gender || ""}
                onValueChange={(value) => setFilters({ ...filters, gender: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="M">Male</SelectItem>
                  <SelectItem value="F">Female</SelectItem>
                  <SelectItem value="any">Any</SelectItem>
                </SelectContent>
              </Select>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-2"
            >
              <Label htmlFor="branch_id">Branch ID</Label>
              <Input
                id="branch_id"
                type="number"
                value={filters.branch_id || ""}
                onChange={(e) => setFilters({ ...filters, branch_id: e.target.value })}
                placeholder="Enter Branch ID"
                className="glass"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="space-y-2"
            >
              <Label htmlFor="sortBy">Sort By</Label>
              <Select
                value={filters.sortBy || ""}
                onValueChange={(value) => setFilters({ ...filters, sortBy: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select field to sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer_id">Customer ID</SelectItem>
                  <SelectItem value="Gender">Gender</SelectItem>
                  <SelectItem value="branch_id">Branch ID</SelectItem>
                </SelectContent>
              </Select>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="space-y-2"
            >
              <Label htmlFor="sortOrder">Sort Order</Label>
              <Select
                value={filters.sortOrder || "asc"}
                onValueChange={(value: "asc" | "desc") => setFilters({ ...filters, sortOrder: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select sort order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">Ascending</SelectItem>
                  <SelectItem value="desc">Descending</SelectItem>
                </SelectContent>
              </Select>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
              className="flex gap-4 pt-4"
            >
              <Button type="button" variant="outline" onClick={handleClear} className="flex-1 glass">
                Clear Filters
              </Button>
              <Button type="submit" className="flex-1 bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg transition-shadow">
                Apply Filters
              </Button>
            </motion.div>
          </form>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};