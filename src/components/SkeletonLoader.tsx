import { cn } from '@/lib/utils';

interface SkeletonLoaderProps {
  type: 'card' | 'page' | 'dashboard' | 'profile';
}

export default function SkeletonLoader({ type }: SkeletonLoaderProps) {
  if (type === 'page') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (type === 'dashboard') {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-64 rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton h-32 rounded-2xl"></div>
          ))}
        </div>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-64 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'card') {
    return (
      <div className="glass-card p-4">
        <div className="flex items-start space-x-3 mb-3">
          <div className="skeleton w-10 h-10 rounded-lg"></div>
          <div className="flex-1">
            <div className="skeleton h-5 w-3/4 rounded mb-2"></div>
            <div className="skeleton h-4 w-1/2 rounded"></div>
          </div>
        </div>
        <div className="space-y-2">
          <div className="skeleton h-3 w-full rounded"></div>
          <div className="skeleton h-3 w-2/3 rounded"></div>
        </div>
        <div className="flex gap-2 mt-3">
          <div className="skeleton h-6 w-16 rounded-md"></div>
          <div className="skeleton h-6 w-16 rounded-md"></div>
        </div>
      </div>
    );
  }

  return null;
}