
import { useNavigate } from 'react-router-dom';
import { useWishlistStore } from '../../../store/useWishlistStore';

export default function WishlistButton() {
  const navigate = useNavigate();
  const { getCount } = useWishlistStore();

  return (
    <button
      onClick={() => navigate('/wishlist')}
      className="relative w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
    >
      <i className="ri-heart-line text-xl text-gray-700"></i>
      {getCount() > 0 && (
        <span className="absolute -top-1 -right-1 bg-[#FE7C04] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
          {getCount() > 9 ? '9+' : getCount()}
        </span>
      )}
    </button>
  );
}
