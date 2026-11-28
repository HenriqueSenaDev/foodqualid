import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, ButtonGroup } from '@/components/button';
import { colors } from '@/constants/colors';

type ChecklistSummaryProps = {
  inspectionAt: Date | null;
  responsibleName: string | null;
  compliantCount: number;
  nonCompliantCount: number;
  notApplicableCount: number;
  conformity: number | null;
  submitError: string | null;
  submitting: boolean;
  onBack: () => void;
  onSave: () => void;
};

function formatInspectionAt(date: Date | null) {
  const value = date ?? new Date();
  const formattedDate = value.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedTime = value.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${formattedDate} · ${formattedTime}`;
}

export function ChecklistSummary({
  inspectionAt,
  responsibleName,
  compliantCount,
  nonCompliantCount,
  notApplicableCount,
  conformity,
  submitError,
  submitting,
  onBack,
  onSave,
}: ChecklistSummaryProps) {
  const applicableCount = compliantCount + nonCompliantCount;
  const resultMessage =
    conformity === null
      ? 'Sem itens aplicáveis'
      : conformity <= 50
        ? 'Resultado insatisfatório'
        : conformity <= 85
          ? 'Resultado parcialmente satisfatório'
          : 'Resultado satisfatório';

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>
      <View style={styles.infoCard}>
        <View>
          <Text style={styles.metaLabel}>DATA E HORA</Text>
          <Text style={styles.infoValue}>{formatInspectionAt(inspectionAt)}</Text>
        </View>
        <View>
          <Text style={styles.metaLabel}>RESPONSÁVEL</Text>
          <Text style={styles.infoValue}>
            {responsibleName ? `${responsibleName} · Consultora` : 'Consultora'}
          </Text>
        </View>
      </View>

      <View style={styles.resultCard}>
        <Text style={styles.resultLabel}>RESULTADO GERAL</Text>
        <View style={styles.resultRow}>
          <Text style={styles.percentage}>{conformity === null ? '—' : `${conformity}%`}</Text>
          <View style={styles.resultDescription}>
            <Text style={styles.resultPrimary}>
              {compliantCount} de {applicableCount} {applicableCount === 1 ? 'item conforme' : 'itens conformes'}
            </Text>
            <Text style={styles.resultSecondary}>{resultMessage}</Text>
          </View>
        </View>
      </View>

      <Text style={[styles.sectionTitle, styles.checklistHeading]}>RESUMO DO CHECKLIST</Text>
      <View style={styles.countList}>
        <CountRow icon="check-circle-outline" label="Conformes" value={compliantCount} color={colors.brandLime} />
        <CountRow icon="close-circle-outline" label="Não conformes" value={nonCompliantCount} color={colors.danger} />
        <CountRow icon="minus-circle-outline" label="Não se aplicam" value={notApplicableCount} color="#926500" />
      </View>

      {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}
      <ButtonGroup style={styles.footer}>
        <Button label="Voltar" variant="outline-dark" disabled={submitting} onPress={onBack} />
        <Button label="Salvar" variant="dark" loading={submitting} onPress={onSave} />
      </ButtonGroup>
    </ScrollView>
  );
}

function CountRow({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={styles.countRow}>
      <View style={styles.countLabelGroup}>
        <MaterialCommunityIcons name={icon} size={18} color={color} />
        <Text style={styles.countLabel}>{label}</Text>
      </View>
      <Text style={[styles.countValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },
  sectionTitle: { color: '#101A18', fontSize: 12, fontWeight: '500', marginBottom: 2 },
  infoCard: { backgroundColor: colors.brandDeep, borderRadius: 7, gap: 9, padding: 12 },
  metaLabel: { color: colors.white, fontSize: 11, fontWeight: '500' },
  infoValue: { color: colors.white, fontSize: 14, fontWeight: '600' },
  resultCard: { backgroundColor: colors.brandLime, borderRadius: 7, gap: 8, marginTop: 1, padding: 12 },
  resultLabel: { color: '#101A18', fontSize: 11, fontWeight: '500' },
  resultRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  percentage: { color: '#101A18', fontSize: 30, fontWeight: '700' },
  resultDescription: { flex: 1, gap: 2 },
  resultPrimary: { color: '#101A18', fontSize: 14, fontWeight: '600' },
  resultSecondary: { color: '#31413E', fontSize: 12, fontWeight: '600' },
  checklistHeading: { marginTop: 7 },
  countList: { gap: 6 },
  countRow: { alignItems: 'center', backgroundColor: colors.white, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', minHeight: 46, paddingHorizontal: 10 },
  countLabelGroup: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  countLabel: { color: colors.brandDeep, fontSize: 13, fontWeight: '500' },
  countValue: { fontSize: 16, fontWeight: '600' },
  errorText: { color: colors.danger, fontSize: 15 },
  footer: { gap: 12, marginTop: 3 },
});
