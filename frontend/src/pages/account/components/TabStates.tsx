import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';

export function TabSpinner() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />
      ))}
    </div>
  );
}

interface EmptyStateProps {
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;
  title: string;
  message: string;
  actionLabel: string;
  actionPath: string;
}

export function EmptyState({ icon: Icon, title, message, actionLabel, actionPath }: EmptyStateProps) {
  return (
    <div className="rounded-3xl bg-white px-6 py-14 text-center ring-1 ring-gray-900/5">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gray-100">
        <Icon className="h-6 w-6 text-gray-400" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-semibold text-gray-900">{title}</h3>
      <p className="mt-1 text-sm text-gray-500">{message}</p>
      <Link
        to={actionPath}
        className="mt-6 inline-flex h-11 items-center rounded-full bg-gray-900 px-5 text-sm font-semibold text-white hover:bg-gray-800"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
