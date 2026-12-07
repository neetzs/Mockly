import { ProtectedRoute } from '@/routes/ProtectedRoute';

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute allowedRoles={['Recruiter']}>{children}</ProtectedRoute>;
}
