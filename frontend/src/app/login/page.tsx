import { AuthPage } from '@/features/auth/AuthPage';
import { safeRedirectPath } from '@/routes/paths';

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  const { from } = await searchParams;
  return <AuthPage mode="login" from={safeRedirectPath(from)} />;
}
