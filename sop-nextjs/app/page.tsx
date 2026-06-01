import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function RootPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  if (session.role === 'admin') redirect('/admin');
  if (session.role === 'sme') redirect('/sme');
  if (session.role === 'reviewer') redirect('/reviewer');
  if (session.role === 'publisher') redirect('/publisher');
  if (session.role === 'consumer') redirect('/consumer');
  redirect('/login');
}

