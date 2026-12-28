import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { DEFAULT_PUBLIC_SETTINGS, FLAGSHIP_PRODUCTS } from '../data/catalog';
import {
  generateOrderNumber,
  makeCartItemId,
  sanitizeId,
  sanitizeText,
  SCHEMA_LIMITS,
  type ProductFormInput,
  type ShippingFormInput,
} from '../lib/validation';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type ActivePage,
  type CartItem,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
  type StorePaymentSettings,
  type StorePublicSettings,
  type UserPrivateInfo,
  type UserProfile,
} from '../types';

const GUEST_CART_KEY = 'dentelle_guest_cart_v1';

interface StoreContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  userProfile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  products: Product[];
  catalogLoading: boolean;
  usingFallbackCatalog: boolean;
  publicSettings: StorePublicSettings;
  paymentSettings: StorePaymentSettings | null;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  shippingFee: number;
  cartTotal: number;
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  authModalIntent: 'login' | 'checkout';
  openAuthModal: (intent?: 'login' | 'checkout') => void;
  closeAuthModal: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  saveShippingProfile: (input: ShippingFormInput) => Promise<void>;
  addToCart: (product: Product, size: string, color: string, quantity?: number) => Promise<void>;
  updateCartQty: (itemId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  createOrder: (params: {
    paymentMethod: PaymentMethod;
    paymentRef?: string;
    note?: string;
    shippingOverride?: ShippingFormInput;
  }) => Promise<Order>;
  refreshCatalog: () => Promise<void>;
  fetchMyOrders: () => Promise<Order[]>;
  cancelMyOrder: (orderId: string) => Promise<void>;
  submitOrderPaymentRef: (orderId: string, paymentRef: string) => Promise<void>;
  fetchAllOrdersAdmin: () => Promise<Order[]>;
  updateOrderAdmin: (
    orderId: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus; trackingNumber?: string }
  ) => Promise<void>;
  saveProductAdmin: (input: ProductFormInput, existingId?: string, isActive?: boolean, isFeatured?: boolean) => Promise<void>;
  toggleProductActiveAdmin: (product: Product) => Promise<void>;
  deleteProductAdmin: (productId: string) => Promise<void>;
  seedFlagshipProductsAdmin: () => Promise<number>;
  savePublicSettingsAdmin: (settings: Omit<StorePublicSettings, 'updatedAt'>) => Promise<void>;
  savePaymentSettingsAdmin: (settings: Omit<StorePaymentSettings, 'updatedAt'>) => Promise<void>;
  loadPaymentSettings: () => Promise<StorePaymentSettings | null>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readGuestCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, SCHEMA_LIMITS.orderItemsMax);
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]): void {
  try {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function sortOrdersDesc(list: Order[]): Order[] {
  return [...list].sort((a, b) => {
    const ta =
      a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt
        ? (a.createdAt as { toMillis: () => number }).toMillis()
        : 0;
    const tb =
      b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt
        ? (b.createdAt as { toMillis: () => number }).toMillis()
        : 0;
    return tb - ta;
  });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);

  const [products, setProducts] = useState<Product[]>(FLAGSHIP_PRODUCTS);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [usingFallbackCatalog, setUsingFallbackCatalog] = useState(true);

  const [publicSettings, setPublicSettings] = useState<StorePublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [paymentSettings, setPaymentSettings] = useState<StorePaymentSettings | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => readGuestCart());
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalIntent, setAuthModalIntent] = useState<'login' | 'checkout'>('login');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const q = query(collection(db, 'products'), limit(50));
      const snap = await getDocs(q);
      if (snap.empty) {
        setProducts(FLAGSHIP_PRODUCTS);
        setUsingFallbackCatalog(true);
      } else {
        const loaded: Product[] = snap.docs.map((d) => {
          const data = d.data() as Omit<Product, 'id'>;
          return {
            ...data,
            id: d.id,
          };
        });
        loaded.sort((a, b) => a.sku.localeCompare(b.sku));
        setProducts(loaded);
        setUsingFallbackCatalog(false);
      }
    } catch (error) {
      console.error('Catalog read failed, showing curated catalog:', error);
      setProducts(FLAGSHIP_PRODUCTS);
      setUsingFallbackCatalog(true);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadPublicSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'storeSettings', 'public'));
      if (snap.exists()) {
        setPublicSettings(snap.data() as StorePublicSettings);
      }
    } catch {
      // Keep default public settings if doc does not exist yet
    }
  }, []);

  const loadPaymentSettings = useCallback(async (): Promise<StorePaymentSettings | null> => {
    if (!auth.currentUser) return null;
    try {
      const snap = await getDoc(doc(db, 'storeSettings', 'payment'));
      if (snap.exists()) {
        const data = snap.data() as StorePaymentSettings;
        setPaymentSettings(data);
        return data;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const loadUserCartAndMergeGuest = useCallback(async (uid: string) => {
    const cartCol = collection(db, 'users', uid, 'cart');
    try {
      const snap = await getDocs(query(cartCol, limit(30)));
      const remoteItems: CartItem[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<CartItem, 'id'>),
        id: d.id,
      }));

      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        const batch = writeBatch(db);
        const mergedMap = new Map<string, CartItem>();
        for (const r of remoteItems) mergedMap.set(r.id, r);

        for (const g of guestItems) {
          const itemId = makeCartItemId(g.productId, g.size, g.color);
          const existing = mergedMap.get(itemId);
          const nextQty = Math.min(20, (existing?.quantity || 0) + g.quantity);
          const itemPayload = {
            uid,
            productId: sanitizeId(g.productId),
            sku: sanitizeText(g.sku || 'DT-ITEM', SCHEMA_LIMITS.skuMax),
            name: sanitizeText(g.name, SCHEMA_LIMITS.productNameMax),
            price: Number(g.price),
            size: sanitizeText(g.size, 20),
            color: sanitizeText(g.color, 40),
            imageUrl: sanitizeText(g.imageUrl, SCHEMA_LIMITS.imageUrlMax),
            quantity: nextQty,
            updatedAt: serverTimestamp(),
          };
          batch.set(doc(db, 'users', uid, 'cart', itemId), itemPayload);
          mergedMap.set(itemId, { ...itemPayload, id: itemId });
        }

        await batch.commit();
        writeGuestCart([]);
        setCart(Array.from(mergedMap.values()));
      } else {
        setCart(remoteItems);
      }
    } catch (error) {
      console.error('Cart sync error:', error);
    }
  }, []);

  const hydrateUserSession = useCallback(
    async (firebaseUser: User) => {
      const uid = firebaseUser.uid;
      const emailLower = (firebaseUser.email || '').toLowerCase();
      let adminFlag =
        firebaseUser.emailVerified && emailLower === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      try {
        const adminSnap = await getDoc(doc(db, 'admins', uid));
        if (adminSnap.exists()) {
          adminFlag = true;
        }
      } catch {
        // Non-admins may not have an admin record
      }
      setIsAdmin(adminFlag);

      try {
        const profileSnap = await getDoc(doc(db, 'users', uid));
        if (profileSnap.exists()) {
          setUserProfile(profileSnap.data() as UserProfile);
        } else {
          const initialProfile = {
            uid,
            displayName: sanitizeText(firebaseUser.displayName || 'สมาชิก DENTELLE', 100),
            profileCompleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', uid), initialProfile);
          setUserProfile(initialProfile);
        }
      } catch (error) {
        console.error('User profile hydration failed:', error);
      }

      try {
        const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
        if (privSnap.exists()) {
          setPrivateInfo(privSnap.data() as UserPrivateInfo);
        } else {
          setPrivateInfo(null);
        }
      } catch {
        setPrivateInfo(null);
      }

      await Promise.all([loadUserCartAndMergeGuest(uid), loadPaymentSettings()]);
    },
    [loadPaymentSettings, loadUserCartAndMergeGuest]
  );

  useEffect(() => {
    void refreshCatalog();
    void loadPublicSettings();
  }, [refreshCatalog, loadPublicSettings]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        void hydrateUserSession(firebaseUser).finally(() => setAuthReady(true));
      } else {
        setIsAdmin(false);
        setUserProfile(null);
        setPrivateInfo(null);
        setPaymentSettings(null);
        setCart(readGuestCart());
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [hydrateUserSession]);

  const openAuthModal = useCallback((intent: 'login' | 'checkout' = 'login') => {
    setAuthModalIntent(intent);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`ยินดีต้อนรับคุณ ${cred.user.displayName || 'สมาชิก'}`);
      return cred.user;
    } catch (error) {
      console.error('Google Sign-In failed:', error);
      showToast('ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง');
      return null;
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setActivePage('home');
    showToast('ออกจากระบบเรียบร้อยแล้ว');
  }, [showToast]);

  const saveShippingProfile = useCallback(
    async (input: ShippingFormInput) => {
      const current = auth.currentUser;
      if (!current) throw new Error('กรุณาเข้าสู่ระบบก่อนบันทึกข้อมูล');
      const uid = current.uid;

      const privatePayload = {
        uid,
        email: sanitizeText(current.email || 'user@dentelle.shop', SCHEMA_LIMITS.emailMax),
        fullName: sanitizeText(input.fullName, SCHEMA_LIMITS.fullNameMax),
        phone: sanitizeText(input.phone, SCHEMA_LIMITS.phoneMax),
        address: sanitizeText(input.address, SCHEMA_LIMITS.addressMax),
        province: sanitizeText(input.province, SCHEMA_LIMITS.provinceMax),
        postalCode: sanitizeText(input.postalCode, 10),
        updatedAt: serverTimestamp(),
      };

      const profilePath = `users/${uid}/private/info`;
      try {
        await setDoc(doc(db, 'users', uid, 'private', 'info'), privatePayload);
        await updateDoc(doc(db, 'users', uid), {
          displayName: sanitizeText(input.fullName, 100),
          profileCompleted: true,
          updatedAt: serverTimestamp(),
        });
        setPrivateInfo(privatePayload);
        setUserProfile((prev) =>
          prev
            ? { ...prev, displayName: input.fullName.trim(), profileCompleted: true }
            : { uid, displayName: input.fullName.trim(), profileCompleted: true }
        );
        showToast('บันทึกข้อมูลสมาชิกและที่อยู่จัดส่งแล้ว');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, profilePath);
      }
    },
    [showToast]
  );

  const addToCart = useCallback(
    async (product: Product, size: string, color: string, quantity = 1) => {
      const itemId = makeCartItemId(product.id, size, color);
      const current = auth.currentUser;
      const existing = cart.find((c) => c.id === itemId);
      const nextQty = Math.min(20, (existing?.quantity || 0) + quantity);

      const newItem: CartItem = {
        id: itemId,
        uid: current?.uid,
        productId: sanitizeId(product.id),
        sku: sanitizeText(product.sku, SCHEMA_LIMITS.skuMax),
        name: sanitizeText(product.name, SCHEMA_LIMITS.productNameMax),
        price: product.price,
        size: sanitizeText(size, 20),
        color: sanitizeText(color, 40),
        imageUrl: sanitizeText(product.imageUrl, SCHEMA_LIMITS.imageUrlMax),
        quantity: nextQty,
      };

      const updatedCart = existing
        ? cart.map((c) => (c.id === itemId ? newItem : c))
        : [...cart, newItem];

      setCart(updatedCart);
      setIsCartOpen(true);
      showToast(`เพิ่ม ${product.name} ลงตะกร้าแล้ว`);

      if (current) {
        const path = `users/${current.uid}/cart/${itemId}`;
        try {
          await setDoc(doc(db, 'users', current.uid, 'cart', itemId), {
            uid: current.uid,
            productId: newItem.productId,
            sku: newItem.sku,
            name: newItem.name,
            price: newItem.price,
            size: newItem.size,
            color: newItem.color,
            imageUrl: newItem.imageUrl,
            quantity: newItem.quantity,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      } else {
        writeGuestCart(updatedCart);
      }
    },
    [cart, showToast]
  );

  const updateCartQty = useCallback(
    async (itemId: string, quantity: number) => {
      if (quantity <= 0) {
        const target = cart.filter((c) => c.id !== itemId);
        setCart(target);
        if (auth.currentUser) {
          const path = `users/${auth.currentUser.uid}/cart/${itemId}`;
          try {
            await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'cart', itemId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, path);
          }
        } else {
          writeGuestCart(target);
        }
        return;
      }

      const clamped = Math.min(20, quantity);
      const next = cart.map((c) => (c.id === itemId ? { ...c, quantity: clamped } : c));
      setCart(next);

      if (auth.currentUser) {
        const path = `users/${auth.currentUser.uid}/cart/${itemId}`;
        try {
          await updateDoc(doc(db, 'users', auth.currentUser.uid, 'cart', itemId), {
            quantity: clamped,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        writeGuestCart(next);
      }
    },
    [cart]
  );

  const removeFromCart = useCallback(
    async (itemId: string) => {
      const next = cart.filter((c) => c.id !== itemId);
      setCart(next);
      if (auth.currentUser) {
        const path = `users/${auth.currentUser.uid}/cart/${itemId}`;
        try {
          await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'cart', itemId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        writeGuestCart(next);
      }
    },
    [cart]
  );

  const clearCart = useCallback(async () => {
    const currentItems = [...cart];
    setCart([]);
    writeGuestCart([]);
    if (auth.currentUser && currentItems.length > 0) {
      const uid = auth.currentUser.uid;
      try {
        const batch = writeBatch(db);
        for (const item of currentItems) {
          batch.delete(doc(db, 'users', uid, 'cart', item.id));
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}/cart`);
      }
    }
  }, [cart]);

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart]
  );
  const shippingFee = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return cartSubtotal >= publicSettings.freeShippingThreshold
      ? 0
      : publicSettings.standardShippingFee;
  }, [cartSubtotal, publicSettings.freeShippingThreshold, publicSettings.standardShippingFee]);
  const cartTotal = cartSubtotal + shippingFee;

  const createOrder = useCallback(
    async (params: {
      paymentMethod: PaymentMethod;
      paymentRef?: string;
      note?: string;
      shippingOverride?: ShippingFormInput;
    }): Promise<Order> => {
      const current = auth.currentUser;
      if (!current) {
        throw new Error('กรุณาเข้าสู่ระบบและลงทะเบียนก่อนชำระเงิน');
      }
      if (cart.length === 0) {
        throw new Error('ไม่มีสินค้าในตะกร้า');
      }

      const info = params.shippingOverride || privateInfo;
      if (!info) {
        throw new Error('กรุณากรอกข้อมูลที่อยู่จัดส่งก่อนยืนยันคำสั่งซื้อ');
      }

      const orderNumber = generateOrderNumber();
      const orderId = sanitizeId(orderNumber.toLowerCase());
      const fullAddress = `${info.address.trim()} ${info.province.trim()} ${info.postalCode.trim()}`;

      const items = cart.slice(0, SCHEMA_LIMITS.orderItemsMax).map((c) => ({
        productId: sanitizeId(c.productId),
        sku: sanitizeText(c.sku || 'DT-ITEM', SCHEMA_LIMITS.skuMax),
        name: sanitizeText(c.name, SCHEMA_LIMITS.productNameMax),
        price: Number(c.price),
        size: sanitizeText(c.size, 20),
        color: sanitizeText(c.color, 40),
        quantity: Number(c.quantity),
        imageUrl: sanitizeText(c.imageUrl, SCHEMA_LIMITS.imageUrlMax),
      }));

      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const fee = subtotal >= publicSettings.freeShippingThreshold ? 0 : publicSettings.standardShippingFee;
      const total = subtotal + fee;
      const hasRef = Boolean(params.paymentRef && params.paymentRef.trim().length > 0);

      const initialPaymentStatus: PaymentStatus =
        params.paymentMethod === 'cod'
          ? 'pending'
          : params.paymentMethod === 'card'
          ? 'submitted'
          : hasRef
          ? 'submitted'
          : 'pending';

      const initialStatus: OrderStatus =
        params.paymentMethod === 'cod'
          ? 'preparing'
          : initialPaymentStatus === 'submitted'
          ? 'verifying'
          : 'pending_payment';

      const payload = {
        orderNumber,
        userId: current.uid,
        customerName: sanitizeText(info.fullName, SCHEMA_LIMITS.fullNameMax),
        customerEmail: sanitizeText(current.email || 'user@dentelle.shop', SCHEMA_LIMITS.emailMax),
        customerPhone: sanitizeText(info.phone, SCHEMA_LIMITS.phoneMax),
        shippingAddress: sanitizeText(fullAddress, 500),
        items,
        subtotal,
        shippingFee: fee,
        total,
        paymentMethod: params.paymentMethod,
        paymentStatus: initialPaymentStatus,
        paymentRef: sanitizeText(params.paymentRef || '', SCHEMA_LIMITS.paymentRefMax),
        status: initialStatus,
        trackingNumber: '',
        note: sanitizeText(params.note || '', SCHEMA_LIMITS.noteMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const orderPath = `orders/${orderId}`;
      try {
        await setDoc(doc(db, 'orders', orderId), payload);
        await clearCart();
        showToast(`สร้างคำสั่งซื้อ ${orderNumber} สำเร็จ`);
        return {
          ...payload,
          id: orderId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, orderPath);
      }
    },
    [cart, clearCart, privateInfo, publicSettings, showToast]
  );

  const fetchMyOrders = useCallback(async (): Promise<Order[]> => {
    const current = auth.currentUser;
    if (!current) return [];
    const path = 'orders';
    try {
      const q = query(collection(db, path), where('userId', '==', current.uid), limit(50));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({
        ...(d.data() as Omit<Order, 'id'>),
        id: d.id,
      }));
      return sortOrdersDesc(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const cancelMyOrder = useCallback(
    async (orderId: string) => {
      const path = `orders/${orderId}`;
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
        showToast('ยกเลิกคำสั่งซื้อเรียบร้อยแล้ว');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [showToast]
  );

  const submitOrderPaymentRef = useCallback(
    async (orderId: string, paymentRef: string) => {
      const path = `orders/${orderId}`;
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          paymentRef: sanitizeText(paymentRef, SCHEMA_LIMITS.paymentRefMax),
          paymentStatus: 'submitted',
          status: 'verifying',
          updatedAt: serverTimestamp(),
        });
        showToast('แจ้งข้อมูลการชำระเงินแล้ว รอแอดมินตรวจสอบ');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [showToast]
  );

  const fetchAllOrdersAdmin = useCallback(async (): Promise<Order[]> => {
    const path = 'orders';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        ...(d.data() as Omit<Order, 'id'>),
        id: d.id,
      }));
    } catch {
      try {
        const snap = await getDocs(query(collection(db, path), limit(100)));
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<Order, 'id'>),
          id: d.id,
        }));
        return sortOrdersDesc(list);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  }, []);

  const updateOrderAdmin = useCallback(
    async (
      orderId: string,
      patch: { status?: OrderStatus; paymentStatus?: PaymentStatus; trackingNumber?: string }
    ) => {
      const path = `orders/${orderId}`;
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.status !== undefined) payload.status = patch.status;
      if (patch.paymentStatus !== undefined) payload.paymentStatus = patch.paymentStatus;
      if (patch.trackingNumber !== undefined) {
        payload.trackingNumber = sanitizeText(patch.trackingNumber, SCHEMA_LIMITS.trackingMax);
      }
      try {
        await updateDoc(doc(db, 'orders', orderId), payload);
        showToast('อัปเดตสถานะคำสั่งซื้อเรียบร้อยแล้ว');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [showToast]
  );

  const saveProductAdmin = useCallback(
    async (input: ProductFormInput, existingId?: string, isActive = true, isFeatured = true) => {
      const docId = existingId ? sanitizeId(existingId) : sanitizeId(input.sku.toLowerCase());
      const path = `products/${docId}`;
      const baseData = {
        sku: sanitizeText(input.sku.toUpperCase(), SCHEMA_LIMITS.skuMax),
        name: sanitizeText(input.name, SCHEMA_LIMITS.productNameMax),
        category: input.category,
        price: Math.round(Number(input.price)),
        description: sanitizeText(input.description, SCHEMA_LIMITS.productDescMax),
        laceDetail: sanitizeText(input.laceDetail || '', SCHEMA_LIMITS.laceDetailMax),
        fabric: sanitizeText(input.fabric || '', SCHEMA_LIMITS.fabricMax),
        sizes: input.sizes.slice(0, SCHEMA_LIMITS.arrayMax).map((s) => sanitizeText(s, 20)),
        colors: input.colors.slice(0, SCHEMA_LIMITS.arrayMax).map((c) => sanitizeText(c, 40)),
        imageUrl: sanitizeText(input.imageUrl, SCHEMA_LIMITS.imageUrlMax),
        stock: Math.max(0, Math.floor(Number(input.stock))),
        editionTag: sanitizeText(input.editionTag || '', SCHEMA_LIMITS.editionTagMax),
        isActive,
        isFeatured,
        updatedAt: serverTimestamp(),
      };

      try {
        if (existingId && !usingFallbackCatalog) {
          await updateDoc(doc(db, 'products', docId), {
            ...baseData,
            ...(input.compareAtPrice && input.compareAtPrice > input.price
              ? { compareAtPrice: Math.round(Number(input.compareAtPrice)) }
              : { compareAtPrice: 0 }),
          });
          showToast('แก้ไขข้อมูลสินค้าเรียบร้อยแล้ว');
        } else {
          await setDoc(doc(db, 'products', docId), {
            ...baseData,
            compareAtPrice:
              input.compareAtPrice && input.compareAtPrice > input.price
                ? Math.round(Number(input.compareAtPrice))
                : 0,
            createdAt: serverTimestamp(),
          });
          showToast('บันทึกสินค้าลงฐานข้อมูลแล้ว');
        }
        await refreshCatalog();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [refreshCatalog, showToast, usingFallbackCatalog]
  );

  const toggleProductActiveAdmin = useCallback(
    async (product: Product) => {
      if (usingFallbackCatalog) {
        showToast('กรุณากดนำเข้าสินค้าตัวอย่างลงฐานข้อมูลก่อนแก้ไข');
        return;
      }
      const path = `products/${product.id}`;
      try {
        await updateDoc(doc(db, 'products', product.id), {
          isActive: !product.isActive,
          updatedAt: serverTimestamp(),
        });
        await refreshCatalog();
        showToast(!product.isActive ? 'เปิดแสดงสินค้าแล้ว' : 'ซ่อนสินค้าจากหน้าร้านแล้ว');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [refreshCatalog, showToast, usingFallbackCatalog]
  );

  const deleteProductAdmin = useCallback(
    async (productId: string) => {
      if (usingFallbackCatalog) return;
      const path = `products/${productId}`;
      try {
        await deleteDoc(doc(db, 'products', productId));
        await refreshCatalog();
        showToast('ลบสินค้าเรียบร้อยแล้ว');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [refreshCatalog, showToast, usingFallbackCatalog]
  );

  const seedFlagshipProductsAdmin = useCallback(async (): Promise<number> => {
    const batch = writeBatch(db);
    for (const p of FLAGSHIP_PRODUCTS) {
      batch.set(doc(db, 'products', p.id), {
        sku: p.sku,
        name: p.name,
        category: p.category,
        price: p.price,
        compareAtPrice: p.compareAtPrice || 0,
        description: p.description,
        laceDetail: p.laceDetail || '',
        fabric: p.fabric || '',
        sizes: p.sizes,
        colors: p.colors,
        imageUrl: p.imageUrl,
        stock: p.stock,
        editionTag: p.editionTag || '',
        isActive: p.isActive,
        isFeatured: p.isFeatured,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      await refreshCatalog();
      showToast(`นำเข้าสินค้า ${FLAGSHIP_PRODUCTS.length} รายการลงฐานข้อมูลสำเร็จ`);
      return FLAGSHIP_PRODUCTS.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  }, [refreshCatalog, showToast]);

  const savePublicSettingsAdmin = useCallback(
    async (settings: Omit<StorePublicSettings, 'updatedAt'>) => {
      const payload = {
        freeShippingThreshold: Math.max(0, Math.round(Number(settings.freeShippingThreshold))),
        standardShippingFee: Math.max(0, Math.round(Number(settings.standardShippingFee))),
        announcement: sanitizeText(settings.announcement, SCHEMA_LIMITS.announcementMax),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'storeSettings', 'public'), payload);
        setPublicSettings(payload);
        showToast('บันทึกการตั้งค่าหน้าร้านแล้ว');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'storeSettings/public');
      }
    },
    [showToast]
  );

  const savePaymentSettingsAdmin = useCallback(
    async (settings: Omit<StorePaymentSettings, 'updatedAt'>) => {
      const payload = {
        promptPayId: sanitizeText(settings.promptPayId, SCHEMA_LIMITS.promptPayMax),
        bankName: sanitizeText(settings.bankName, SCHEMA_LIMITS.bankNameMax),
        accountName: sanitizeText(settings.accountName, SCHEMA_LIMITS.accountNameMax),
        accountNumber: sanitizeText(settings.accountNumber, SCHEMA_LIMITS.accountNumberMax),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'storeSettings', 'payment'), payload);
        setPaymentSettings(payload);
        showToast('บันทึกช่องทางการรับชำระเงินแล้ว');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'storeSettings/payment');
      }
    },
    [showToast]
  );

  const value: StoreContextValue = {
    authReady,
    user,
    isAdmin,
    userProfile,
    privateInfo,
    products,
    catalogLoading,
    usingFallbackCatalog,
    publicSettings,
    paymentSettings,
    cart,
    cartCount,
    cartSubtotal,
    shippingFee,
    cartTotal,
    activePage,
    setActivePage,
    selectedProduct,
    setSelectedProduct,
    isCartOpen,
    setIsCartOpen,
    isAuthModalOpen,
    authModalIntent,
    openAuthModal,
    closeAuthModal,
    toastMessage,
    showToast,
    signInWithGoogle,
    logout,
    saveShippingProfile,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    createOrder,
    refreshCatalog,
    fetchMyOrders,
    cancelMyOrder,
    submitOrderPaymentRef,
    fetchAllOrdersAdmin,
    updateOrderAdmin,
    saveProductAdmin,
    toggleProductActiveAdmin,
    deleteProductAdmin,
    seedFlagshipProductsAdmin,
    savePublicSettingsAdmin,
    savePaymentSettingsAdmin,
    loadPaymentSettings,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
