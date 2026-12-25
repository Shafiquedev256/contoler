import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { getSetupCode, hasOwner } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function SetupPage() {
  if (await hasOwner()) redirect('/login');
  await getSetupCode(); // prints the code to the server log
  return <AuthForm mode="setup" />;
}
