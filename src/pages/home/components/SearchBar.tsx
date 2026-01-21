
interface SearchBarProps {
  onSearchClick?: () => void;
}

export default function SearchBar({ onSearchClick }: SearchBarProps) {
  return (
    <div className="w-full mb-8">
      <div className="relative">
        <i className="ri-search-line absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xl"></i>
        <input
          type="text"
          placeholder="Rechercher des produits..."
          onClick={onSearchClick}
          readOnly
          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent cursor-pointer"
        />
      </div>
    </div>
  );
}
