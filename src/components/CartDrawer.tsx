import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatTHB } from '../lib/validation';
import { ImageWithFallback } from './ImageWithFallback';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    cartCount,
    cartSubtotal,
    shippingFee,
    cartTotal,
    publicSettings,
    updateCartQty,
    removeFromCart,
    user,
    privateInfo,
    openAuthModal,
    setActivePage,
  } = useStore();

  if (!isCartOpen) return null;

  const remainingForFreeShip = Math.max(0, publicSettings.freeShippingThreshold - cartSubtotal);

  const handleCheckout = () => {
    setIsCartOpen(false);
    if (!user || !privateInfo) {
      openAuthModal('checkout');
      return;
    }
    setActivePage('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="ตะกร้าสินค้า"
      onClick={() => setIsCartOpen(false)}
    >
      <aside
        className="w-full max-w-md bg-[#F7F6F4] h-full flex flex-col border-l border-[#E0DFDC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#E0DFDC] flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141416] tracking-tight">
              ตะกร้าสินค้า
            </h2>
            <p className="text-xs text-[#5C5C62] font-mono-num">{cartCount} รายการ</p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="ปิดตะกร้าสินค้า"
            className="w-9 h-9 flex items-center justify-center text-[#141416] hover:bg-[#ECEBE8] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#ECEBE8]/75 border-b border-[#E0DFDC] text-xs text-[#141416]">
            {remainingForFreeShip === 0 ? (
              <span className="font-medium">คุณได้รับสิทธิ์จัดส่งฟรีทั่วประเทศแล้ว</span>
            ) : (
              <span>
                ซื้อเพิ่มอีก{' '}
                <strong className="font-mono-num">{formatTHB(remainingForFreeShip)}</strong>{' '}
                เพื่อรับสิทธิ์จัดส่งฟรี
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#5C5C62] stroke-[1.25] mb-3" />
              <p className="text-sm font-medium text-[#141416] mb-1">ตะกร้าของคุณยังว่างอยู่</p>
              <p className="text-xs text-[#5C5C62] mb-6">
                เลือกชมสินค้าสตรีทแวร์แต่งลูกไม้และหยิบลงตะกร้าได้เลย
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  setActivePage('shop');
                }}
                className="px-6 py-2.5 bg-[#141416] text-white text-xs font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
              >
                ไปที่หน้าสินค้า
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E0DFDC]">
              {cart.map((item) => (
                <li key={item.id} className="py-4 flex gap-4">
                  <div className="w-20 aspect-[3/4] bg-[#ECEBE8] shrink-0 overflow-hidden">
                    <ImageWithFallback src={item.imageUrl} alt={item.name} />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#141416] leading-snug line-clamp-2">
                        {item.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => void removeFromCart(item.id)}
                        aria-label={`ลบ ${item.name}`}
                        className="text-[#5C5C62] hover:text-[#9B1D2C] p-1 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#5C5C62] mt-1">
                      ไซส์ {item.size} · {item.color}
                    </p>
                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <div className="flex items-center border border-[#E0DFDC] bg-white h-8">
                        <button
                          type="button"
                          onClick={() => void updateCartQty(item.id, item.quantity - 1)}
                          aria-label="ลดจำนวน"
                          className="w-7 h-full flex items-center justify-center hover:bg-[#ECEBE8] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-mono-num text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => void updateCartQty(item.id, item.quantity + 1)}
                          aria-label="เพิ่มจำนวน"
                          className="w-7 h-full flex items-center justify-center hover:bg-[#ECEBE8] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono-num text-sm font-semibold text-[#141416]">
                        {formatTHB(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E0DFDC] bg-white space-y-4">
            <div className="space-y-1.5 text-sm">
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
              <div className="flex justify-between font-semibold text-[#141416] pt-2 border-t border-[#ECEBE8]">
                <span>ยอดชำระสุทธิ</span>
                <span className="font-mono-num text-base">{formatTHB(cartTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 bg-[#9B1D2C] text-white text-sm font-medium hover:bg-[#141416] transition-colors cursor-pointer"
            >
              {!user
                ? 'ลงทะเบียน / เข้าสู่ระบบเพื่อชำระเงิน'
                : !privateInfo
                ? 'กรอกข้อมูลสมาชิกเพื่อชำระเงิน'
                : 'ดำเนินการชำระเงิน'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
