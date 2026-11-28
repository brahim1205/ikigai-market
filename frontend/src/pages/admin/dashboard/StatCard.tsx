interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  iconClass: string;
  footer: string;
}

export default function StatCard({ label, value, icon, iconClass, footer }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">{label}</span>
          <div className="text-3xl font-bold text-gray-800 mt-1">{value}</div>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${iconClass}`}>
          <i className={`${icon} text-xl`}></i>
        </div>
      </div>
      <div className="text-sm text-gray-500 font-medium">{footer}</div>
    </div>
  );
}
