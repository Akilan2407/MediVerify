export interface User {
  user_id: string;
  email: string;
  user_type: 'patient' | 'hospital' | 'insurer' | 'admin';
  full_name: string;
  is_verified?: boolean;
}

export interface BillItem {
  id?: number;
  bill_id?: string;
  bill_category: string;
  bill_item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  price_deviation: number;
  is_validated: boolean;
}

export interface Claim {
  claim_id: string;
  claim_number: string;
  patient_id: string;
  patient_name?: string;
  hospital_id: string;
  hospital_name?: string;
  total_amount: number;
  claim_status: 'pending' | 'approved' | 'rejected' | 'fraud_detected';
  fraud_score: number;
  fraud_risk_level: 'low' | 'medium' | 'high' | 'critical';
  ai_verification_result: string;
  blockchain_tx_hash: string | null;
  blockchain_verified: boolean;
  created_at: string;
  items?: BillItem[];
}

export interface PricingItem {
  id: number;
  bill_category: string;
  bill_item_name: string;
  standard_price: number;
}

export interface HospitalPerformanceRow {
  hospital_id: string;
  hospital_name: string;
  total_claims: number;
  approved_claims: number;
  rejected_claims: number;
  fraud_claims: number;
  avg_fraud_score: number;
}

export interface AuditEvent {
  id: number;
  action: string;
  status: string;
  bill_hash: string | null;
  block_index: number | null;
  actor: string | null;
  detail: string | null;
  created_at: string;
}
