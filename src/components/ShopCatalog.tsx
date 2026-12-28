import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORY_LABELS, type Product, type ProductCategory } from '../types';
import { ProductCard } from './ProductCard';

interface ShopCatalogProps {
  compactHeader?: boolean;
}

export function ShopCatalog({ compactHeader = false }: ShopCatalogProps) {
  const { products, catalogLoading, setSelectedProduct, addToCart } = useStore();
  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');

  const visibleProducts = useMemo(() => {
    const active = products.filter((p) => p.isActive);
    const filtered = active.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price_asc') return [...filtered].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...filtered].sort((a, b) => b.price - a.price);
    return filtered;
  }, [category, products, searchQuery, sortBy]);

  const handleQuickAdd = (product: Product) => {
    void addToCart(product, product.sizes[0] || 'M', product.colors[0] || 'ดำ', 1);
  };

  const categories: ('all' | ProductCategory)[] = ['all', 'outerwear', 'tops', 'bottoms', 'skirts'];

  return (
    <section
      id="collection"
      className={`max-w-[1280px] mx-auto px-5 md:px-8 ${compactHeader ? 'py-16 md:py-20' : 'py-12'}`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E0DFDC] mb-8">
        <div>
          <p className="text-xs font-medium text-[#9B1D2C] mb-1">Drop 01 · 2026</p>
          {compactHeader ? (
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#141416] tracking-tight">
              คอลเลกชันสตรีทแวร์แต่งลูกไม้
            </h2>
          ) : (
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#141416] tracking-tight">
              สินค้าทั้งหมด
            </h1>
          )}
        </div>

        <p className="text-xs text-[#5C5C62] font-mono-num">
          แสดง {visibleProducts.length} รายการ · เข้าชมได้โดยไม่ต้องลงทะเบียน
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
        <div className="flex items-center gap-1 p-1 bg-[#ECEBE8] overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-white text-[#141416]'
                  : 'text-[#5C5C62] hover:text-[#141416]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5C5C62] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อรุ่น หรือ SKU..."
              className="w-full sm:w-60 h-10 pl-9 pr-3 bg-white border border-[#E0DFDC] text-sm focus:outline-none focus:border-[#141416]"
            />
          </div>

          <select
            aria-label="เรียงลำดับสินค้า"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
            className="h-10 px-3 bg-white border border-[#E0DFDC] text-xs font-medium text-[#141416] focus:outline-none focus:border-[#141416]"
          >
            <option value="featured">แนะนำสำหรับคุณ</option>
            <option value="price_asc">ราคา: ต่ำไปสูง</option>
            <option value="price_desc">ราคา: สูงไปต่ำ</option>
          </select>
        </div>
      </div>

      {catalogLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[3/4] bg-[#ECEBE8] animate-pulse" />
              <div className="h-4 w-2/3 bg-[#ECEBE8] animate-pulse" />
              <div className="h-4 w-1/3 bg-[#ECEBE8] animate-pulse" />
            </div>
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="py-16 text-center border border-[#E0DFDC] bg-white">
          <p className="text-sm font-medium text-[#141416] mb-1">ไม่พบสินค้าที่ตรงกับคำค้นหา</p>
          <p className="text-xs text-[#5C5C62] mb-4">ลองเปลี่ยนหมวดหมู่หรือล้างคำค้นหา</p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 border border-[#E0DFDC] text-xs font-medium text-[#141416] hover:border-[#141416] cursor-pointer"
          >
            แสดงสินค้าทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={setSelectedProduct}
              onQuickAdd={handleQuickAdd}
            />
          ))}
        </div>
      )}
    </section>
  );
}
