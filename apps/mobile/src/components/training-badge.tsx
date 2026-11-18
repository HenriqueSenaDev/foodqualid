import { StyleSheet, Text, View } from 'react-native';

import { TrainingDisplayStatus, TRAINING_STATUS_BADGES } from '@/lib/trainings';

export { TRAINING_STATUS_BADGES };

export function TrainingBadge({ status }: { status: TrainingDisplayStatus }) {
  const badge = TRAINING_STATUS_BADGES[status];

  return (
    <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
      <Text style={[styles.badgeText, { color: badge.textColor }]}>{badge.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    borderRadius: 6,
    minWidth: 76,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
