import { StatusBar } from 'expo-status-bar';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

type AuthScreenProps = {
  header: ReactNode;
  children: ReactNode;
  showFooter?: boolean;
  toast?: ReactNode;
};

export function AuthScreen({
  header,
  children,
  showFooter = false,
  toast,
}: AuthScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 48, paddingBottom: Math.max(32, insets.bottom + 16) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View>{header}</View>
        <View style={styles.body}>{children}</View>
        <View style={styles.spacer} />
        {showFooter ? (
          <Text style={styles.footer}>FoodQualid - Segurança em cada etapa</Text>
        ) : null}
      </ScrollView>
      {toast}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.brandDeep,
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 30,
  },
  body: {
    marginTop: 96,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 32,
  },
  footer: {
    color: colors.white,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
});
