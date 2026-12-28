import { useCallback, useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatTHB } from '../lib/validation';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
} from '../types';

export function OrdersView() {
  const {
    user,
    openAuthModal,
    fetchMyOrders,
    submitOrderPaymentRef,
    cancelMyOrder,
    setActivePage,
  } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refDrafts, setRefDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchMyOrders();
      setOrders(data);
    } finally {
      setLoading(false);
    }
  }, [fetchMyOrders, user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!user) {
    return (
      <section className="max-w-[680px] mx-auto px-5 md:px-8 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141416] mb-3">
          คำสั่งซื้อของฉัน
        </h1>
        <p className="text-sm text-[#5C5C62] mb-6">
          กรุณาเข้าสู่ระบบเพื่อตรวจสอบประวัติคำสั่งซื้อและสถานะการจัดส่ง
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="px-6 py-3 bg-[#141416] text-white text-sm font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
        >
          เข้าสู่ระบบ
        </button>
      </section>
    );
  }

  const handleSubmitRef = async (orderId: string) => {
    const val = (refDrafts[orderId] || '').trim();
    if (!val) return;
    setBusyId(orderId);
    try {
      await submitOrderPaymentRef(orderId, val);
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await cancelMyOrder(orderId);
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="max-w-[1040px] mx-auto px-5 md:px-8 py-12">
      <div className="mb-8 pb-4 border-b border-[#E0DFDC] flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141416] tracking-tight">
            คำสั่งซื้อของฉัน
          </h1>
          <p className="text-sm text-[#5C5C62] mt-1">
            ตรวจสอบสถานะการชำระเงิน แจ้งโอน และเลขพัสดุจัดส่ง
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="px-4 py-2 border border-[#E0DFDC] bg-white text-xs font-medium text-[#141416] hover:border-[#141416] cursor-pointer whitespace-nowrap"
        >
          รีเฟรชรายการ
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 bg-[#ECEBE8]/70 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-[#E0DFDC] p-14 text-center">
          <Package className="w-10 h-10 text-[#5C5C62] stroke-[1.25] mx-auto mb-3" />
          <p className="text-base font-medium text-[#141416] mb-1">ยังไม่มีประวัติคำสั่งซื้อ</p>
          <p className="text-sm text-[#5C5C62] mb-6">
            เลือกชมคอลเลกชันสตรีทแวร์แต่งลูกไม้และสั่งซื้อชิ้นแรกของคุณได้เลย
          </p>
          <button
            type="button"
            onClick={() => setActivePage('shop')}
            className="px-6 py-2.5 bg-[#141416] text-white text-sm font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
          >
            เลือกชมสินค้า
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <article key={order.id} className="bg-white border border-[#E0DFDC] p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#ECEBE8]">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-mono-num font-semibold text-[#141416]">
                    {order.orderNumber}
                  </span>
                  <span aria-hidden="true" className="text-[#5C5C62]">·</span>
                  <span
                    className={`font-medium ${
                      order.status === 'cancelled'
                        ? 'text-[#5C5C62]'
                        : order.status === 'completed' || order.status === 'shipped'
                        ? 'text-[#141416]'
                        : 'text-[#9B1D2C]'
                    }`}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <div className="text-xs text-[#5C5C62]">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                </div>
              </div>

              <ul className="divide-y divide-[#ECEBE8] py-2">
                {order.items.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="py-2.5 flex justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-[#141416] truncate">{item.name}</p>
                      <p className="text-xs text-[#5C5C62]">
                        ไซส์ {item.size} · {item.color} · จำนวน {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono-num text-[#141416] shrink-0">
                      {formatTHB(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-[#ECEBE8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-[#5C5C62] space-y-1">
                  <p>จัดส่งถึง: {order.customerName} · {order.shippingAddress}</p>
                  {order.trackingNumber && (
                    <p className="text-[#141416] font-medium">
                      เลขพัสดุ: <span className="font-mono-num">{order.trackingNumber}</span>
                    </p>
                  )}
                  {order.paymentRef && (
                    <p>เลขอ้างอิงการชำระเงิน: {order.paymentRef}</p>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs text-[#5C5C62]">ยอดสุทธิ</p>
                  <p className="font-mono-num text-lg font-semibold text-[#141416]">
                    {formatTHB(order.total)}
                  </p>
                </div>
              </div>

              {order.status === 'pending_payment' && (
                <div className="mt-4 pt-4 border-t border-[#ECEBE8] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    type="text"
                    maxLength={120}
                    value={refDrafts[order.id] || ''}
                    onChange={(e) =>
                      setRefDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                    }
                    placeholder="กรอกเลขอ้างอิงสลิป / เวลาโอนเงิน"
                    className="flex-1 h-10 px-3 bg-[#F7F6F4] border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
                  />
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void handleSubmitRef(order.id)}
                    className="px-4 h-10 bg-[#141416] text-white text-xs font-medium hover:bg-[#9B1D2C] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    แจ้งชำระเงิน
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void handleCancel(order.id)}
                    className="px-4 h-10 border border-[#E0DFDC] text-xs font-medium text-[#5C5C62] hover:text-[#9B1D2C] hover:border-[#9B1D2C] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    ยกเลิก
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
