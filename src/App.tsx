import { ArrowRight } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { BrandStory } from './components/BrandStory';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ImageWithFallback } from './components/ImageWithFallback';
import { OrdersView } from './components/OrdersView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ShopCatalog } from './components/ShopCatalog';
import { StoreProvider, useStore } from './context/StoreContext';
import { HERO_IMAGE } from './data/catalog';

function HomeView() {
  const { setActivePage, products, setSelectedProduct } = useStore();
  const campaignPiece = products.find((p) => p.sku === 'DT-BM-006') || products[0];

  return (
    <>
      {/* 1. Storefront Hero */}
      <section className="relative bg-[#141416] overflow-hidden">
        <div className="relative h-[540px] md:h-[640px] max-w-[1440px] mx-auto">
          <ImageWithFallback
            src={HERO_IMAGE}
            alt="นางแบบสวมแจ็คเก็ตบอมเบอร์สตรีทแวร์แต่งลูกไม้สีดำ DENTELLE Drop 01"
            className="w-full h-full object-cover object-[50%_20%]"
            loading="eager"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#141416]/88 via-[#141416]/35 to-[#141416]/15"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#141416]/75 via-[#141416]/25 to-transparent"
          />

          <div className="absolute inset-0 flex items-end md:items-center">
            <div className="max-w-[1280px] w-full mx-auto px-5 md:px-8 pb-12 md:pb-0">
              <div className="max-w-xl text-white">
                <p className="text-xs font-medium tracking-[0.14em] text-[#ECEBE8] mb-3">
                  DENTELLE · Drop 01 · Bangkok
                </p>
                <h1
                  className="font-display font-semibold tracking-tight leading-[1.08] mb-4"
                  style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.85rem)' }}
                >
                  สตรีทแวร์เท่คมเข้ม
                  <br />
                  ตัดเย็บด้วยลูกไม้ประณีต
                </h1>
                <p className="text-sm md:text-base text-[#ECEBE8]/90 leading-relaxed mb-7 max-w-md">
                  ผ้าคอตตอนน้ำหนักสูง คาร์โก้เทคนิคอล และเดนิมฟอก ผสานลูกไม้ Chantilly สีดำและงาช้าง
                  เข้าชมสินค้าได้ทันที ลงทะเบียนเฉพาะเมื่อชำระเงิน
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('collection');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#141416] text-sm font-semibold hover:bg-[#9B1D2C] hover:text-white transition-colors cursor-pointer"
                  >
                    <span>ช้อปคอลเลกชันนี้</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {campaignPiece && (
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(campaignPiece)}
                      className="text-sm font-medium text-white underline underline-offset-4 hover:text-[#ECEBE8] transition-colors cursor-pointer"
                    >
                      ดูรุ่นที่นางแบบใส่
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Collection Grid */}
      <ShopCatalog compactHeader />

      {/* 3. Craftsmanship / Brand Story Teaser */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 pt-6 pb-4">
        <div className="border-t border-b border-[#E0DFDC] py-14 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5">
            <p className="text-xs font-medium text-[#9B1D2C] mb-2">งานฝีมือ & วัสดุ</p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#141416] tracking-tight leading-tight">
              สมดุลระหว่างความดิบแบบสตรีทและความละเอียดอ่อน
            </h2>
          </div>
          <div className="md:col-span-7 md:pl-8 space-y-5">
            <p className="text-[15px] text-[#5C5C62] leading-relaxed max-w-xl">
              เสื้อผ้าทุกชิ้นออกแบบให้สวมใส่ง่ายในชีวิตประจำวันแต่มีเอกลักษณ์ชัดเจน ด้วยผ้าฟอกน้ำหนัก 280–420 gsm
              จับคู่กับลูกไม้ Chantilly ขอบหยักที่เย็บซ้อนตามจุดโครงสร้างสำคัญอย่างฮู้ด ปลายแขน และชายกระโปรง
            </p>
            <button
              type="button"
              onClick={() => {
                setActivePage('story');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#141416] border-b border-[#141416] pb-1 hover:text-[#9B1D2C] hover:border-[#9B1D2C] transition-colors cursor-pointer"
            >
              <span>อ่านเรื่องราวแบรนด์เพิ่มเติม</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function StorefrontShell() {
  const { activePage, toastMessage } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F4] text-[#141416]">
      <Header />

      <main className="flex-1">
        {activePage === 'home' && <HomeView />}
        {activePage === 'shop' && <ShopCatalog />}
        {activePage === 'story' && <BrandStory />}
        {activePage === 'orders' && <OrdersView />}
        {activePage === 'checkout' && <CheckoutView />}
        {activePage === 'admin' && <AdminDashboard />}
      </main>

      <Footer />

      <ProductDetailModal />
      <CartDrawer />
      <AuthModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-[#141416] text-white px-5 py-3 text-xs font-medium tracking-wide border border-white/15 max-w-[90vw] truncate"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StorefrontShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
