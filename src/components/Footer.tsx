import { useStore } from '../context/StoreContext';

export function Footer() {
  const { setActivePage, publicSettings } = useStore();

  const go = (page: 'home' | 'shop' | 'story' | 'orders') => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E0DFDC] bg-[#ECEBE8]/60 mt-20">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <p className="font-display text-2xl font-bold tracking-[0.06em] text-[#141416] mb-3">
            DENTELLE
          </p>
          <p className="text-sm text-[#5C5C62] leading-relaxed max-w-xs">
            เสื้อผ้าสตรีทแวร์หญิงดีไซน์คมเข้มที่ผสมผสานความประณีตของลูกไม้ Chantilly
            ออกแบบและตัดเย็บจำนวนจำกัดในกรุงเทพมหานคร
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-semibold text-[#141416] mb-3">การนำทาง</p>
          <div className="flex flex-col items-start gap-2 text-[#5C5C62]">
            <button type="button" onClick={() => go('home')} className="hover:text-[#141416] cursor-pointer">
              หน้าแรก
            </button>
            <button type="button" onClick={() => go('shop')} className="hover:text-[#141416] cursor-pointer">
              สินค้าทั้งหมด
            </button>
            <button type="button" onClick={() => go('story')} className="hover:text-[#141416] cursor-pointer">
              เรื่องราวแบรนด์ & งานลูกไม้
            </button>
            <button type="button" onClick={() => go('orders')} className="hover:text-[#141416] cursor-pointer">
              ติดตามคำสั่งซื้อ
            </button>
          </div>
        </div>

        <div className="space-y-2.5 text-sm text-[#5C5C62]">
          <p className="font-semibold text-[#141416] mb-3">บริการจัดส่ง & การชำระเงิน</p>
          <p>
            จัดส่งฟรีทั่วประเทศเมื่อสั่งซื้อครบ{' '}
            <span className="font-mono-num font-medium text-[#141416]">
              ฿{publicSettings.freeShippingThreshold.toLocaleString('th-TH')}
            </span>
          </p>
          <p>รองรับพร้อมเพย์ QR, โอนเงินผ่านธนาคาร, บัตรเครดิต และเก็บเงินปลายทาง</p>
          <p>ติดต่อสตูดิโอ: hello@dentelle.shop</p>
        </div>
      </div>

      <div className="border-t border-[#E0DFDC] py-5 px-5 md:px-8 max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5C5C62]">
        <span>© 2026 DENTELLE Bangkok. สงวนลิขสิทธิ์</span>
        <span>เข้าชมสินค้าได้อิสระ · ลงทะเบียนสมาชิกเมื่อชำระเงิน</span>
      </div>
    </footer>
  );
}
