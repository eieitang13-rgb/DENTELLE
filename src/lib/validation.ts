import type { ProductCategory } from '../types';

export const SCHEMA_LIMITS = {
  skuMin: 2,
  skuMax: 40,
  skuPattern: /^[A-Z0-9\-_]+$/,
  productNameMin: 2,
  productNameMax: 120,
  productDescMin: 5,
  productDescMax: 1200,
  laceDetailMax: 200,
  fabricMax: 160,
  editionTagMax: 40,
  imageUrlMax: 500,
  arrayMax: 8,
  orderItemsMax: 20,
  fullNameMin: 2,
  fullNameMax: 120,
  phoneMin: 8,
  phoneMax: 24,
  phonePattern: /^[0-9+\-\s]+$/,
  addressMin: 5,
  addressMax: 400,
  provinceMin: 2,
  provinceMax: 80,
  postalPattern: /^[0-9]{5}$/,
  emailMax: 160,
  paymentRefMax: 120,
  trackingMax: 80,
  noteMax: 300,
  announcementMax: 160,
  promptPayMax: 40,
  bankNameMax: 80,
  accountNameMax: 120,
  accountNumberMax: 40,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  orderNumberPattern: /^DT-[A-Z0-9\-]+$/,
} as const;

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 100);
  return cleaned || `id_${Date.now()}`;
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > SCHEMA_LIMITS.imageUrlMax) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface ShippingFormInput {
  fullName: string;
  phone: string;
  address: string;
  province: string;
  postalCode: string;
}

export function validateShippingForm(input: ShippingFormInput): string | null {
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const address = input.address.trim();
  const province = input.province.trim();
  const postalCode = input.postalCode.trim();

  if (fullName.length < SCHEMA_LIMITS.fullNameMin || fullName.length > SCHEMA_LIMITS.fullNameMax) {
    return 'กรุณากรอกชื่อ-นามสกุล ให้ครบถ้วน (2-120 ตัวอักษร)';
  }
  if (
    phone.length < SCHEMA_LIMITS.phoneMin ||
    phone.length > SCHEMA_LIMITS.phoneMax ||
    !SCHEMA_LIMITS.phonePattern.test(phone)
  ) {
    return 'กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้อง (ตัวเลข 8-24 หลัก)';
  }
  if (address.length < SCHEMA_LIMITS.addressMin || address.length > SCHEMA_LIMITS.addressMax) {
    return 'กรุณากรอกที่อยู่จัดส่งให้ครบถ้วน';
  }
  if (province.length < SCHEMA_LIMITS.provinceMin || province.length > SCHEMA_LIMITS.provinceMax) {
    return 'กรุณาระบุจังหวัด';
  }
  if (!SCHEMA_LIMITS.postalPattern.test(postalCode)) {
    return 'รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก';
  }
  return null;
}

export interface ProductFormInput {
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
}

export function validateProductForm(input: ProductFormInput): string | null {
  const sku = input.sku.trim().toUpperCase();
  if (
    sku.length < SCHEMA_LIMITS.skuMin ||
    sku.length > SCHEMA_LIMITS.skuMax ||
    !SCHEMA_LIMITS.skuPattern.test(sku)
  ) {
    return 'รหัสสินค้า (SKU) ต้องใช้ตัวอักษรอังกฤษพิมพ์ใหญ่ ตัวเลข หรือ - _ เท่านั้น';
  }
  if (
    input.name.trim().length < SCHEMA_LIMITS.productNameMin ||
    input.name.trim().length > SCHEMA_LIMITS.productNameMax
  ) {
    return 'กรุณากรอกชื่อสินค้า (2-120 ตัวอักษร)';
  }
  if (!Number.isFinite(input.price) || input.price <= 0 || input.price > 500000) {
    return 'ราคาสินค้าต้องมากกว่า 0 บาท';
  }
  if (
    input.description.trim().length < SCHEMA_LIMITS.productDescMin ||
    input.description.trim().length > SCHEMA_LIMITS.productDescMax
  ) {
    return 'กรุณากรอกรายละเอียดสินค้าอย่างน้อย 5 ตัวอักษร';
  }
  if (input.sizes.length === 0 || input.sizes.length > SCHEMA_LIMITS.arrayMax) {
    return 'กรุณาระบุไซส์อย่างน้อย 1 ไซส์ (ไม่เกิน 8 ไซส์)';
  }
  if (input.colors.length === 0 || input.colors.length > SCHEMA_LIMITS.arrayMax) {
    return 'กรุณาระบุสีอย่างน้อย 1 สี (ไม่เกิน 8 สี)';
  }
  if (!isValidImageUrl(input.imageUrl)) {
    return 'URL รูปภาพต้องขึ้นต้นด้วย https:// หรือใช้รูปภาพสตูดิโอของร้าน';
  }
  if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > 100000) {
    return 'จำนวนสต็อกต้องเป็นจำนวนเต็ม 0 ขึ้นไป';
  }
  return null;
}

export function formatTHB(amount: number): string {
  return `฿${Math.round(amount).toLocaleString('th-TH')}`;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `DT-${yy}${mm}${dd}-${rand}`;
}

export function makeCartItemId(productId: string, size: string, color: string): string {
  return sanitizeId(`${productId}_${size}_${color}`);
}
