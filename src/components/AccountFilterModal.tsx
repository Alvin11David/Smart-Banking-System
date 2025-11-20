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

interface AccountFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (filters: {
    minBalance?: number;
    maxBalance?: number;
    status?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => void;
  initialFilters: {
    minBalance?: number;
    maxBalance?: number;
    status?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  };
}

export const AccountFilterModal = ({ isOpen, onClose, onSubmit, initialFilters }: AccountFilterModalProps) => {
  const [filters, setFilters] = useState(initialFilters);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...filters,
      minBalance: filters.minBalance ? Number(filters.minBalance) : undefined,
      maxBalance: filters.maxBalance ? Number(filters.maxBalance) : undefined,
    });
    onClose();
  };

  const handleClear = () => {
    const clearedFilters: {
      minBalance?: number;
      maxBalance?: number;
      status?: string;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = { minBalance: undefined, maxBalance: undefined, status: "", sortBy: "", sortOrder: "asc" };
    setFilters(clearedFilters);
    onSubmit(clearedFilters);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="glass max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="filter-dialog-description">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Filter Accounts
          </DialogTitle>
          <DialogDescription id="filter-dialog-description" className="sr-only">
            Form for filtering accounts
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
              <Label htmlFor="minBalance">Minimum Balance (UGX)</Label>
              <Input
                id="minBalance"
                type="number"
                value={filters.minBalance ?? ""}
                onChange={(e) => setFilters({ ...filters, minBalance: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Enter minimum balance"
                className="glass"
                min="0"
                step="0.01"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-2"
            >
              <Label htmlFor="maxBalance">Maximum Balance (UGX)</Label>
              <Input
                id="maxBalance"
                type="number"
                value={filters.maxBalance ?? ""}
                onChange={(e) => setFilters({ ...filters, maxBalance: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Enter maximum balance"
                className="glass"
                min="0"
                step="0.01"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-2"
            >
              <Label htmlFor="status">Status</Label>
              <Select
                value={filters.status || ""}
                onValueChange={(value) => setFilters({ ...filters, status: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="any">Any</SelectItem>
                </SelectContent>
              </Select>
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
                  <SelectItem value="account_number">Account Number</SelectItem>
                  <SelectItem value="balance">Balance</SelectItem>
                  <SelectItem value="date_opened">Date Opened</SelectItem>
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