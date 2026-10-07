import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

type ChecklistHeaderProps = {
  companyName?: string;
  title: string;
  onBack?: () => void;
};

export function ChecklistHeader({ companyName, title, onBack }: ChecklistHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = onBack ?? (() => router.back());

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Pressable
            onPress={handleBack}
            hitSlop={12}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.white} />
          </Pressable>
          <View style={styles.titleTextContainer}>
            {companyName ? (
              <Text style={styles.companyName}>{companyName.toUpperCase()}</Text>
            ) : null}
            <Text style={styles.title}>{title}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.brandDeep,
  },
  content: {
    justifyContent: 'center',
    minHeight: 70,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 6,
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    opacity: 0.7,
  },
  titleTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  companyName: {
    color: colors.brandLime,
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.5,
    marginBottom: 1,
  },
  title: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '600',
  },
});
