import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text } from 'react-native';
import { Button } from '@/components/button';
import {
  ReadState,
  useChecklistRead,
  checklistReadStyles as styles,
} from '@/components/checklist-reader';
import { listOwnerChecklistCompanies } from '@/lib/checklists';
export default function OwnerChecklistsScreen() {
  const router = useRouter();
  const state = useChecklistRead(listOwnerChecklistCompanies);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Checklists da minha empresa</Text>
      <ReadState
        loading={state.loading}
        error={state.error}
        retry={state.refresh}
      />
      {!state.loading && !state.error && state.data?.length === 0 ? (
        <Text>Nenhuma empresa disponível.</Text>
      ) : null}
      {!state.loading && !state.error &&
        state.data?.map((company) => (
          <Pressable
            key={company.id}
            accessibilityRole="button"
            accessibilityLabel={`Ver checklists de ${company.name}`}
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: '/companies/[id]/checklist-categories',
                params: { id: company.id },
              } as never)
            }
          >
            <Text style={styles.heading}>{company.name}</Text>
          </Pressable>
        ))}
      <Button
        label="Voltar ao início"
        variant="outline-dark"
        onPress={() =>
          router.replace({ pathname: '/home', params: { role: 'OWNER' } })
        }
      />
    </ScrollView>
  );
}
