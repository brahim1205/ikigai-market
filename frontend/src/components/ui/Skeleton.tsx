import { CSSProperties } from 'react';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  animation?: 'pulse' | 'wave' | 'none';
}

export function Skeleton({
  width = '100%',
  height = '1rem',
  borderRadius = '0.375rem',
  className = '',
  variant = 'text',
  animation = 'pulse',
}: SkeletonProps) {
  const variantStyles = {
    text: 'rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  const animationStyles = {
    pulse: 'animate-pulse',
    wave: 'animate-shimmer',
    none: '',
  };

  const style: CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
  };

  return (
    <div
      className={`
        bg-gray-200 ${variantStyles[variant]} ${animationStyles[animation]} ${className}
      `}
      style={style}
    />
  );
}

// Pre-defined skeleton components for common patterns
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          width={i === lines - 1 ? '60%' : '100%'}
          height="1rem"
          animation="pulse"
        />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
      <div className="flex gap-4">
        <Skeleton
          width="100px"
          height="100px"
          variant="rectangular"
          animation="pulse"
        />
        <div className="flex-1 space-y-3">
          <Skeleton width="60%" height="1.25rem" animation="pulse" />
          <Skeleton width="40%" height="1rem" animation="pulse" />
          <Skeleton width="30%" height="1.5rem" animation="pulse" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonProductCard() {
  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group">
      <div className="relative">
        <Skeleton
          width="100%"
          height="256px"
          variant="rectangular"
          animation="pulse"
        />
        <div className="absolute top-3 left-3">
          <Skeleton width="60px" height="24px" borderRadius="9999px" animation="pulse" />
        </div>
        <div className="absolute top-3 right-3">
          <Skeleton width="40px" height="40px" variant="circular" animation="pulse" />
        </div>
      </div>

      <div className="p-4">
        <Skeleton width="100%" height="20px" animation="pulse" className="mb-2" />
        <Skeleton width="80%" height="20px" animation="pulse" className="mb-3" />

        <div className="flex items-center gap-2 mb-3">
          <Skeleton width="16px" height="16px" variant="circular" animation="pulse" />
          <Skeleton width="24px" height="14px" animation="pulse" />
          <Skeleton width="20px" height="14px" animation="pulse" />
        </div>

        <div className="flex items-center gap-2 mb-4">
          <Skeleton width="80px" height="24px" animation="pulse" />
          <Skeleton width="60px" height="16px" animation="pulse" />
        </div>
      </div>

      <div className="px-4 pb-4">
        <Skeleton width="100%" height="48px" borderRadius="8px" animation="pulse" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex gap-4 border-b border-gray-200 pb-3">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} width={`${100 / cols}%`} height="1rem" animation="pulse" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex gap-4 py-2">
          {Array.from({ length: cols }).map((_, colIndex) => (
            <Skeleton
              key={colIndex}
              width={`${100 / cols}%`}
              height="2.5rem"
              animation="pulse"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="px-4 py-4">
        <Skeleton width="16px" height="16px" animation="pulse" />
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <Skeleton width="48px" height="48px" variant="rectangular" borderRadius="4px" animation="pulse" />
          <div>
            <Skeleton width="120px" height="16px" animation="pulse" className="mb-1" />
            <Skeleton width="80px" height="12px" animation="pulse" />
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <Skeleton width="60px" height="16px" animation="pulse" />
      </td>
      <td className="px-4 py-4">
        <Skeleton width="40px" height="16px" animation="pulse" />
      </td>
      <td className="px-4 py-4">
        <div>
          <Skeleton width="50px" height="16px" animation="pulse" className="mb-1" />
          <Skeleton width="40px" height="12px" animation="pulse" />
        </div>
      </td>
      <td className="px-4 py-4">
        <Skeleton width="60px" height="16px" animation="pulse" />
      </td>
      <td className="px-4 py-4">
        <Skeleton width="32px" height="32px" variant="circular" animation="pulse" />
      </td>
    </tr>
  );
}

export function SkeletonButton() {
  return <Skeleton width="120px" height="2.75rem" borderRadius="0.5rem" animation="pulse" />;
}

export function SkeletonAvatar() {
  return <Skeleton width="40px" height="40px" variant="circular" animation="pulse" />;
}

export function SkeletonInput() {
  return <Skeleton width="100%" height="2.75rem" borderRadius="0.5rem" animation="pulse" />;
}

export function SkeletonCartItem() {
  return (
    <div className="p-3 sm:p-6 flex gap-3 sm:gap-4">
      <Skeleton width="64px" height="64px" variant="rectangular" borderRadius="8px" animation="pulse" className="flex-shrink-0 sm:w-24 sm:h-24" />
      <div className="flex-1 min-w-0">
        <Skeleton width="60%" height="20px" animation="pulse" className="mb-1" />
        <Skeleton width="40%" height="16px" animation="pulse" className="mb-2 sm:mb-3" />
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
          <Skeleton width="120px" height="32px" borderRadius="8px" animation="pulse" />
          <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
            <Skeleton width="60px" height="20px" animation="pulse" />
            <Skeleton width="32px" height="32px" variant="circular" animation="pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SkeletonCartSummary() {
  return (
    <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 lg:sticky lg:top-24">
      <Skeleton width="120px" height="24px" animation="pulse" className="mb-4 sm:mb-6" />
      <div className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
        <div className="flex items-center justify-between">
          <Skeleton width="80px" height="16px" animation="pulse" />
          <Skeleton width="60px" height="16px" animation="pulse" />
        </div>
        <div className="flex items-center justify-between">
          <Skeleton width="60px" height="16px" animation="pulse" />
          <Skeleton width="50px" height="16px" animation="pulse" />
        </div>
        <Skeleton width="100%" height="12px" animation="pulse" />
      </div>
      <div className="border-t border-gray-200 pt-3 sm:pt-4 mb-4 sm:mb-6">
        <div className="flex items-center justify-between">
          <Skeleton width="40px" height="20px" animation="pulse" />
          <Skeleton width="80px" height="24px" animation="pulse" />
        </div>
      </div>
      <Skeleton width="100%" height="48px" borderRadius="8px" animation="pulse" className="mb-2 sm:mb-3" />
      <div className="flex items-center justify-center gap-2">
        <Skeleton width="16px" height="16px" variant="circular" animation="pulse" />
        <Skeleton width="120px" height="14px" animation="pulse" />
      </div>
    </div>
  );
}

export default Skeleton;

