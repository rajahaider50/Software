export interface AuthUser {
  id: number;
  username: string;
  full_name: string;
  role: 'Admin' | 'Operator';
  must_change_password?: number;
}

export interface LabSigner {
  name: string;
  title: string;
}

export interface LabSettings {
  id: number;
  lab_name: string;
  tagline: string;
  address: string;
  phone: string;
  logo_path: string;
  footer_note: string;
  show_header: number;
  top_margin_mm: number;
  signers_json: string;
  signers: LabSigner[];
  monthly_target: number;
  visual_effects: 'Full' | 'Light' | 'Off';
  sound_enabled: number;
  active_license_key: string;
}

export interface Doctor {
  id: number;
  name: string;
  specialty: string;
  phone: string;
  qualification: string;
  clinic_name: string;
  city: string;
  email: string;
  pmdc_no: string;
  commission_pct: number;
  status: string;
  notes: string;
  referral_count?: number;
  total_billed?: number;
  commission_earned?: number;
}

export interface TestParameter {
  id?: number;
  test_id?: number;
  param_name: string;
  unit: string;
  normal_range: string;
  min_val: number | string | null;
  max_val: number | string | null;
  sort_order?: number;
}

export interface TestCatalogItem {
  id: number;
  test_code: string;
  test_name: string;
  category: string;
  fee: number;
  layout_type: string;
  default_note: string;
  parameters: TestParameter[];
}

export interface LabOrder {
  id: number;
  lab_no: string;
  patient_name: string;
  age_text: string;
  gender: string;
  phone: string;
  ref_by: string;
  specimen: string;
  collection_date: string;
  reporting_date: string;
  total_fee: number;
  discount: number;
  paid_amount: number;
  status: 'Pending' | 'Completed';
  created_by: string;
  created_at: string;
}

export interface OrderResultRow {
  id: number;
  order_id: number;
  test_id: number;
  test_name: string;
  layout_type: string;
  test_note: string;
  param_name: string;
  result_value: string;
  unit: string;
  normal_range: string;
  flag: '' | 'HIGH' | 'LOW' | 'ABNORMAL' | 'NORMAL';
  sort_order: number;
  min_val: number | null;
  max_val: number | null;
}

export interface PatientSummary {
  patient_name: string;
  phone: string;
  age_text: string;
  gender: string;
  visits: number;
  last_visit: string;
  latest_lab_no: string;
  latest_order_id: number;
  ref_by: string;
  total_billed: number;
  total_paid: number;
  pending_due: number;
  orders: LabOrder[];
}

export interface LicenseKeyRecord {
  id: number;
  license_key: string;
  label: string;
  days_valid: number;
  expires_at: string;
  is_active: number;
  created_by: string;
  created_at: string;
  computed_status: 'Active' | 'Disabled' | 'Expired';
}

export interface LicenseStatus {
  activated: boolean;
  key: string;
  message: string;
  total_keys: number;
}

export interface StaffUser {
  id: number;
  username: string;
  full_name: string;
  role: 'Admin' | 'Operator';
  is_active: number;
  must_change_password?: number;
  created_at?: string;
}

export interface NotificationAlert {
  level: 'critical' | 'warning' | 'info';
  page: 'results' | 'patients';
  order_id: number;
  title: string;
  detail: string;
}

export interface GlobalSearchResult {
  orders: LabOrder[];
  doctors: Array<{ id: number; name: string; specialty: string; clinic_name: string; phone: string }>;
  tests: Array<{ id: number; test_code: string; test_name: string; category: string; fee: number }>;
}

export interface ActivityLogItem {
  id: number;
  action_type: string;
  title: string;
  detail: string;
  actor: string;
  created_at: string;
}

export interface DashboardData {
  kpis: {
    totalOrders: number;
    uniquePatients: number;
    completedOrders: number;
    pendingOrders: number;
    deliveredPct: number;
    abnormalFlags: number;
    totalTestsCatalog: number;
    totalDoctors: number;
    activeDoctors: number;
    activeKeys: number;
    grossRevenue: number;
    totalDiscount: number;
    netBilling: number;
    totalCollected: number;
    pendingDue: number;
    monthlyTarget: number;
    targetProgressPct: number;
  };
  revenueTrend: Array<{ date: string; net: number; collected: number; movingAvg: number; orders: number }>;
  categoryBreakdown: Array<{ category: string; test_count: number }>;
  topDoctors: Array<{ name: string; count: number; revenue: number }>;
  topTests: Array<{ test_name: string; order_count: number; category: string; fee: number }>;
  recentOrders: LabOrder[];
  activities: ActivityLogItem[];
  datesWithOrders: Record<string, number>;
}
