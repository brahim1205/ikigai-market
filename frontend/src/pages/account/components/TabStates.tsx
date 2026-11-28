import { useNavigate } from 'react-router-dom';

export function TabSpinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand"></div>
    </div>
  );
}

interface EmptyStateProps {
  icon: string;
  title: string;
  message: string;
  actionLabel: string;
  actionPath: string;
}

export function EmptyState({ icon, title, message, actionLabel, actionPath }: EmptyStateProps) {
  const navigate = useNavigate();
  return (
    <div className="text-center py-12">
      <i className={`${icon} text-6xl text-gray-300 mb-4`}></i>
      <h3 className="text-lg font-medium text-gray-600 mb-2">{title}</h3>
      <p className="text-gray-500 mb-6">{message}</p>
      <button
        onClick={() => navigate(actionPath)}
        className="px-6 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer"
      >
        {actionLabel}
      </button>
    </div>
  );
}
