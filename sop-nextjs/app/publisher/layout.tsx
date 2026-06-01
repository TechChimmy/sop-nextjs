import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import TopBar from '@/components/shared/TopBar';

export default async function PublisherLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || (session.role !== 'publisher' && session.role !== 'admin')) redirect('/login');

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <TopBar userName={session.name} userRole={session.role} />
      {children}
    </div>
  );
}
