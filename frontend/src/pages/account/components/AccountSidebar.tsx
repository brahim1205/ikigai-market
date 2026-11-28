import { LogOut } from 'lucide-react';

export type AccountTab = 'orders' | 'favorites' | 'reviews' | 'profile';

const TABS: Array<{ id: AccountTab; label: string }> = [
  { id: 'orders', label: 'Commandes' },
  { id: 'favorites', label: 'Favoris' },
  { id: 'reviews', label: 'Mes avis' },
  { id: 'profile', label: 'Profil et sécurité' },
];

interface AccountSidebarProps {
  activeTab: AccountTab;
  onTabChange: (tab: AccountTab) => void;
  onLogout: () => void;
}

/** Onglets de l'espace client (rangée horizontale, défilante sur mobile). */
export default function AccountSidebar({ activeTab, onTabChange, onLogout }: AccountSidebarProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-gray-200">
      <nav aria-label="Espace client" className="snap-row -mb-px gap-1 pb-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold transition ${
              activeTab === tab.id ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <button
        type="button"
        onClick={onLogout}
        className="hidden shrink-0 items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 sm:inline-flex"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Déconnexion
      </button>
    </div>
  );
}
