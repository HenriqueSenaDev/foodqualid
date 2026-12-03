import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { DashboardAlertSeverity } from '@/lib/dashboard-alerts';

const DOT_COLOR: Record<DashboardAlertSeverity, string> = {
  danger: colors.danger,
  warning: colors.answerNotApplicable,
  info: colors.brandLime,
};

type DashboardAlertCardProps = {
  title: string;
  subtitle: string;
  severity: DashboardAlertSeverity;
  /** Sem `onPress` o card não exibe o ícone de visualizar. */
  onPress?: () => void;
};

/** Card de alerta da tela inicial (Figma: Tela|Gestor|Dashboard). */
export function DashboardAlertCard({ title, subtitle, severity, onPress }: DashboardAlertCardProps) {
  const content = (
    <>
      <View style={[styles.dot, { backgroundColor: DOT_COLOR[severity] }]} />
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      {onPress ? (
        <MaterialCommunityIcons name="eye-outline" size={18} color={colors.brandDeep} />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${title}. ${subtitle}`} style={styles.card}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      accessibilityHint="Abre os detalhes do alerta"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: colors.surface,
    borderRadius: 7,
    borderWidth: 1,
    elevation: 2,
    flexDirection: 'row',
    gap: 10,
    minHeight: 62,
    paddingLeft: 9,
    paddingRight: 18,
    paddingVertical: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  pressed: { opacity: 0.75 },
  dot: { borderRadius: 6, height: 12, width: 12 },
  texts: { flex: 1, gap: 4 },
  title: { color: colors.textDark, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  subtitle: { color: colors.textDark, fontSize: 12, lineHeight: 18 },
});
