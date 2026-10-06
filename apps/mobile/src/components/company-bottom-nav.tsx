import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

export type CompanyTab = 'home' | 'checklists' | 'trainings' | 'reports' | 'menu';

type CompanyBottomNavProps = {
  companyId: string;
  companyName?: string;
  activeTab: CompanyTab;
};

export function CompanyBottomNav({
  companyId,
  companyName,
  activeTab,
}: CompanyBottomNavProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleTabPress = (tab: CompanyTab) => {
    if (tab === activeTab) return;

    switch (tab) {
      case 'home':
        router.replace('/consultant-home');
        break;
      case 'checklists':
        router.replace({
          pathname: `/companies/${companyId}/checklist-categories` as any,
          params: companyName ? { companyName } : {},
        } as any);
        break;
      case 'reports':
        router.replace({
          pathname: `/companies/${companyId}/monthly-reports` as any,
          params: companyName ? { companyName } : {},
        } as any);
        break;
      default:
        break;
    }
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(8, insets.bottom) }]}>
      <Pressable
        style={styles.tab}
        onPress={() => handleTabPress('home')}
        hitSlop={8}
      >
        <MaterialCommunityIcons
          name="home-outline"
          size={24}
          color={activeTab === 'home' ? colors.brandDeep : colors.textDarkMuted}
        />
        <Text
          style={[
            styles.label,
            activeTab === 'home' && styles.activeLabel,
          ]}
        >
          Início
        </Text>
      </Pressable>

      <Pressable
        style={styles.tab}
        onPress={() => handleTabPress('checklists')}
        hitSlop={8}
      >
        <MaterialCommunityIcons
          name="checkbox-marked-outline"
          size={24}
          color={activeTab === 'checklists' ? colors.brandDeep : colors.textDarkMuted}
        />
        <Text
          style={[
            styles.label,
            activeTab === 'checklists' && styles.activeLabel,
          ]}
        >
          Checklists
        </Text>
      </Pressable>

      <Pressable
        style={styles.tab}
        onPress={() => handleTabPress('reports')}
        hitSlop={8}
      >
        <MaterialCommunityIcons
          name="file-document-outline"
          size={24}
          color={activeTab === 'reports' ? colors.brandDeep : colors.textDarkMuted}
        />
        <Text
          style={[
            styles.label,
            activeTab === 'reports' && styles.activeLabel,
          ]}
        >
          Relatórios
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderTopColor: '#DFE4EA',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  label: {
    color: colors.textDarkMuted,
    fontSize: 10,
    fontWeight: '500',
  },
  activeLabel: {
    color: colors.brandDeep,
    fontWeight: '600',
  },
});
