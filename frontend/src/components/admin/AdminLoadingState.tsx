import React from 'react';

interface AdminLoadingStateProps {
  message?: string;
}

export function AdminLoadingState({ message = "Chargement..." }: AdminLoadingStateProps) {
  return (
    <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
      <div className="text-center">
        <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
        <p className="mt-4 text-gray-600 text-sm">{message}</p>
      </div>
    </div>
  );
}