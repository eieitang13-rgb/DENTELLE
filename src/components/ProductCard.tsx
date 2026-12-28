import { Plus } from 'lucide-react';
import { formatTHB } from '../lib/validation';
import { CATEGORY_LABELS, type Product } from '../types';
import { ImageWithFallback } from './ImageWithFallback';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({ product, onSelect, onQuickAdd }: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(product);
          }
        }}
        className="relative aspect-[3/4] bg-[#ECEBE8] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141416]"
      >
        <ImageWithFallback
          src={product.imageUrl}
          alt={product.name}
          objectPosition={product.objectPosition}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />

        <div className="absolute inset-x-0 bottom-0 p-3 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 hidden sm:block">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(product);
            }}
            className="w-full py-2.5 bg-[#141416]/92 text-white text-xs font-medium tracking-wide inline-flex items-center justify-center gap-1.5 hover:bg-[#9B1D2C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isOutOfStock ? 'สินค้าหมดชั่วคราว' : 'เพิ่มลงตะกร้า'}</span>
          </button>
        </div>
      </div>

      <div className="pt-3.5 flex flex-col flex-1">
        <div className="flex items-center gap-2 text-xs text-[#5C5C62] mb-1">
          <span>{CATEGORY_LABELS[product.category]}</span>
          {product.editionTag && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#9B1D2C] font-medium">{product.editionTag}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left text-[15px] font-semibold text-[#141416] leading-snug hover:text-[#9B1D2C] transition-colors cursor-pointer line-clamp-1"
        >
          {product.name}
        </button>

        <div className="mt-auto pt-2 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-[15px] font-semibold text-[#141416]">
              {formatTHB(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price ? (
              <span className="font-mono-num text-xs text-[#5C5C62] line-through">
                {formatTHB(product.compareAtPrice)}
              </span>
            ) : null}
          </div>

          <span className="text-xs text-[#5C5C62] font-mono-num">
            {isOutOfStock ? 'หมด' : `เหลือ ${product.stock}`}
          </span>
        </div>
      </div>
    </article>
  );
}
