import { ProtectedRoute } from '@/routes/ProtectedRoute';

export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute allowedRoles={['Candidate']}>{children}</ProtectedRoute>;
}
