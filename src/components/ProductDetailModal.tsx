import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatTHB } from '../lib/validation';
import { CATEGORY_LABELS } from '../types';
import { ImageWithFallback } from './ImageWithFallback';

export function ProductDetailModal() {
  const {
    selectedProduct,
    setSelectedProduct,
    addToCart,
    user,
    privateInfo,
    openAuthModal,
    setActivePage,
    setIsCartOpen,
  } = useStore();

  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (selectedProduct) {
      setSize(selectedProduct.sizes[0] || 'M');
      setColor(selectedProduct.colors[0] || 'ดำ');
      setQty(1);
    }
  }, [selectedProduct]);

  useEffect(() => {
    if (!selectedProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProduct, setSelectedProduct]);

  if (!selectedProduct) return null;

  const isOutOfStock = selectedProduct.stock <= 0;

  const handleAdd = async () => {
    if (isOutOfStock) return;
    await addToCart(selectedProduct, size, color, qty);
    setSelectedProduct(null);
  };

  const handleBuyNow = async () => {
    if (isOutOfStock) return;
    await addToCart(selectedProduct, size, color, qty);
    setSelectedProduct(null);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={selectedProduct.name}
      onClick={() => setSelectedProduct(null)}
    >
      <div
        className="relative bg-[#F7F6F4] w-full max-w-[960px] max-h-screen sm:max-h-[92vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 border border-[#E0DFDC]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setSelectedProduct(null)}
          aria-label="ปิดรายละเอียดสินค้า"
          className="absolute right-4 top-4 z-10 w-9 h-9 bg-[#F7F6F4]/90 border border-[#E0DFDC] flex items-center justify-center text-[#141416] hover:bg-[#141416] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Product Gallery */}
        <div className="bg-[#ECEBE8] aspect-[3/4] md:aspect-auto md:min-h-[560px]">
          <ImageWithFallback
            src={selectedProduct.imageUrl}
            alt={selectedProduct.name}
            objectPosition={selectedProduct.objectPosition}
            className="w-full h-full object-cover"
            loading="eager"
          />
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="p-6 md:p-9 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#5C5C62] mb-2">
              <span className="font-mono-num">{selectedProduct.sku}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[selectedProduct.category]}</span>
              {selectedProduct.editionTag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9B1D2C] font-medium">{selectedProduct.editionTag}</span>
                </>
              )}
            </div>

            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#141416] tracking-tight mb-3">
              {selectedProduct.name}
            </h2>

            <div className="flex items-baseline gap-3 mb-5 pb-5 border-b border-[#E0DFDC]">
              <span className="font-mono-num text-2xl font-semibold text-[#141416]">
                {formatTHB(selectedProduct.price)}
              </span>
              {selectedProduct.compareAtPrice &&
              selectedProduct.compareAtPrice > selectedProduct.price ? (
                <span className="font-mono-num text-sm text-[#5C5C62] line-through">
                  {formatTHB(selectedProduct.compareAtPrice)}
                </span>
              ) : null}
              <span className="ml-auto text-xs text-[#5C5C62]">
                {isOutOfStock ? 'สินค้าหมด' : `มีสินค้า ${selectedProduct.stock} ชิ้น`}
              </span>
            </div>

            <p className="text-sm text-[#141416]/85 leading-relaxed mb-5">
              {selectedProduct.description}
            </p>

            {(selectedProduct.laceDetail || selectedProduct.fabric) && (
              <dl className="space-y-2 text-xs mb-6 pb-5 border-b border-[#E0DFDC]">
                {selectedProduct.laceDetail && (
                  <div>
                    <dt className="text-[#5C5C62] mb-0.5">รายละเอียดลูกไม้</dt>
                    <dd className="text-[#141416] font-medium">{selectedProduct.laceDetail}</dd>
                  </div>
                )}
                {selectedProduct.fabric && (
                  <div>
                    <dt className="text-[#5C5C62] mb-0.5">เนื้อผ้าหลัก</dt>
                    <dd className="text-[#141416] font-medium">{selectedProduct.fabric}</dd>
                  </div>
                )}
              </dl>
            )}

            {/* Color Selection */}
            <div className="mb-5">
              <p className="text-xs font-medium text-[#5C5C62] mb-2">
                สี: <span className="text-[#141416]">{color}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      color === c
                        ? 'border-[#141416] bg-[#141416] text-white'
                        : 'border-[#E0DFDC] bg-white text-[#141416] hover:border-[#141416]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selection */}
            <div className="mb-6">
              <p className="text-xs font-medium text-[#5C5C62] mb-2">
                ไซส์: <span className="text-[#141416] font-mono-num">{size}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`min-w-[44px] px-3 py-2 text-xs font-mono-num font-medium border transition-colors cursor-pointer ${
                      size === s
                        ? 'border-[#141416] bg-[#141416] text-white'
                        : 'border-[#E0DFDC] bg-white text-[#141416] hover:border-[#141416]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-[#E0DFDC] bg-white h-11">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center text-[#141416] hover:bg-[#ECEBE8] cursor-pointer"
                  aria-label="ลดจำนวน"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-mono-num text-sm font-medium">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, selectedProduct.stock), q + 1))}
                  className="w-10 h-full flex items-center justify-center text-[#141416] hover:bg-[#ECEBE8] cursor-pointer"
                  aria-label="เพิ่มจำนวน"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => void handleAdd()}
                className="flex-1 h-11 bg-[#141416] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2a2a2e] transition-colors disabled:opacity-45 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? 'สินค้าหมด' : 'เพิ่มลงตะกร้า'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => void handleBuyNow()}
              className="w-full h-11 border border-[#9B1D2C] text-[#9B1D2C] hover:bg-[#9B1D2C] hover:text-white text-sm font-medium transition-colors disabled:opacity-45 cursor-pointer"
            >
              สั่งซื้อทันที
            </button>
            {!user && (
              <p className="text-[12px] text-[#5C5C62] text-center">
                หยิบใส่ตะกร้าได้ทันที · ระบบจะให้ลงทะเบียนสมาชิกเมื่อกดชำระเงิน
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
