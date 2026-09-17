import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/app-button';
import { Logo } from '@/components/ui/logo';
import { Toast } from '@/components/ui/toast';
import { colors } from '@/constants/colors';

export default function ConsultantHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { created } = useLocalSearchParams<{ created?: string }>();
  const [isToastVisible, setIsToastVisible] = useState(false);

  useEffect(() => {
    if (created) {
      setIsToastVisible(true);
    }
  }, [created]);

  const handleDismissToast = useCallback(() => setIsToastVisible(false), []);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <Logo size={24} />
        </View>
      </View>

      <View style={[styles.body, { paddingBottom: Math.max(48, insets.bottom + 24) }]}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>EMPRESAS</Text>
          <AppButton
            label="Nova empresa"
            onPress={() => router.push('/create-company')}
            icon={<MaterialCommunityIcons name="plus" size={18} color={colors.brandDeep} />}
          />
        </View>

        <Toast
          message="Empresa cadastrada com sucesso"
          visible={isToastVisible}
          onDismiss={handleDismissToast}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  header: {
    backgroundColor: colors.brandDeep,
  },
  headerContent: {
    height: 70,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  body: {
    flex: 1,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    color: colors.brandDeep,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.8,
  },
});
