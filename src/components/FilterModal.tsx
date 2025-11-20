import { ReactNode } from "react";
import { motion } from "framer-motion";
import { X, Filter } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import React from "react";

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (filters: {
    branch_id?: string;
    branch_name?: string;
    location?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) => void;
  initialFilters: {
    branch_id?: string;
    branch_name?: string;
    location?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  };
}

export const FilterModal = ({ isOpen, onClose, onSubmit, initialFilters }: FilterModalProps) => {
  const [filters, setFilters] = React.useState(initialFilters);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(filters);
    onClose();
  };

  const handleClear = () => {
    const clearedFilters: {
      branch_id?: string;
      branch_name?: string;
      location?: string;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = { branch_id: "", branch_name: "", location: "", sortBy: "", sortOrder: "asc" };
    setFilters(clearedFilters);
    onSubmit(clearedFilters);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="glass max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="filter-dialog-description">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Filter Branches
          </DialogTitle>
          <DialogDescription id="filter-dialog-description" className="sr-only">
            Form for filtering branches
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
              <Label htmlFor="branch_id">Branch ID</Label>
              <Input
                id="branch_id"
                value={filters.branch_id || ""}
                onChange={(e) => setFilters({ ...filters, branch_id: e.target.value })}
                placeholder="Enter Branch ID"
              />
            </div>
            <div>
              <Label htmlFor="branch_name">Branch Name</Label>
              <Input
                id="branch_name"
                value={filters.branch_name || ""}
                onChange={(e) => setFilters({ ...filters, branch_name: e.target.value })}
                placeholder="Enter Branch Name"
              />
            </div>
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={filters.location || ""}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                placeholder="Enter Location"
              />
            </div>
            <div>
              <Label htmlFor="sortBy">Sort By</Label>
              <Select
                value={filters.sortBy || ""}
                onValueChange={(value) => setFilters({ ...filters, sortBy: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select field to sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="branch_id">Branch ID</SelectItem>
                  <SelectItem value="branch_name">Branch Name</SelectItem>
                  <SelectItem value="location">Location</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="sortOrder">Sort Order</Label>
              <Select
                value={filters.sortOrder || "asc"}
                onValueChange={(value: "asc" | "desc") => setFilters({ ...filters, sortOrder: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select sort order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">Ascending</SelectItem>
                  <SelectItem value="desc">Descending</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClear}>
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