interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

export function Skeleton({ 
  className = '', 
  variant = 'rectangular',
  width,
  height 
}: SkeletonProps) {
  const variantClasses = {
    text: 'rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  const style: React.CSSProperties = {
    width: width || '100%',
    height: height || (variant === 'text' ? '1em' : '100%'),
  };

  return (
    <div
      className={`skeleton ${variantClasses[variant]} ${className}`}
      style={style}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton variant="circular" width={44} height={44} />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" width="60%" height={16} />
          <Skeleton variant="text" width="40%" height={12} />
        </div>
      </div>
      <div className="space-y-2 pt-2 border-t border-[var(--border)]">
        <Skeleton variant="text" width="100%" height={14} />
        <Skeleton variant="text" width="80%" height={14} />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <tr className="border-b border-[var(--border)]">
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="py-3 px-4">
          <Skeleton variant="text" width={i === 0 ? '80%' : '60%'} height={16} />
        </td>
      ))}
    </tr>
  );
}

export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
      <table className="w-full">
        <thead>
          <tr className="bg-[var(--bg-card)] border-b border-[var(--border)]">
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="px-4 py-3 text-left">
                <Skeleton variant="text" width={i === 0 ? '80%' : '60%'} height={14} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIdx) => (
            <TableRowSkeleton key={rowIdx} columns={columns} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatsCardSkeleton() {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 mb-2">
        <Skeleton variant="circular" width={20} height={20} />
        <Skeleton variant="text" width={80} height={14} />
      </div>
      <Skeleton variant="text" width={100} height={28} />
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="card p-6 space-y-5">
      <div className="space-y-2">
        <Skeleton variant="text" width={100} height={14} />
        <Skeleton variant="rectangular" width="100%" height={42} />
      </div>
      <div className="space-y-2">
        <Skeleton variant="text" width={100} height={14} />
        <Skeleton variant="rectangular" width="100%" height={42} />
      </div>
      <div className="space-y-2">
        <Skeleton variant="text" width={100} height={14} />
        <Skeleton variant="rectangular" width="100%" height={100} />
      </div>
      <div className="flex gap-3 pt-2">
        <Skeleton variant="rectangular" width={100} height={40} />
        <Skeleton variant="rectangular" width={100} height={40} />
      </div>
    </div>
  );
}
