import { useStore } from '../context/StoreContext';
import { HERO_IMAGE } from '../data/catalog';
import { ImageWithFallback } from './ImageWithFallback';

export function BrandStory() {
  const { setActivePage } = useStore();

  return (
    <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-14 space-y-16">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-6 space-y-5">
          <p className="text-xs font-medium text-[#9B1D2C]">เรื่องราวของ DENTELLE</p>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#141416] leading-tight tracking-tight">
            เมื่อโครงสร้างสตรีทที่แข็งแกร่ง มาบรรจบกับความละเอียดของลูกไม้
          </h1>
          <p className="text-[15px] text-[#5C5C62] leading-relaxed">
            DENTELLE เกิดจากความตั้งใจที่จะทลายเส้นแบ่งระหว่างความเท่แบบเมืองใหญ่กับความอ่อนหวานของงานลูกไม้
            ทุกชิ้นในคอลเลกชัน Drop 01 ใช้ผ้าคอตตอนน้ำหนักสูงและไนลอนเทคนิคอลสีเข้ม
            ตัดกับลูกไม้ Chantilly สีดำและงาช้างที่เย็บซ้อนด้วยมือในสตูดิโอกรุงเทพฯ
          </p>
          <button
            type="button"
            onClick={() => {
              setActivePage('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-6 py-3 bg-[#141416] text-white text-sm font-medium hover:bg-[#9B1D2C] transition-colors cursor-pointer"
          >
            สำรวจคอลเลกชัน Drop 01
          </button>
        </div>

        <div className="md:col-span-6 aspect-[4/3] bg-[#ECEBE8] overflow-hidden">
          <ImageWithFallback
            src={HERO_IMAGE}
            alt="แคมเปญสตรีทแวร์แต่งลูกไม้ DENTELLE"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 border-t border-[#E0DFDC]">
        <div>
          <p className="font-mono-num text-xs text-[#5C5C62] mb-2">01.</p>
          <h2 className="text-base font-semibold text-[#141416] mb-2">ผ้าและวัสดุหนักแน่น</h2>
          <p className="text-sm text-[#5C5C62] leading-relaxed">
            คัดเลือกผ้าคอตตอนฟอกน้ำหนัก 280–420 gsm และเดนิม 12oz เพื่อทรงเสื้อโอเวอร์ไซส์ที่ทิ้งตัวสวยและสวมใส่ได้ยาวนาน
          </p>
        </div>
        <div>
          <p className="font-mono-num text-xs text-[#5C5C62] mb-2">02.</p>
          <h2 className="text-base font-semibold text-[#141416] mb-2">รายละเอียดลูกไม้ตัดขอบ</h2>
          <p className="text-sm text-[#5C5C62] leading-relaxed">
            ลูกไม้ Chantilly ทอละเอียดถูกจัดวางตามจุดโครงสร้าง เช่น ขอบฮู้ด ปลายแขน ตะเข็บข้างคาร์โก้ และชายกระโปรงอสมมาตร
          </p>
        </div>
        <div>
          <p className="font-mono-num text-xs text-[#5C5C62] mb-2">03.</p>
          <h2 className="text-base font-semibold text-[#141416] mb-2">ผลิตจำนวนจำกัด</h2>
          <p className="text-sm text-[#5C5C62] leading-relaxed">
            เสื้อผ้าแต่ละรุ่นตัดเย็บในจำนวนจำกัดต่อรอบดรอป เพื่อให้ทุกชิ้นยังคงเอกลักษณ์และความประณีตในทุกฝีเข็ม
          </p>
        </div>
      </div>
    </section>
  );
}
