import { useLocalSearchParams } from 'expo-router';

import { OwnerDashboardScreen } from '@/components/dashboard/owner-dashboard';
import { EmployeeDashboardScreen } from '@/components/dashboard/employee-dashboard';

export default function HomeScreen() {
  const { role, id: companyId, companyName } = useLocalSearchParams<{
    role?: string;
    id?: string;
    companyName?: string;
  }>();

  if (role === 'OWNER') {
    return <OwnerDashboardScreen companyId={companyId} companyName={companyName} />;
  }

  return <EmployeeDashboardScreen />;
}
