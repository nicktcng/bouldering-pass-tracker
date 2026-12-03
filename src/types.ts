export interface BoulderingPass {
  id: string;
  gymName: string;
  passName: string;
  branches: string[];
  purchaseDate: string; // YYYY-MM-DD
  expiryDate: string;   // YYYY-MM-DD
  totalUses: number;
  remainingUses: number;
  purchasePrice: number;
  archived: boolean;
  createdAt: string;
}

export interface CheckInLog {
  id: string;
  passId: string;
  gymName: string;
  passName: string;
  branch?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  count?: number; // Defaults to 1 when omitted
  unitPrice: number;
  createdAt: string;
}

export interface AppData {
  passes: BoulderingPass[];
  logs: CheckInLog[];
  darkMode: boolean;
}
