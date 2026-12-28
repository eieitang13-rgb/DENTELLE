export type ProductCategory = 'outerwear' | 'tops' | 'bottoms' | 'skirts';

export type PaymentMethod = 'promptpay' | 'bank_transfer' | 'card' | 'cod';
export type PaymentStatus = 'pending' | 'submitted' | 'paid' | 'refunded';
export type OrderStatus =
  | 'pending_payment'
  | 'verifying'
  | 'preparing'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  compareAtPrice?: number;
  description: string;
  laceDetail?: string;
  fabric?: string;
  sizes: string[];
  colors: string[];
  imageUrl: string;
  stock: number;
  editionTag?: string;
  isActive: boolean;
  isFeatured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  objectPosition?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  profileCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  province: string;
  postalCode: string;
  updatedAt?: unknown;
}

export interface CartItem {
  id: string;
  uid?: string;
  productId: string;
  sku: string;
  name: string;
  price: number;
  size: string;
  color: string;
  imageUrl: string;
  quantity: number;
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  status: OrderStatus;
  trackingNumber?: string;
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StorePublicSettings {
  freeShippingThreshold: number;
  standardShippingFee: number;
  announcement: string;
  updatedAt?: unknown;
}

export interface StorePaymentSettings {
  promptPayId: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  updatedAt?: unknown;
}

export type ActivePage = 'home' | 'shop' | 'story' | 'orders' | 'checkout' | 'admin';

export const CATEGORY_LABELS: Record<'all' | ProductCategory, string> = {
  all: 'ทั้งหมด',
  outerwear: 'แจ็คเก็ต & ฮู้ดดี้',
  tops: 'เสื้อยืด & ท็อป',
  bottoms: 'กางเกงคาร์โก้',
  skirts: 'กระโปรงเดนิม',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'รอชำระเงิน',
  verifying: 'รอตรวจสอบยอด',
  preparing: 'กำลังเตรียมจัดส่ง',
  shipped: 'จัดส่งแล้ว',
  completed: 'สำเร็จแล้ว',
  cancelled: 'ยกเลิก',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'ยังไม่ชำระ',
  submitted: 'แจ้งชำระแล้ว',
  paid: 'ชำระแล้ว',
  refunded: 'คืนเงินแล้ว',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  promptpay: 'พร้อมเพย์ QR',
  bank_transfer: 'โอนเงินผ่านธนาคาร',
  card: 'บัตรเครดิต / เดบิต',
  cod: 'เก็บเงินปลายทาง (COD)',
};

export const BOOTSTRAPPED_ADMIN_EMAIL = 'eieitang13@gmail.com';
