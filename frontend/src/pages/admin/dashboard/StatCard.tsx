interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  iconClass: string;
  footer: string;
}

export default function StatCard({ label, value, icon, iconClass, footer }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-sm font-medium text-gray-600">{label}</span>
          <div className="text-3xl font-bold text-gray-900 mt-1">{value}</div>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${iconClass}`}>
          <i className={`${icon} text-xl`}></i>
        </div>
      </div>
      <div className="text-sm text-gray-500 font-medium">{footer}</div>
    </div>
  );
}
