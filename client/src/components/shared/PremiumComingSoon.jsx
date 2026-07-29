import { Lock } from 'lucide-react';

export default function PremiumComingSoon({ feature = 'This feature', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-800 ${className}`}>
      <Lock className="h-3 w-3" />
      Premium
    </span>
  );
}
