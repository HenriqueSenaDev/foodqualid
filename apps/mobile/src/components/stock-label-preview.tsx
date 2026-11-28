import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import {
  describeLabelCount,
  LabelDocumentContent,
} from '@/lib/stock-label-document';

type StockLabelPreviewProps = {
  content: LabelDocumentContent;
};

export function StockLabelPreview({ content }: StockLabelPreviewProps) {
  const fields = [
    { label: 'Quantidade', value: content.quantity, highlighted: false },
    { label: content.operationLabel, value: content.operationDate, highlighted: false },
    { label: 'Validade original', value: content.originalExpiration, highlighted: false },
    ...(content.newExpiration
      ? [{ label: 'Nova validade', value: content.newExpiration, highlighted: true }]
      : []),
    ...(content.openingValidity
      ? [{ label: 'Validade após abertura', value: content.openingValidity, highlighted: false }]
      : []),
    { label: 'Responsável', value: content.responsible, highlighted: false },
  ];

  return (
    <View style={styles.preview}>
      <Text style={styles.productName}>{content.productName}</Text>
      <View style={styles.fields}>
        {fields.map((item) => (
          <View
            key={item.label}
            style={[styles.field, item.highlighted && styles.highlightedField]}
          >
            <Text style={styles.fieldLabel}>{item.label.toUpperCase()}</Text>
            <Text style={styles.fieldValue}>{item.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

type StockLabelFileCardProps = {
  fileName: string;
  copies: number;
};

export function StockLabelFileCard({ fileName, copies }: StockLabelFileCardProps) {
  return (
    <View style={styles.fileCard}>
      <MaterialCommunityIcons
        name="file-document-outline"
        size={20}
        color={colors.brandDeep}
      />
      <View style={styles.fileText}>
        <Text style={styles.fileName}>{fileName}</Text>
        <Text style={styles.fileMeta}>
          {describeLabelCount(copies)} · pronto para imprimir
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    backgroundColor: colors.white,
    borderColor: colors.brandDeep,
    borderRadius: 8,
    borderStyle: 'dashed',
    borderWidth: 1,
    padding: 14,
  },
  productName: {
    color: colors.brandDeep,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  fields: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  field: { paddingHorizontal: 8, paddingVertical: 4, width: '50%' },
  highlightedField: { backgroundColor: colors.brandLime, borderRadius: 6 },
  fieldLabel: { color: colors.textDark, fontSize: 10 },
  fieldValue: { color: colors.textDark, fontSize: 13, marginTop: 2 },
  fileCard: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 7,
    elevation: 2,
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  fileText: { flex: 1 },
  fileName: { color: colors.textDark, fontSize: 13 },
  fileMeta: { color: colors.textDark, fontSize: 11, marginTop: 2 },
});
