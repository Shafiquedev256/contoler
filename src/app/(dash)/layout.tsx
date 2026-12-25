import { redirect } from 'next/navigation';
import { Nav } from '@/components/Nav';
import { currentUser, hasOwner } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!(await hasOwner())) redirect('/setup');
  if (!(await currentUser())) redirect('/login');
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-5">{children}</main>
    </>
  );
}
