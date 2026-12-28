import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Copy, CreditCard, Landmark, QrCode, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatTHB, validateShippingForm } from '../lib/validation';
import { PAYMENT_METHOD_LABELS, type Order, type PaymentMethod } from '../types';
import { ImageWithFallback } from './ImageWithFallback';

function PromptPayQrGraphic({ seed }: { seed: string }) {
  // Deterministic crisp SVG visual matrix representing a scannable payment card graphic
  const modules = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || inner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        if (inFinder) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 0) % 2 === 0;
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg
      viewBox="0 0 21 21"
      className="w-40 h-40 bg-white p-2 border border-[#E0DFDC]"
      role="img"
      aria-label="รหัส QR พร้อมเพย์สำหรับชำระเงิน"
    >
      {modules.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#141416" /> : null
        )
      )}
    </svg>
  );
}

export function CheckoutView() {
  const {
    user,
    privateInfo,
    cart,
    cartSubtotal,
    shippingFee,
    cartTotal,
    paymentSettings,
    saveShippingProfile,
    createOrder,
    openAuthModal,
    setActivePage,
    showToast,
  } = useStore();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('promptpay');
  const [paymentRef, setPaymentRef] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [note, setNote] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);

  const [fullName, setFullName] = useState(privateInfo?.fullName || '');
  const [phone, setPhone] = useState(privateInfo?.phone || '');
  const [address, setAddress] = useState(privateInfo?.address || '');
  const [province, setProvince] = useState(privateInfo?.province || 'กรุงเทพมหานคร');
  const [postalCode, setPostalCode] = useState(privateInfo?.postalCode || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const activePromptPay = paymentSettings?.promptPayId || '089-000-0000';
  const activeBankName = paymentSettings?.bankName || 'ธนาคารกสิกรไทย (KBank)';
  const activeAccountName = paymentSettings?.accountName || 'บจก. เดนเทลล์ สตูดิโอ';
  const activeAccountNumber = paymentSettings?.accountNumber || '123-4-56789-0';

  const copyText = (value: string, label: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(value);
      showToast(`คัดลอก${label}แล้ว`);
    }
  };

  if (!user || !privateInfo) {
    return (
      <section className="max-w-[680px] mx-auto px-5 md:px-8 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141416] mb-3">
          ต้องลงทะเบียนสมาชิกก่อนชำระเงิน
        </h1>
        <p className="text-sm text-[#5C5C62] leading-relaxed mb-8">
          เพื่อความปลอดภัยในการจัดส่งและติดตามสถานะคำสั่งซื้อ กรุณาเข้าสู่ระบบและบันทึกข้อมูลที่อยู่ก่อนดำเนินการชำระเงินออนไลน์
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuthModal('checkout')}
            className="px-6 py-3 bg-[#9B1D2C] text-white text-sm font-medium hover:bg-[#141416] transition-colors cursor-pointer"
          >
            เข้าสู่ระบบ / ลงทะเบียน
          </button>
          <button
            type="button"
            onClick={() => setActivePage('shop')}
            className="px-6 py-3 border border-[#E0DFDC] text-sm font-medium text-[#141416] hover:border-[#141416] transition-colors cursor-pointer"
          >
            กลับไปเลือกสินค้า
          </button>
        </div>
      </section>
    );
  }

  if (confirmedOrder) {
    return (
      <section className="max-w-[760px] mx-auto px-5 md:px-8 py-16">
        <div className="bg-white border border-[#E0DFDC] p-8 md:p-10">
          <div className="flex items-center gap-3 mb-4 text-[#141416]">
            <CheckCircle2 className="w-7 h-7 text-[#9B1D2C] shrink-0" />
            <div>
              <p className="text-xs text-[#5C5C62]">ยืนยันคำสั่งซื้อสำเร็จ</p>
              <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">
                คำสั่งซื้อ #{confirmedOrder.orderNumber}
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#5C5C62] leading-relaxed mb-6 pb-6 border-b border-[#E0DFDC]">
            {confirmedOrder.paymentMethod === 'cod'
              ? 'ร้านค้าได้รับคำสั่งซื้อแบบเก็บเงินปลายทางแล้ว กำลังเตรียมจัดส่งพัสดุให้คุณ'
              : confirmedOrder.paymentStatus === 'submitted'
              ? 'ร้านค้าได้รับแจ้งการชำระเงินแล้ว แอดมินจะตรวจสอบยอดและอัปเดตสถานะภายใน 24 ชั่วโมง'
              : 'กรุณาชำระเงินและแจ้งเลขอ้างอิงการโอนได้ในหน้าคำสั่งซื้อของฉัน เพื่อให้แอดมินเริ่มเตรียมจัดส่ง'}
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-6 pb-6 border-b border-[#E0DFDC]">
            <div>
              <dt className="text-xs text-[#5C5C62] mb-0.5">ผู้รับ</dt>
              <dd className="font-medium text-[#141416]">
                {confirmedOrder.customerName} ({confirmedOrder.customerPhone})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5C5C62] mb-0.5">วิธีชำระเงิน</dt>
              <dd className="font-medium text-[#141416]">
                {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#5C5C62] mb-0.5">ที่อยู่จัดส่ง</dt>
              <dd className="text-[#141416]">{confirmedOrder.shippingAddress}</dd>
            </div>
          </dl>

          <ul className="divide-y divide-[#ECEBE8] mb-6">
            {confirmedOrder.items.map((item, idx) => (
              <li key={`${item.productId}-${idx}`} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#141416] truncate">{item.name}</p>
                  <p className="text-xs text-[#5C5C62]">
                    ไซส์ {item.size} · {item.color} · จำนวน {item.quantity}
                  </p>
                </div>
                <span className="font-mono-num font-medium text-[#141416] shrink-0">
                  {formatTHB(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between text-base font-semibold text-[#141416] pt-4 border-t border-[#E0DFDC] mb-8">
            <span>ยอดชำระสุทธิ</span>
            <span className="font-mono-num text-xl">{formatTHB(confirmedOrder.total)}</span>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setActivePage('orders');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3 bg-[#141416] text-white text-sm font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
            >
              ดูประวัติคำสั่งซื้อของฉัน
            </button>
            <button
              type="button"
              onClick={() => {
                setActivePage('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3 border border-[#E0DFDC] text-sm font-medium text-[#141416] hover:border-[#141416] transition-colors cursor-pointer"
            >
              เลือกซื้อสินค้าเพิ่ม
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="max-w-[680px] mx-auto px-5 md:px-8 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141416] mb-3">
          ไม่มีสินค้าในตะกร้า
        </h1>
        <p className="text-sm text-[#5C5C62] mb-6">
          กรุณาเลือกสินค้าที่ต้องการก่อนเข้าสู่หน้าชำระเงิน
        </p>
        <button
          type="button"
          onClick={() => setActivePage('shop')}
          className="px-6 py-3 bg-[#141416] text-white text-sm font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
        >
          ไปที่หน้าสินค้า
        </button>
      </section>
    );
  }

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateShippingForm({
      fullName,
      phone,
      address,
      province,
      postalCode,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await saveShippingProfile({ fullName, phone, address, province, postalCode });
      setEditingAddress(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async () => {
    setError(null);
    if (paymentMethod === 'card' && cardLast4.replace(/\D/g, '').length < 4) {
      setError('กรุณากรอกเลขท้ายบัตร 4 หลักสำหรับบันทึกคำสั่งซื้อ');
      return;
    }

    setSubmitting(true);
    try {
      const refValue =
        paymentMethod === 'card'
          ? `CARD-••••${cardLast4.replace(/\D/g, '').slice(-4)}`
          : paymentRef.trim();

      const order = await createOrder({
        paymentMethod,
        paymentRef: refValue,
        note,
      });
      setConfirmedOrder(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถสร้างคำสั่งซื้อได้');
    } finally {
      setSubmitting(false);
    }
  };

  const paymentOptions: { id: PaymentMethod; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'promptpay',
      label: 'พร้อมเพย์ QR',
      desc: 'สแกนหรือโอนเข้าหมายเลขพร้อมเพย์',
      icon: <QrCode className="w-4 h-4" />,
    },
    {
      id: 'bank_transfer',
      label: 'โอนเงินผ่านธนาคาร',
      desc: 'โอนเข้าบัญชีธนาคารและแจ้งเลขอ้างอิง',
      icon: <Landmark className="w-4 h-4" />,
    },
    {
      id: 'card',
      label: 'บัตรเครดิต / เดบิต',
      desc: 'บันทึกการชำระเงินออนไลน์ (ทดสอบระบบ)',
      icon: <CreditCard className="w-4 h-4" />,
    },
    {
      id: 'cod',
      label: 'เก็บเงินปลายทาง (COD)',
      desc: 'ชำระเงินสดเมื่อได้รับพัสดุ',
      icon: <Truck className="w-4 h-4" />,
    },
  ];

  return (
    <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-12">
      <button
        type="button"
        onClick={() => setActivePage('shop')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5C62] hover:text-[#141416] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>กลับไปหน้าสินค้า</span>
      </button>

      <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141416] tracking-tight mb-8">
        ชำระเงินออนไลน์
      </h1>

      {error && (
        <div className="mb-6 p-4 bg-[#9B1D2C]/8 border border-[#9B1D2C]/30 text-sm text-[#9B1D2C]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left column */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Shipping Info */}
          <div className="bg-white border border-[#E0DFDC] p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#ECEBE8]">
              <h2 className="text-base font-semibold text-[#141416]">01. ข้อมูลผู้รับและที่อยู่จัดส่ง</h2>
              <button
                type="button"
                onClick={() => {
                  setFullName(privateInfo.fullName);
                  setPhone(privateInfo.phone);
                  setAddress(privateInfo.address);
                  setProvince(privateInfo.province);
                  setPostalCode(privateInfo.postalCode);
                  setEditingAddress((v) => !v);
                }}
                className="text-xs font-medium text-[#9B1D2C] hover:underline cursor-pointer"
              >
                {editingAddress ? 'ยกเลิก' : 'แก้ไขที่อยู่'}
              </button>
            </div>

            {editingAddress ? (
              <form onSubmit={(e) => void handleSaveAddress(e)} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="ชื่อ-นามสกุล"
                    className="h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="เบอร์โทรศัพท์"
                    className="h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="ที่อยู่จัดส่ง"
                  className="w-full p-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="จังหวัด"
                    className="h-10 px-3 border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                  />
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                    placeholder="รหัสไปรษณีย์"
                    className="h-10 px-3 border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#141416] text-white text-xs font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
                >
                  บันทึกที่อยู่
                </button>
              </form>
            ) : (
              <div className="text-sm space-y-1">
                <p className="font-semibold text-[#141416]">{privateInfo.fullName}</p>
                <p className="text-[#5C5C62] font-mono-num">
                  {privateInfo.phone} · {privateInfo.email}
                </p>
                <p className="text-[#141416] pt-1">
                  {privateInfo.address} {privateInfo.province} {privateInfo.postalCode}
                </p>
              </div>
            )}
          </div>

          {/* 2. Payment Method */}
          <div className="bg-white border border-[#E0DFDC] p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#141416] pb-3 border-b border-[#ECEBE8]">
              02. เลือกวิธีการชำระเงิน
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`p-4 text-left border transition-colors cursor-pointer ${
                    paymentMethod === opt.id
                      ? 'border-[#141416] bg-[#F7F6F4]'
                      : 'border-[#E0DFDC] bg-white hover:border-[#141416]/50'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#141416] mb-1">
                    {opt.icon}
                    <span>{opt.label}</span>
                  </div>
                  <p className="text-xs text-[#5C5C62]">{opt.desc}</p>
                </button>
              ))}
            </div>

            {paymentMethod === 'promptpay' && (
              <div className="bg-[#F7F6F4] border border-[#E0DFDC] p-5 flex flex-col sm:flex-row gap-6 items-center">
                <PromptPayQrGraphic seed={`${activePromptPay}-${cartTotal}`} />
                <div className="flex-1 space-y-3 text-sm w-full">
                  <p className="font-semibold text-[#141416]">ชำระเงินผ่านพร้อมเพย์</p>
                  <div className="flex items-center justify-between gap-2 py-2 border-b border-[#E0DFDC]">
                    <div>
                      <p className="text-xs text-[#5C5C62]">หมายเลขพร้อมเพย์</p>
                      <p className="font-mono-num font-semibold text-[#141416]">
                        {activePromptPay}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(activePromptPay, 'หมายเลขพร้อมเพย์')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E0DFDC] bg-white text-xs hover:border-[#141416] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>คัดลอก</span>
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs text-[#5C5C62] mb-1">
                      เลขอ้างอิงสลิป / เวลาโอน (ถ้าชำระแล้ว กรอกเพื่อตรวจไวขึ้น)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="เช่น โอนแล้ว 18:45 REF 8821"
                      className="w-full h-10 px-3 bg-white border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'bank_transfer' && (
              <div className="bg-[#F7F6F4] border border-[#E0DFDC] p-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E0DFDC]">
                  <div>
                    <p className="text-xs text-[#5C5C62]">{activeBankName}</p>
                    <p className="font-mono-num text-base font-semibold text-[#141416]">
                      {activeAccountNumber}
                    </p>
                    <p className="text-xs text-[#5C5C62]">ชื่อบัญชี: {activeAccountName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(activeAccountNumber, 'เลขที่บัญชี')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E0DFDC] bg-white text-xs hover:border-[#141416] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>คัดลอก</span>
                  </button>
                </div>
                <div>
                  <label className="block text-xs text-[#5C5C62] mb-1">
                    เลขอ้างอิงสลิป / เวลาที่โอน (กรอกภายหลังในหน้าคำสั่งซื้อได้)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="เช่น KBank 19:12 REF 44012"
                    className="w-full h-10 px-3 bg-white border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'card' && (
              <div className="bg-[#F7F6F4] border border-[#E0DFDC] p-5 space-y-3 text-sm">
                <p className="text-xs text-[#5C5C62]">
                  เพื่อความปลอดภัย ระบบเดโม่นี้จะไม่เก็บหมายเลขบัตรเต็ม กรุณาระบุเฉพาะเลขท้าย 4 หลักสำหรับยืนยันคำสั่งซื้อ
                </p>
                <div>
                  <label className="block text-xs font-medium text-[#141416] mb-1">
                    เลขท้ายบัตรเครดิต/เดบิต (4 หลัก)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4242"
                    className="w-40 h-10 px-3 bg-white border border-[#E0DFDC] text-sm font-mono-num focus:outline-none focus:border-[#141416]"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'cod' && (
              <div className="bg-[#F7F6F4] border border-[#E0DFDC] p-5 text-sm text-[#5C5C62]">
                ชำระเงินสดกับพนักงานจัดส่งเมื่อได้รับพัสดุ กรุณาเตรียมจำนวนเงินสุทธิ{' '}
                <strong className="font-mono-num text-[#141416]">{formatTHB(cartTotal)}</strong>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#141416] mb-1">
                หมายเหตุเพิ่มเติมถึงร้านค้า (ถ้ามี)
              </label>
              <input
                type="text"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น ฝากไว้ที่ป้อมยาม, ขอใบเสร็จ"
                className="w-full h-10 px-3 bg-white border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
              />
            </div>
          </div>
        </div>

        {/* Right column: Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E0DFDC] p-6 lg:sticky lg:top-28">
          <h2 className="text-base font-semibold text-[#141416] pb-3 border-b border-[#ECEBE8] mb-4">
            สรุปรายการสั่งซื้อ
          </h2>
          <ul className="divide-y divide-[#ECEBE8] mb-5 max-h-[340px] overflow-y-auto">
            {cart.map((item) => (
              <li key={item.id} className="py-3 flex gap-3">
                <div className="w-16 aspect-[3/4] bg-[#ECEBE8] shrink-0 overflow-hidden">
                  <ImageWithFallback src={item.imageUrl} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#141416] leading-snug line-clamp-1">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#5C5C62] mt-0.5">
                    ไซส์ {item.size} · {item.color}
                  </p>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="text-[#5C5C62] font-mono-num">x{item.quantity}</span>
                    <span className="font-mono-num font-semibold text-[#141416]">
                      {formatTHB(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-2 text-sm pt-4 border-t border-[#E0DFDC] mb-6">
            <div className="flex justify-between text-[#5C5C62]">
              <span>ยอดรวมสินค้า</span>
              <span className="font-mono-num">{formatTHB(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5C5C62]">
              <span>ค่าจัดส่ง</span>
              <span className="font-mono-num">
                {shippingFee === 0 ? 'ฟรี' : formatTHB(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#141416] pt-3 border-t border-[#ECEBE8]">
              <span>ยอดชำระสุทธิ</span>
              <span className="font-mono-num text-xl">{formatTHB(cartTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handlePlaceOrder()}
            className="w-full h-12 bg-[#9B1D2C] text-white text-sm font-medium hover:bg-[#141416] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'กำลังบันทึกคำสั่งซื้อ...' : `ยืนยันคำสั่งซื้อ (${formatTHB(cartTotal)})`}
          </button>
        </aside>
      </div>
    </section>
  );
}
