import { StyleSheet } from 'react-native';

import { colors } from '@/constants/colors';

export const checklistSectionStyles = StyleSheet.create({
  titleRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 },
  title: { color: colors.brandDeep, fontSize: 16, fontWeight: '600', letterSpacing: 0.2 },
  card: { backgroundColor: colors.white, borderColor: '#E8E8E8', borderRadius: 8, borderWidth: 1, marginBottom: 6, marginHorizontal: 20, padding: 16 },
  cardName: { color: colors.textDark, fontSize: 14, fontWeight: '600' },
  cardCount: { color: colors.textDarkMuted, fontSize: 12, marginTop: 4 },
  loading: { alignItems: 'center', gap: 8, padding: 20 },
  loadingText: { color: colors.textDarkMuted, fontSize: 13 },
  errorCard: { alignItems: 'center', backgroundColor: colors.white, borderColor: colors.danger, borderRadius: 8, borderWidth: 1, gap: 10, marginBottom: 12, marginHorizontal: 20, padding: 16 },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  emptyText: { color: colors.textDarkMuted, fontSize: 13, textAlign: 'center' },
  historyEmpty: { alignItems: 'center', gap: 8, marginBottom: 12, marginHorizontal: 20, paddingVertical: 20 },
  categoryEmpty: { alignItems: 'center', gap: 8, paddingHorizontal: 30, paddingTop: 60 },
});
