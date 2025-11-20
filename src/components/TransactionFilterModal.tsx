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

interface TransactionFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (filters: {
    minAmount?: number;
    maxAmount?: number;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => void;
  initialFilters: {
    minAmount?: number;
    maxAmount?: number;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  };
}

export const TransactionFilterModal = ({ isOpen, onClose, onSubmit, initialFilters }: TransactionFilterModalProps) => {
  const [filters, setFilters] = useState(initialFilters);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...filters,
      minAmount: filters.minAmount ? Number(filters.minAmount) : undefined,
      maxAmount: filters.maxAmount ? Number(filters.maxAmount) : undefined,
    });
    onClose();
  };

  const handleClear = () => {
    const clearedFilters: {
      minAmount?: number;
      maxAmount?: number;
      type?: string;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = { minAmount: undefined, maxAmount: undefined, type: "", sortBy: "", sortOrder: "asc" };
    setFilters(clearedFilters);
    onSubmit(clearedFilters);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="glass max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="filter-dialog-description">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Filter Transactions
          </DialogTitle>
          <DialogDescription id="filter-dialog-description" className="sr-only">
            Form for filtering transactions
          </DialogDescription>
        </DialogHeader>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3 }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="minAmount">Minimum Amount (UGX)</Label>
              <Input
                id="minAmount"
                type="number"
                value={filters.minAmount ?? ""}
                onChange={(e) => setFilters({ ...filters, minAmount: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Enter minimum amount"
                className="glass"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <Label htmlFor="maxAmount">Maximum Amount (UGX)</Label>
              <Input
                id="maxAmount"
                type="number"
                value={filters.maxAmount ?? ""}
                onChange={(e) => setFilters({ ...filters, maxAmount: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Enter maximum amount"
                className="glass"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <Label htmlFor="type">Transaction Type</Label>
              <Select
                value={filters.type || ""}
                onValueChange={(value) => setFilters({ ...filters, type: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select transaction type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deposit">Deposit</SelectItem>
                  <SelectItem value="withdraw">Withdraw</SelectItem>
                  <SelectItem value="any">Any</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="sortBy">Sort By</Label>
              <Select
                value={filters.sortBy || ""}
                onValueChange={(value) => setFilters({ ...filters, sortBy: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select field to sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="transaction_id">Transaction ID</SelectItem>
                  <SelectItem value="amount">Amount</SelectItem>
                  <SelectItem value="date_of_transaction">Date</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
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
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClear} className="glass">
                Clear Filters
              </Button>
              <Button type="submit" className="bg-gradient-to-r from-primary to-accent">
                Apply Filters
              </Button>
            </div>
          </form>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};