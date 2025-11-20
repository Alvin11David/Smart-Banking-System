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

interface CollateralFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (filters: {
    minValue?: number;
    maxValue?: number;
    status?: string;
    loanStatus?: string;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => void;
  initialFilters: {
    minValue?: number;
    maxValue?: number;
    status?: string;
    loanStatus?: string;
    type?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  };
}

export const CollateralFilterModal = ({ isOpen, onClose, onSubmit, initialFilters }: CollateralFilterModalProps) => {
  const [filters, setFilters] = useState(initialFilters);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...filters,
      minValue: filters.minValue ? Number(filters.minValue) : undefined,
      maxValue: filters.maxValue ? Number(filters.maxValue) : undefined,
    });
    onClose();
  };

  const handleClear = () => {
    const clearedFilters: {
      minValue?: number;
      maxValue?: number;
      status?: string;
      loanStatus?: string;
      type?: string;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = { minValue: undefined, maxValue: undefined, status: "", loanStatus: "", type: "", sortBy: "", sortOrder: "asc" };
    setFilters(clearedFilters);
    onSubmit(clearedFilters);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="glass max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="filter-dialog-description">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Filter Collaterals
          </DialogTitle>
          <DialogDescription id="filter-dialog-description" className="sr-only">
            Form for filtering collaterals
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
              <Label htmlFor="minValue">Minimum Value (UGX)</Label>
              <Input
                id="minValue"
                type="number"
                value={filters.minValue ?? ""}
                onChange={(e) => setFilters({ ...filters, minValue: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Enter minimum value"
                className="glass"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <Label htmlFor="maxValue">Maximum Value (UGX)</Label>
              <Input
                id="maxValue"
                type="number"
                value={filters.maxValue ?? ""}
                onChange={(e) => setFilters({ ...filters, maxValue: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Enter maximum value"
                className="glass"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <Label htmlFor="status">Status</Label>
              <Select
                value={filters.status || ""}
                onValueChange={(value) => setFilters({ ...filters, status: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Good">Good</SelectItem>
                  <SelectItem value="Fair">Fair</SelectItem>
                  <SelectItem value="Needs Repair">Needs Repair</SelectItem>
                  <SelectItem value="any">Any</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="loanStatus">Loan Status</Label>
              <Select
                value={filters.loanStatus || ""}
                onValueChange={(value) => setFilters({ ...filters, loanStatus: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select loan status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="settled">Settled</SelectItem>
                  <SelectItem value="unsettled">Unsettled</SelectItem>
                  <SelectItem value="any">Any</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="type">Type</Label>
              <Select
                value={filters.type || ""}
                onValueChange={(value) => setFilters({ ...filters, type: value })}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Select collateral type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="property">Property</SelectItem>
                  <SelectItem value="vehicle">Vehicle</SelectItem>
                  <SelectItem value="equipment">Equipment</SelectItem>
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
                  <SelectItem value="collateral_id">Collateral ID</SelectItem>
                  <SelectItem value="value">Value</SelectItem>
                  <SelectItem value="loan_id">Loan ID</SelectItem>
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