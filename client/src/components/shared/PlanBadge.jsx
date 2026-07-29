import { User, Crown, Shield } from 'lucide-react';

const planConfig = {
  free: { icon: User, label: 'Free', class: 'bg-gray-100 text-gray-600 dark:bg-[#1E293B] dark:text-[#94A3B8]' },
  pro: { icon: Crown, label: 'Pro', class: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  admin: { icon: Shield, label: 'Admin', class: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
};

export default function PlanBadge({ plan = 'free', showIcon = true, className = '' }) {
  const config = planConfig[plan] || planConfig.free;
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${config.class} ${className}`}>
      {showIcon && <Icon className="h-3 w-3" />}
      {config.label}
    </span>
  );
}
