export type Loan = {
  id: string;
  full_name: string;
  phone: string;
  contract_code: string;
  status: string;
  total_loan: number;
  pay_amount: number;
  due_date: string;
  loan_term: string;
  bank_code: string;
  bank_name: string;
  account_no: string;
  account_name: string;
  transfer_note: string;
  qr_mode: "auto" | "custom";
  version: number;
};

export type LoanInput = Omit<Loan, "id" | "version">;
export type LoanSummary = Pick<Loan, "id" | "contract_code" | "full_name" | "phone" | "status" | "pay_amount">;

export type BankAccount = {
  id: string;
  label: string;
  bank_code: string;
  bank_name: string;
  account_no: string;
  account_name: string;
  is_default: boolean;
};

export type BankAccountInput = Omit<BankAccount, "id">;
type BankAccountRow = BankAccount & { created_at: string };

type LoanRow = Loan & { qr_image: string | null; created_at: string; updated_at: string };
type LoanWrite = LoanInput & { qr_image?: string | null };

export type Database = {
  public: {
    Tables: {
      loans: {
        Row: LoanRow;
        Insert: LoanWrite;
        Update: Partial<LoanWrite>;
        Relationships: [];
      };
      bank_accounts: {
        Row: BankAccountRow;
        Insert: BankAccountInput;
        Update: Partial<BankAccountInput>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      is_staff: { Args: Record<never, never>; Returns: boolean };
      admin_dashboard_stats: {
        Args: Record<never, never>;
        Returns: {
          total_count: number;
          total_due_amount: number;
          urgent_count: number;
          bank_count: number;
        }[];
      };
      admin_loan_page: {
        Args: { keyword: string; status_filter: string; page_no: number };
        Returns: (LoanSummary & { match_count: number })[];
      };
      search_loans: { Args: { search_text: string; start_at: number }; Returns: LoanSummary[] };
      lookup_customer: {
        Args: { p_phone: string; p_loan: string | null; p_key: string; p_bucket: string };
        Returns: string;
      };
      read_customer_loans: {
        Args: { p_phone: string; p_loan: string | null; p_key: string; p_start: number };
        Returns: LoanRow[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
