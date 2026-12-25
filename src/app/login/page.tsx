import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { currentUser, hasOwner } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (!(await hasOwner())) redirect('/setup');
  if (await currentUser()) redirect('/pairs');
  return <AuthForm mode="login" />;
}
