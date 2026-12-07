import { RecruiterDashboardPage } from '@/features/dashboard/RecruiterDashboardPage';

/** Server Component: lee ?opening=<id> de la URL y se lo pasa al dashboard (que es de cliente). */
export default async function Page({ searchParams }: { searchParams: Promise<{ opening?: string | string[] }> }) {
  const { opening } = await searchParams;
  return <RecruiterDashboardPage requestedOpening={typeof opening === 'string' ? opening : null} />;
}
