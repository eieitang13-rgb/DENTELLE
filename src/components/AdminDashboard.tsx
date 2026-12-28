import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, UploadCloud } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STUDIO_IMAGE_PRESETS } from '../data/catalog';
import { formatTHB, validateProductForm } from '../lib/validation';
import {
  CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type Product,
  type ProductCategory,
} from '../types';
import { ImageWithFallback } from './ImageWithFallback';

type AdminTab = 'orders' | 'products' | 'settings';

export function AdminDashboard() {
  const {
    isAdmin,
    products,
    usingFallbackCatalog,
    publicSettings,
    paymentSettings,
    fetchAllOrdersAdmin,
    updateOrderAdmin,
    saveProductAdmin,
    toggleProductActiveAdmin,
    deleteProductAdmin,
    seedFlagshipProductsAdmin,
    savePublicSettingsAdmin,
    savePaymentSettingsAdmin,
    loadPaymentSettings,
    setActivePage,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Order edits keyed by orderId
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  // Product editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('outerwear');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [description, setDescription] = useState('');
  const [laceDetail, setLaceDetail] = useState('');
  const [fabric, setFabric] = useState('');
  const [sizesText, setSizesText] = useState('S, M, L');
  const [colorsText, setColorsText] = useState('ดำฟอก');
  const [imageUrl, setImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [editionTag, setEditionTag] = useState('New Arrival');

  // Store settings state
  const [freeShip, setFreeShip] = useState(String(publicSettings.freeShippingThreshold));
  const [shipFee, setShipFee] = useState(String(publicSettings.standardShippingFee));
  const [announcement, setAnnouncement] = useState(publicSettings.announcement);
  const [promptPayId, setPromptPayId] = useState(paymentSettings?.promptPayId || '089-000-0000');
  const [bankName, setBankName] = useState(paymentSettings?.bankName || 'ธนาคารกสิกรไทย (KBank)');
  const [accountName, setAccountName] = useState(paymentSettings?.accountName || 'บจก. เดนเทลล์ สตูดิโอ');
  const [accountNumber, setAccountNumber] = useState(paymentSettings?.accountNumber || '123-4-56789-0');

  const refreshOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const list = await fetchAllOrdersAdmin();
      setOrders(list);
      const map: Record<string, string> = {};
      for (const o of list) map[o.id] = o.trackingNumber || '';
      setTrackingDrafts(map);
    } finally {
      setOrdersLoading(false);
    }
  }, [fetchAllOrdersAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    void refreshOrders();
    void loadPaymentSettings().then((ps) => {
      if (ps) {
        setPromptPayId(ps.promptPayId);
        setBankName(ps.bankName);
        setAccountName(ps.accountName);
        setAccountNumber(ps.accountNumber);
      }
    });
  }, [isAdmin, loadPaymentSettings, refreshOrders]);

  useEffect(() => {
    setFreeShip(String(publicSettings.freeShippingThreshold));
    setShipFee(String(publicSettings.standardShippingFee));
    setAnnouncement(publicSettings.announcement);
  }, [publicSettings]);

  const kpis = useMemo(() => {
    const revenue = orders
      .filter((o) => o.status !== 'cancelled' && (o.paymentStatus === 'paid' || o.status === 'completed'))
      .reduce((sum, o) => sum + o.total, 0);
    const awaitingVerify = orders.filter((o) => o.status === 'verifying').length;
    const activeProducts = products.filter((p) => p.isActive).length;
    return {
      revenue,
      awaitingVerify,
      totalOrders: orders.length,
      activeProducts,
    };
  }, [orders, products]);

  if (!isAdmin) {
    return (
      <section className="max-w-[680px] mx-auto px-5 md:px-8 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141416] mb-3">
          สำหรับผู้ดูแลระบบเท่านั้น
        </h1>
        <p className="text-sm text-[#5C5C62] mb-6">
          บัญชีปัจจุบันไม่มีสิทธิ์เข้าถึงระบบจัดการร้านค้า
        </p>
        <button
          type="button"
          onClick={() => setActivePage('home')}
          className="px-6 py-2.5 bg-[#141416] text-white text-sm font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
        >
          กลับหน้าแรก
        </button>
      </section>
    );
  }

  const resetProductForm = () => {
    setEditingProductId(null);
    setSku('');
    setName('');
    setCategory('outerwear');
    setPrice('');
    setCompareAtPrice('');
    setStock('10');
    setDescription('');
    setLaceDetail('');
    setFabric('');
    setSizesText('S, M, L');
    setColorsText('ดำฟอก');
    setImageUrl(STUDIO_IMAGE_PRESETS[0].url);
    setEditionTag('');
    setFormError(null);
  };

  const openEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setSku(p.sku);
    setName(p.name);
    setCategory(p.category);
    setPrice(String(p.price));
    setCompareAtPrice(p.compareAtPrice ? String(p.compareAtPrice) : '');
    setStock(String(p.stock));
    setDescription(p.description);
    setLaceDetail(p.laceDetail || '');
    setFabric(p.fabric || '');
    setSizesText(p.sizes.join(', '));
    setColorsText(p.colors.join(', '));
    setImageUrl(p.imageUrl);
    setEditionTag(p.editionTag || '');
    setFormError(null);
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const sizes = sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = colorsText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const payload = {
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      category,
      price: Number(price),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
      description: description.trim(),
      laceDetail: laceDetail.trim(),
      fabric: fabric.trim(),
      sizes,
      colors,
      imageUrl: imageUrl.trim(),
      stock: Number(stock),
      editionTag: editionTag.trim(),
    };

    const errMsg = validateProductForm(payload);
    if (errMsg) {
      setFormError(errMsg);
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      await saveProductAdmin(payload, editingProductId || undefined, true, true);
      resetProductForm();
      setShowProductForm(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await Promise.all([
        savePublicSettingsAdmin({
          freeShippingThreshold: Number(freeShip) || 0,
          standardShippingFee: Number(shipFee) || 0,
          announcement,
        }),
        savePaymentSettingsAdmin({
          promptPayId,
          bankName,
          accountName,
          accountNumber,
        }),
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-12">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#9B1D2C] mb-1">DENTELLE Back Office</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141416] tracking-tight">
            ระบบจัดการร้านค้า
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#ECEBE8] self-start">
          {(
            [
              { id: 'orders', label: 'จัดการคำสั่งซื้อ' },
              { id: 'products', label: 'จัดการสินค้า' },
              { id: 'settings', label: 'ตั้งค่าร้านค้า' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#141416]'
                  : 'text-[#5C5C62] hover:text-[#141416]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E0DFDC] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E0DFDC] mb-10">
        <div className="p-5">
          <p className="text-xs text-[#5C5C62] mb-1">ยอดขายที่ยืนยันแล้ว</p>
          <p className="font-mono-num text-2xl font-semibold text-[#141416]">
            {formatTHB(kpis.revenue)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5C5C62] mb-1">รอตรวจสอบยอดโอน</p>
          <p className="font-mono-num text-2xl font-semibold text-[#9B1D2C]">
            {kpis.awaitingVerify}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5C5C62] mb-1">คำสั่งซื้อทั้งหมด</p>
          <p className="font-mono-num text-2xl font-semibold text-[#141416]">
            {kpis.totalOrders}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5C5C62] mb-1">สินค้าที่เปิดขาย</p>
          <p className="font-mono-num text-2xl font-semibold text-[#141416]">
            {kpis.activeProducts}
          </p>
        </div>
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="bg-white border border-[#E0DFDC]">
          <div className="px-6 py-4 border-b border-[#E0DFDC] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#141416]">รายการคำสั่งซื้อล่าสุด</h2>
            <button
              type="button"
              onClick={() => void refreshOrders()}
              className="text-xs font-medium text-[#5C5C62] hover:text-[#141416] cursor-pointer"
            >
              รีเฟรช
            </button>
          </div>

          {ordersLoading ? (
            <div className="p-10 text-center text-sm text-[#5C5C62]">กำลังโหลดคำสั่งซื้อ...</div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5C5C62]">
              ยังไม่มีคำสั่งซื้อเข้ามาในระบบ
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F7F6F4] border-b border-[#E0DFDC] text-xs text-[#5C5C62]">
                  <tr>
                    <th className="px-5 py-3 font-medium">เลขที่ออเดอร์</th>
                    <th className="px-5 py-3 font-medium">ลูกค้า</th>
                    <th className="px-5 py-3 font-medium">วิธีชำระ / อ้างอิง</th>
                    <th className="px-5 py-3 font-medium text-right">ยอดสุทธิ</th>
                    <th className="px-5 py-3 font-medium">สถานะชำระเงิน</th>
                    <th className="px-5 py-3 font-medium">สถานะออเดอร์</th>
                    <th className="px-5 py-3 font-medium">เลขพัสดุ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEBE8]">
                  {orders.map((order) => (
                    <tr key={order.id} className="align-top hover:bg-[#F7F6F4]/50">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <p className="font-mono-num font-semibold text-[#141416]">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-[#5C5C62]">{order.items.length} รายการ</p>
                      </td>
                      <td className="px-5 py-4 min-w-[180px]">
                        <p className="font-medium text-[#141416]">{order.customerName}</p>
                        <p className="text-xs text-[#5C5C62] font-mono-num">{order.customerPhone}</p>
                        <p className="text-xs text-[#5C5C62] line-clamp-2 mt-0.5">
                          {order.shippingAddress}
                        </p>
                      </td>
                      <td className="px-5 py-4 min-w-[150px]">
                        <p className="text-xs text-[#141416]">
                          {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                        </p>
                        {order.paymentRef && (
                          <p className="text-xs text-[#9B1D2C] mt-0.5 break-all">
                            {order.paymentRef}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right font-mono-num font-semibold text-[#141416] whitespace-nowrap">
                        {formatTHB(order.total)}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          aria-label={`สถานะชำระเงิน ${order.orderNumber}`}
                          value={order.paymentStatus}
                          onChange={(e) => {
                            const next = e.target.value as PaymentStatus;
                            void updateOrderAdmin(order.id, { paymentStatus: next }).then(() =>
                              refreshOrders()
                            );
                          }}
                          className="h-9 px-2 bg-white border border-[#E0DFDC] text-xs focus:outline-none focus:border-[#141416]"
                        >
                          {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((ps) => (
                            <option key={ps} value={ps}>
                              {PAYMENT_STATUS_LABELS[ps]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          aria-label={`สถานะออเดอร์ ${order.orderNumber}`}
                          value={order.status}
                          onChange={(e) => {
                            const next = e.target.value as OrderStatus;
                            void updateOrderAdmin(order.id, { status: next }).then(() =>
                              refreshOrders()
                            );
                          }}
                          className="h-9 px-2 bg-white border border-[#E0DFDC] text-xs focus:outline-none focus:border-[#141416]"
                        >
                          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4 min-w-[200px]">
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            maxLength={80}
                            value={trackingDrafts[order.id] ?? ''}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            placeholder="TH0123..."
                            className="flex-1 min-w-0 h-9 px-2 bg-white border border-[#E0DFDC] text-xs font-mono-num focus:outline-none focus:border-[#141416]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void updateOrderAdmin(order.id, {
                                trackingNumber: trackingDrafts[order.id] || '',
                                status: trackingDrafts[order.id] ? 'shipped' : order.status,
                              }).then(() => refreshOrders())
                            }
                            className="px-2.5 h-9 bg-[#141416] text-white text-xs hover:bg-[#9B1D2C] transition-colors cursor-pointer shrink-0"
                          >
                            บันทึก
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#141416]">คลังสินค้าทั้งหมด</h2>
              {usingFallbackCatalog && (
                <p className="text-xs text-[#9B1D2C] mt-0.5">
                  ขณะนี้แสดงชุดสินค้าตัวอย่างตั้งต้น — กดนำเข้าเพื่อบันทึกลงฐานข้อมูล Firestore และแก้ไขได้เต็มรูปแบบ
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {usingFallbackCatalog && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setBusy(true);
                    void seedFlagshipProductsAdmin().finally(() => setBusy(false));
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#9B1D2C] text-[#9B1D2C] text-xs font-medium hover:bg-[#9B1D2C] hover:text-white transition-colors cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>นำเข้าสินค้าทั้ง 6 รุ่นลงฐานข้อมูล</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  resetProductForm();
                  setShowProductForm((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#141416] text-white text-xs font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มสินค้าใหม่</span>
              </button>
            </div>
          </div>

          {showProductForm && (
            <form
              onSubmit={(e) => void handleSaveProduct(e)}
              className="bg-white border border-[#E0DFDC] p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#ECEBE8]">
                <h3 className="text-sm font-semibold text-[#141416]">
                  {editingProductId ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่เข้าหน้าร้าน'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="text-xs text-[#5C5C62] hover:text-[#141416] cursor-pointer"
                >
                  ปิดฟอร์ม
                </button>
              </div>

              {formError && (
                <div className="p-3 bg-[#9B1D2C]/8 border border-[#9B1D2C]/30 text-xs text-[#9B1D2C]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    placeholder="DT-TP-007"
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-[#141416] mb-1">ชื่อสินค้า</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น Velvet Lace Utility Vest"
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">หมวดหมู่</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm bg-white focus:outline-none focus:border-[#141416]"
                  >
                    <option value="outerwear">แจ็คเก็ต & ฮู้ดดี้</option>
                    <option value="tops">เสื้อยืด & ท็อป</option>
                    <option value="bottoms">กางเกงคาร์โก้</option>
                    <option value="skirts">กระโปรงเดนิม</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">ราคา (บาท)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">ราคาเต็มก่อนลด</label>
                  <input
                    type="number"
                    min={0}
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="เว้นว่างได้"
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">จำนวนสต็อก</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141416] mb-1">รายละเอียดสินค้า</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">
                    ไซส์ (คั่นด้วยลูกน้ำ)
                  </label>
                  <input
                    type="text"
                    required
                    value={sizesText}
                    onChange={(e) => setSizesText(e.target.value)}
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">
                    สี (คั่นด้วยลูกน้ำ)
                  </label>
                  <input
                    type="text"
                    required
                    value={colorsText}
                    onChange={(e) => setColorsText(e.target.value)}
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">
                    เลือกรูปสตูดิโอหรือใส่ลิงก์ HTTPS
                  </label>
                  <select
                    value={STUDIO_IMAGE_PRESETS.some((p) => p.url === imageUrl) ? imageUrl : ''}
                    onChange={(e) => {
                      if (e.target.value) setImageUrl(e.target.value);
                    }}
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-sm bg-white mb-2 focus:outline-none focus:border-[#141416]"
                  >
                    <option value="">เลือกภาพสตูดิโอของร้าน...</option>
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full h-10 px-3 border border-[#E0DFDC] text-xs font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#141416] mb-1">รายละเอียดลูกไม้</label>
                    <input
                      type="text"
                      value={laceDetail}
                      onChange={(e) => setLaceDetail(e.target.value)}
                      className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#141416] mb-1">เนื้อผ้า</label>
                      <input
                        type="text"
                        value={fabric}
                        onChange={(e) => setFabric(e.target.value)}
                        className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#141416] mb-1">ป้ายรุ่นย่อย</label>
                      <input
                        type="text"
                        value={editionTag}
                        onChange={(e) => setEditionTag(e.target.value)}
                        placeholder="Limited Run"
                        className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="px-5 py-2.5 border border-[#E0DFDC] text-xs font-medium text-[#141416] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-2.5 bg-[#9B1D2C] text-white text-xs font-medium hover:bg-[#141416] transition-colors cursor-pointer"
                >
                  {busy ? 'กำลังบันทึก...' : 'บันทึกสินค้า'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E0DFDC] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F7F6F4] border-b border-[#E0DFDC] text-xs text-[#5C5C62]">
                <tr>
                  <th className="px-5 py-3 font-medium">สินค้า</th>
                  <th className="px-5 py-3 font-medium">หมวดหมู่</th>
                  <th className="px-5 py-3 font-medium text-right">ราคา</th>
                  <th className="px-5 py-3 font-medium text-right">สต็อก</th>
                  <th className="px-5 py-3 font-medium">สถานะ</th>
                  <th className="px-5 py-3 font-medium text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEBE8]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F6F4]/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 aspect-[3/4] bg-[#ECEBE8] shrink-0 overflow-hidden">
                          <ImageWithFallback src={p.imageUrl} alt={p.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#141416] truncate max-w-[240px]">
                            {p.name}
                          </p>
                          <p className="text-xs text-[#5C5C62] font-mono-num">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#5C5C62]">
                      {CATEGORY_LABELS[p.category]}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-num font-medium">
                      {formatTHB(p.price)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-num">{p.stock}</td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void toggleProductActiveAdmin(p)}
                        className={`text-xs font-medium cursor-pointer ${
                          p.isActive ? 'text-[#141416]' : 'text-[#5C5C62] line-through'
                        }`}
                      >
                        {p.isActive ? 'เปิดขาย' : 'ซ่อนอยู่'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          aria-label={`แก้ไข ${p.name}`}
                          className="p-2 border border-[#E0DFDC] text-[#141416] hover:border-[#141416] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {!usingFallbackCatalog && (
                          <button
                            type="button"
                            onClick={() => void deleteProductAdmin(p.id)}
                            aria-label={`ลบ ${p.name}`}
                            className="p-2 border border-[#E0DFDC] text-[#5C5C62] hover:text-[#9B1D2C] hover:border-[#9B1D2C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && (
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="max-w-2xl bg-white border border-[#E0DFDC] p-6 md:p-8 space-y-6"
        >
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[#141416] pb-2 border-b border-[#ECEBE8]">
              ค่าจัดส่งและแถบประกาศหน้าร้าน
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#141416] mb-1">
                  ยอดสั่งซื้อขั้นต่ำเพื่อส่งฟรี (บาท)
                </label>
                <input
                  type="number"
                  min={0}
                  value={freeShip}
                  onChange={(e) => setFreeShip(e.target.value)}
                  className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141416] mb-1">
                  ค่าจัดส่งมาตรฐาน (บาท)
                </label>
                <input
                  type="number"
                  min={0}
                  value={shipFee}
                  onChange={(e) => setShipFee(e.target.value)}
                  className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141416] mb-1">
                ข้อความประกาศด้านบนเว็บไซต์
              </label>
              <input
                type="text"
                maxLength={160}
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <h2 className="text-base font-semibold text-[#141416] pb-2 border-b border-[#ECEBE8]">
              ข้อมูลบัญชีรับชำระเงินออนไลน์
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#141416] mb-1">
                  หมายเลขพร้อมเพย์
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={promptPayId}
                  onChange={(e) => setPromptPayId(e.target.value)}
                  className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141416] mb-1">ธนาคาร</label>
                <input
                  type="text"
                  maxLength={80}
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141416] mb-1">ชื่อบัญชี</label>
                <input
                  type="text"
                  maxLength={120}
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141416] mb-1">เลขที่บัญชี</label>
                <input
                  type="text"
                  maxLength={40}
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="px-6 py-3 bg-[#9B1D2C] text-white text-sm font-medium hover:bg-[#141416] transition-colors cursor-pointer"
          >
            {busy ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าร้านค้า'}
          </button>
        </form>
      )}
    </section>
  );
}
