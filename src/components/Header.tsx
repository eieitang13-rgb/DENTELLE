import { ShoppingBag, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import type { ActivePage } from '../types';

export function Header() {
  const {
    activePage,
    setActivePage,
    cartCount,
    setIsCartOpen,
    user,
    isAdmin,
    openAuthModal,
    logout,
    publicSettings,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (page: ActivePage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinkClass = (page: ActivePage) =>
    `whitespace-nowrap shrink-0 text-sm transition-colors cursor-pointer pb-0.5 ${
      activePage === page
        ? 'text-[#141416] font-semibold border-b border-[#141416]'
        : 'text-[#5C5C62] font-medium hover:text-[#141416]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#F7F6F4]/95 backdrop-blur-sm border-b border-[#E0DFDC]">
      {publicSettings.announcement && (
        <div className="bg-[#141416] text-[#F7F6F4] text-xs py-1.5 px-4 text-center truncate">
          {publicSettings.announcement}
        </div>
      )}

      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark (single text element) */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="font-display text-2xl font-bold tracking-[0.06em] text-[#141416] whitespace-nowrap shrink-0 cursor-pointer"
        >
          DENTELLE
        </button>

        {/* Zone 2: 4-5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="เมนูหลัก">
          <button type="button" onClick={() => navigate('home')} className={navLinkClass('home')}>
            หน้าแรก
          </button>
          <button type="button" onClick={() => navigate('shop')} className={navLinkClass('shop')}>
            สินค้าทั้งหมด
          </button>
          <button type="button" onClick={() => navigate('story')} className={navLinkClass('story')}>
            เรื่องราว
          </button>
          {user && (
            <button type="button" onClick={() => navigate('orders')} className={navLinkClass('orders')}>
              คำสั่งซื้อ
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className={`whitespace-nowrap shrink-0 text-sm transition-colors cursor-pointer pb-0.5 ${
                activePage === 'admin'
                  ? 'text-[#9B1D2C] font-semibold border-b border-[#9B1D2C]'
                  : 'text-[#9B1D2C] font-medium hover:text-[#141416]'
              }`}
            >
              แอดมิน
            </button>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => void logout()}
              className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5C5C62] hover:text-[#141416] transition-colors cursor-pointer"
            >
              ออกจากระบบ
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5C5C62] hover:text-[#141416] transition-colors cursor-pointer"
            >
              เข้าสู่ระบบ
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#141416] text-white text-xs font-medium hover:bg-[#9B1D2C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`เปิดตะกร้าสินค้า มี ${cartCount} ชิ้น`}
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.75]" />
            <span>ตะกร้า</span>
            <span className="font-mono-num">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 text-[#141416] cursor-pointer"
            aria-label="เปิดเมนูนำทาง"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E0DFDC] bg-[#F7F6F4] px-5 py-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-left py-2 text-sm font-medium text-[#141416] border-b border-[#ECEBE8]"
          >
            หน้าแรก
          </button>
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="text-left py-2 text-sm font-medium text-[#141416] border-b border-[#ECEBE8]"
          >
            สินค้าทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => navigate('story')}
            className="text-left py-2 text-sm font-medium text-[#141416] border-b border-[#ECEBE8]"
          >
            เรื่องราว
          </button>
          {user && (
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="text-left py-2 text-sm font-medium text-[#141416] border-b border-[#ECEBE8]"
            >
              คำสั่งซื้อของฉัน
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="text-left py-2 text-sm font-semibold text-[#9B1D2C] border-b border-[#ECEBE8]"
            >
              ระบบจัดการแอดมิน
            </button>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                void logout();
              }}
              className="text-left py-2 text-sm font-medium text-[#5C5C62]"
            >
              ออกจากระบบ
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openAuthModal('login');
              }}
              className="text-left py-2 text-sm font-semibold text-[#141416]"
            >
              เข้าสู่ระบบ / ลงทะเบียน
            </button>
          )}
        </div>
      )}
    </header>
  );
}
