import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

type CompanyHeaderProps = {
  companyName?: string;
  title: string;
  onBack?: () => void;
};

export function CompanyHeader({ companyName, title, onBack }: CompanyHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = onBack ?? (() => router.back());

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Pressable onPress={handleBack} style={styles.backButton} hitSlop={8}>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  backButton: {
    padding: 4,
  },
  titleTextContainer: {
    flex: 1,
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
