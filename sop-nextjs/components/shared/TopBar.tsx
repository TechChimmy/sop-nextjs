'use client';
import { BookOpen, LogOut, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { UserRole } from '@/types';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  sme: 'Subject Matter Expert',
  reviewer: 'Reviewer',
  publisher: 'Publisher',
  consumer: 'Consumer',
};

const ROLE_COLORS: Record<UserRole, string> = {
  admin: 'bg-purple-100 text-purple-700',
  sme: 'bg-blue-100 text-blue-700',
  reviewer: 'bg-green-100 text-green-700',
  publisher: 'bg-amber-100 text-amber-700',
  consumer: 'bg-teal-100 text-teal-700',
};

interface TopBarProps {
  userName: string;
  userRole: UserRole;
}

export default function TopBar({ userName, userRole }: TopBarProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <header className="h-14 bg-white border-b border-brand-border flex items-center justify-between px-6 sticky top-0 z-20">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-7 h-7 bg-primary rounded-lg">
          <BookOpen size={14} className="text-white" />
        </div>
        <span className="font-bold text-gray-900 text-sm tracking-tight">SOP Platform</span>
        <span className="text-gray-300 text-xs">|</span>
        <span className="text-xs text-gray-500">Kaartech</span>
      </div>

      <div className="flex items-center gap-3">
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${ROLE_COLORS[userRole]}`}>
          {ROLE_LABELS[userRole]}
        </span>
        <div className="flex items-center gap-1.5 text-sm text-gray-700">
          <User size={14} className="text-gray-400" />
          <span className="font-medium">{userName}</span>
        </div>
        <button
          onClick={handleLogout}
          className="btn btn-secondary text-xs py-1 px-2.5"
        >
          <LogOut size={13} />
          Sign Out
        </button>
      </div>
    </header>
  );
}
