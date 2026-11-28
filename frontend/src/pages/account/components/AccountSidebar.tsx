export type AccountTab = 'profile' | 'orders' | 'favorites' | 'reviews' | 'security';

const TABS: Array<{ id: AccountTab; label: string; icon: string }> = [
  { id: 'profile', label: 'Profil', icon: 'ri-user-settings-line' },
  { id: 'orders', label: 'Mes Commandes', icon: 'ri-shopping-bag-line' },
  { id: 'favorites', label: 'Favoris', icon: 'ri-heart-line' },
  { id: 'reviews', label: 'Mes avis', icon: 'ri-chat-quote-line' },
  { id: 'security', label: 'Sécurité', icon: 'ri-lock-line' },
];

interface AccountSidebarProps {
  displayName: string;
  email: string;
  activeTab: AccountTab;
  onTabChange: (tab: AccountTab) => void;
  onLogout: () => void;
}

export default function AccountSidebar({ displayName, email, activeTab, onTabChange, onLogout }: AccountSidebarProps) {
  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex flex-col items-center mb-6">
        <div className="w-24 h-24 bg-brand-soft rounded-full flex items-center justify-center mb-4">
          <i className="ri-user-line text-4xl text-brand"></i>
        </div>
        <h3 className="text-lg font-semibold text-gray-800">{displayName}</h3>
        <p className="text-sm text-gray-500">{email}</p>
      </div>

      <nav className="space-y-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors cursor-pointer ${
              activeTab === tab.id ? 'bg-brand-soft text-brand' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <i className={`${tab.icon} text-xl`}></i>
            <span className="font-medium">{tab.label}</span>
          </button>
        ))}
      </nav>

      <button
        onClick={onLogout}
        className="w-full mt-6 flex items-center justify-center gap-2 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
      >
        <i className="ri-logout-box-line text-xl"></i>
        <span className="font-medium">Déconnexion</span>
      </button>
    </div>
  );
}
