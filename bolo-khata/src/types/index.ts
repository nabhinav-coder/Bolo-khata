export interface Profile {
  id: string;
  shop_name: string | null;
  preferred_language: string;
  created_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  balance?: number;
}

export type TransactionType = 'credit' | 'payment';

export interface Transaction {
  id: string;
  user_id: string;
  customer_id: string;
  transaction_type: TransactionType;
  amount: number;
  description: string;
  created_at: string;
  correction_of?: string | null;
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  speechRecLanguage?: string;
  speechSynthLanguage?: string;
}

export type VoiceCommand = {
  type: 'credit' | 'payment' | 'balance' | 'customer-info' | 'summary' | 'unknown';
  customerName?: string;
  amount?: number;
  customer?: Customer;
  message: string;
  needClarification: boolean;
  clarification?: string;
};

export interface DashboardData {
  totalOutstanding: number;
  todayPayments: number;
  todayCredits: number;
  customerCount: number;
  recentTransactions: Transaction[];
  customersWithDues: Customer[];
}