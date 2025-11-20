// src/types/user.ts
export type UserRole =
  | "branch_manager"
  | "regional_manager"
  | "head_office_admin"
  | "compliance_officer"
  | "hr"
  | "marketing"
  | "customer_support"
  | "it_admin";

export interface BankUser {
  employee_id: string;
  first_name: string;
  last_name: string;
  position: string;
  branch_id: string;
  branch_name?: string;
  role: UserRole;
  gender: string;
}

export interface DashboardConfig {
  title: string;
  widgets: Array<{
    id: string;
    component: React.FC<any>;
    props?: any;
    gridArea: string;
  }>;
  layout: string; // tailwind grid
}