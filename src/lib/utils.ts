import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatDistanceToNow, format, isBefore, differenceInDays } from 'date-fns';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), 'MMM dd, yyyy');
}

export function formatRelativeDate(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function getDaysUntilDeadline(deadline: string | Date): number {
  return differenceInDays(new Date(deadline), new Date());
}

export function isExpired(deadline: string | Date): boolean {
  return isBefore(new Date(deadline), new Date());
}

export function isClosingSoon(deadline: string | Date): boolean {
  const days = getDaysUntilDeadline(deadline);
  return days <= 7 && days > 0;
}

export function getMatchColor(score: number): string {
  if (score >= 80) return 'text-green-600 bg-green-50';
  if (score >= 60) return 'text-blue-600 bg-blue-50';
  if (score >= 40) return 'text-yellow-600 bg-yellow-50';
  return 'text-red-600 bg-red-50';
}

export function getStatusBadge(status: string) {
  const statusConfig: Record<string, { color: string; label: string }> = {
    'active': { color: 'bg-green-100 text-green-700', label: 'Active' },
    'closing-soon': { color: 'bg-orange-100 text-orange-700', label: 'Closing Soon' },
    'expired': { color: 'bg-red-100 text-red-700', label: 'Expired' },
    'new': { color: 'bg-blue-100 text-blue-700', label: 'New' },
    'trending': { color: 'bg-purple-100 text-purple-700', label: 'Trending' },
  };
  return statusConfig[status] || { color: 'bg-gray-100 text-gray-700', label: status };
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}

export function generateAvatarUrl(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=fff&bold=true&size=128`;
}