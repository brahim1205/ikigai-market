import { ShoppingCart } from 'lucide-react';

interface CartButtonProps {
  itemsCount: number;
}

export default function CartButton({ itemsCount }: CartButtonProps) {

  return (
    <a
      href="/cart"
      className="hidden lg:flex fixed bottom-6 right-6 w-14 h-14 bg-[#FE7C04] text-white rounded-full shadow-2xl hover:bg-[#E56F03] transition-all duration-300 hover:scale-110 items-center justify-center cursor-pointer z-30"
    >
      <ShoppingCart className="text-2xl" />
      {itemsCount > 0 && (
        <span className="absolute -top-2 -right-2 w-7 h-7 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg">
          {itemsCount > 9 ? '9+' : itemsCount}
        </span>
      )}
    </a>
  );
}
