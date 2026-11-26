import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { SecondaryHeader } from '@/components/secondary-header';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  createMonthlyReport,
  MonthlyReportStatus,
  SelectedReportFile,
} from '@/lib/monthly-reports';

const STATUS_OPTIONS: { label: string; value: MonthlyReportStatus; description: string }[] = [
  {
    label: 'Satisfatório',
    value: 'SATISFACTORY',
    description: 'A conformidade geral atende aos padrões estabelecidos.',
  },
  {
    label: 'Em alerta',
    value: 'WARNING',
    description: 'Há não conformidades ou pontos de atenção a corrigir.',
  },
  {
    label: 'Ruim',
    value: 'POOR',
    description: 'Não conformidades críticas ou desempenho abaixo do aceitável.',
  },
];

function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function CreateMonthlyReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: companyId, companyName } = useLocalSearchParams<{
    id: string;
    companyName?: string;
  }>();

  const [name, setName] = useState('');
  const [selectedFile, setSelectedFile] = useState<SelectedReportFile | null>(null);
  const [status, setStatus] = useState<MonthlyReportStatus>('SATISFACTORY');
  const [isStatusModalVisible, setIsStatusModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Evita dois envios (e dois toasts) num toque duplo antes do botão travar.
  const isSubmittingRef = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];

      if (asset.size && asset.size > 100 * 1024 * 1024) {
        setErrorMessage('O arquivo excede o limite máximo permitido de 100 MB.');
        return;
      }

      setErrorMessage(null);
      setSelectedFile({
        uri: asset.uri,
        name: asset.name,
        size: asset.size,
        mimeType: asset.mimeType || 'application/pdf',
        file: asset.file,
      });
    } catch {
      setErrorMessage('Erro ao selecionar o arquivo. Tente novamente.');
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  const handleSubmit = async () => {
    if (!companyId || isSubmittingRef.current) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Informe o nome do relatório.');
      return;
    }

    if (!selectedFile) {
      setErrorMessage('Selecione o arquivo PDF do relatório.');
      return;
    }

    setErrorMessage(null);
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      await createMonthlyReport(companyId, {
        name: trimmedName,
        status,
        file: selectedFile,
      });

      // Só volta para a lista após a API confirmar; `created` é único por envio.
      router.dismissTo({
        pathname: `/companies/${companyId}/monthly-reports` as any,
        params: {
          created: Date.now().toString(),
          ...(companyName ? { companyName } : {}),
        },
      });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Não foi possível cadastrar o relatório. Tente novamente.';
      setErrorMessage(message);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleBack = useCallback(() => {
    if (!companyId) return;
    router.dismissTo({
      pathname: `/companies/${companyId}/monthly-reports` as any,
      params: companyName ? { companyName } : {},
    } as any);
  }, [companyId, companyName, router]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleBack();
          return true;
        },
      );

      return () => subscription.remove();
    }, [handleBack]),
  );

  const selectedStatusOption =
    STATUS_OPTIONS.find((opt) => opt.value === status) ?? STATUS_OPTIONS[0];

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={companyName}
        title="Novo Relatório"
        onBack={handleBack}
      />

      <ScrollView
        contentContainerStyle={[
          styles.formContent,
          { paddingBottom: Math.max(48, insets.bottom + 24) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {errorMessage ? (
          <View style={styles.errorBox}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={20}
              color={colors.danger}
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* INFORMATION SECTION */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>

          {/* NAME FIELD */}
          <TextField
            label="Nome"
            required
            variant="light"
            value={name}
            onChangeText={setName}
            maxLength={100}
            showLimitReached
            placeholder="Ex: Relatório mensal - Agosto/2026"
            containerStyle={styles.inputSpacing}
          />

          {/* FILE PICKER INPUT FIELD */}
          <View style={styles.fieldWrapper}>
            {selectedFile ? (
              <View style={styles.fileSelectedBox}>
                <MaterialCommunityIcons
                  name="file-pdf-box"
                  size={24}
                  color={colors.danger}
                />
                <View style={styles.fileInfo}>
                  <View style={styles.labelRow}>
                    <Text style={styles.fieldLabel}>Arquivo do relatório</Text>
                    <Text style={styles.requiredAsterisk}>*</Text>
                  </View>
                  <View style={styles.fileDetailsRow}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {selectedFile.name}
                    </Text>
                    {selectedFile.size ? (
                      <Text style={styles.fileSize}>
                        {formatFileSize(selectedFile.size)}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <Pressable
                  onPress={handleRemoveFile}
                  hitSlop={8}
                  style={styles.removeFileBtn}
                  accessibilityLabel="Remover arquivo selecionado"
                >
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={18}
                    color={colors.danger}
                  />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={handlePickDocument}
                style={({ pressed }) => [
                  styles.fileUploadBox,
                  pressed && styles.fileUploadBoxPressed,
                ]}
              >
                <MaterialCommunityIcons
                  name="file-upload-outline"
                  size={20}
                  color={colors.brandDeep}
                />
                <View style={styles.uploadTextContainer}>
                  <View style={styles.labelRow}>
                    <Text style={styles.fieldLabel}>Arquivo do relatório</Text>
                    <Text style={styles.requiredAsterisk}>*</Text>
                  </View>
                  <Text style={styles.uploadPrompt} numberOfLines={1}>
                    Selecionar arquivo PDF (máx. 100 MB)
                  </Text>
                </View>
              </Pressable>
            )}
          </View>

          {/* STATUS SELECTION FIELD */}
          <View style={styles.fieldWrapper}>
            <Pressable
              onPress={() => setIsStatusModalVisible(true)}
              style={({ pressed }) => [
                styles.selectButton,
                pressed && styles.selectButtonPressed,
              ]}
            >
              <View style={styles.selectContent}>
                <View style={styles.labelRow}>
                  <Text style={styles.fieldLabel}>Status mensal</Text>
                  <Text style={styles.requiredAsterisk}>*</Text>
                </View>
                <Text style={styles.selectButtonText}>{selectedStatusOption.label}</Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-down"
                size={20}
                color={colors.brandDeep}
              />
            </Pressable>
          </View>
        </View>

        {/* ACTION BUTTONS */}
        <ButtonGroup style={styles.buttonRow}>
          <Button
            label="Cancelar"
            variant="outline-dark"
            onPress={handleBack}
            disabled={isSubmitting}
          />
          <Button
            label="Salvar relatório"
            variant="dark"
            onPress={handleSubmit}
            loading={isSubmitting}
          />
        </ButtonGroup>
      </ScrollView>

      {/* STATUS SELECTION MODAL */}
      <Modal
        visible={isStatusModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsStatusModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setIsStatusModalVisible(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Selecione o status mensal</Text>

            {STATUS_OPTIONS.map((option) => {
              const isSelected = option.value === status;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    setStatus(option.value);
                    setIsStatusModalVisible(false);
                  }}
                  style={({ pressed }) => [
                    styles.modalOption,
                    isSelected && styles.modalOptionSelected,
                    pressed && styles.modalOptionPressed,
                  ]}
                >
                  <View style={styles.modalOptionTextContainer}>
                    <Text
                      style={[
                        styles.modalOptionLabel,
                        isSelected && styles.modalOptionLabelSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                    <Text style={styles.modalOptionDescription}>
                      {option.description}
                    </Text>
                  </View>
                  {isSelected ? (
                    <MaterialCommunityIcons
                      name="check-circle"
                      size={20}
                      color={colors.brandDeep}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  formContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 12,
  },
  inputSpacing: {
    marginBottom: 12,
  },
  fieldWrapper: {
    marginBottom: 14,
  },
  labelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  fieldLabel: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  requiredAsterisk: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  fileUploadBox: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#DFE4EA',
    borderRadius: 7,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 10,
    height: 52,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  fileUploadBoxPressed: {
    backgroundColor: '#F9FAFB',
    borderColor: colors.brandDeep,
  },
  uploadTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  uploadPrompt: {
    color: colors.textDarkMuted,
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 20,
  },
  fileSelectedBox: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#DFE4EA',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    height: 52,
    paddingHorizontal: 12,
  },
  fileInfo: {
    flex: 1,
  },
  fileDetailsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  fileName: {
    color: colors.textDark,
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    minWidth: 0,
  },
  fileSize: {
    color: colors.textDarkMuted,
    fontSize: 12,
    lineHeight: 15,
  },
  removeFileBtn: {
    padding: 4,
  },
  selectButton: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#DFE4EA',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    height: 52,
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  selectContent: {
    flex: 1,
    justifyContent: 'center',
  },
  selectButtonPressed: {
    backgroundColor: '#F9FAFB',
  },
  selectButtonText: {
    color: colors.textDark,
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 21,
    marginTop: 1,
  },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FDE8E8',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    padding: 12,
  },
  errorText: {
    color: colors.danger,
    flex: 1,
    fontSize: 13,
  },
  buttonRow: {
    gap: 10,
    marginTop: 12,
  },
  modalOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
    width: '100%',
  },
  modalTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 16,
  },
  modalOption: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    padding: 12,
  },
  modalOptionSelected: {
    backgroundColor: '#F4F4F4',
  },
  modalOptionPressed: {
    backgroundColor: '#E5E7EB',
  },
  modalOptionTextContainer: {
    flex: 1,
    paddingRight: 8,
  },
  modalOptionLabel: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOptionLabelSelected: {
    color: colors.brandDeep,
  },
  modalOptionDescription: {
    color: colors.textDarkMuted,
    fontSize: 11,
    marginTop: 2,
  },
});