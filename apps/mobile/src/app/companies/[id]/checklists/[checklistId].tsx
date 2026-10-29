import { useLocalSearchParams } from 'expo-router';
import { ChecklistDetails } from '@/components/checklist-reader';
export default function ChecklistDetailScreen() {
  const { id, checklistId } = useLocalSearchParams<{
    id: string;
    checklistId: string;
  }>();
  return <ChecklistDetails companyId={id} checklistId={checklistId} />;
}
