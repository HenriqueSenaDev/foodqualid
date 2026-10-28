import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Linking from 'expo-linking';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { formatFileSize, validateMaterial } from '@/lib/training-form';
import { SelectedTrainingFile, TrainingMaterial } from '@/lib/trainings';

export type TrainingMaterialValue =
  | { kind: 'existing'; material: TrainingMaterial }
  | { kind: 'new'; file: SelectedTrainingFile }
  | null;

type TrainingMaterialFieldProps = {
  value: TrainingMaterialValue;
  onChange: (value: TrainingMaterialValue) => void;
  onError: (message: string | null) => void;
  disabled?: boolean;
};

export function TrainingMaterialField({
  value,
  onChange,
  onError,
  disabled = false,
}: TrainingMaterialFieldProps) {
  const pick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];
      const file: SelectedTrainingFile = {
        uri: asset.uri,
        name: asset.name,
        size: asset.size,
        mimeType: asset.mimeType || 'application/pdf',
        file: asset.file,
      };
      const error = validateMaterial(file);

      if (error) {
        onError(error);
        return;
      }

      onError(null);
      onChange({ kind: 'new', file });
    } catch {
      onError('Erro ao selecionar o arquivo. Tente novamente.');
    }
  };

  const openExisting = () => {
    if (value?.kind === 'existing' && value.material.downloadUrl) {
      void Linking.openURL(value.material.downloadUrl);
    }
  };

  const name =
    value?.kind === 'new' ? value.file.name : value ? 'Material em PDF' : null;
  const size =
    value?.kind === 'new' ? value.file.size : value ? value.material.size : undefined;
  const canOpen = value?.kind === 'existing' && Boolean(value.material.downloadUrl);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Material didático</Text>

      {value ? (
        <View style={styles.selected}>
          <MaterialCommunityIcons name="file-pdf-box" size={24} color={colors.danger} />
          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            {size ? <Text style={styles.size}>{formatFileSize(size)}</Text> : null}
          </View>
          {canOpen ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir material"
              disabled={disabled}
              hitSlop={8}
              onPress={openExisting}
              style={styles.action}
            >
              <MaterialCommunityIcons name="eye-outline" size={20} color={colors.brandDeep} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Substituir material"
            disabled={disabled}
            hitSlop={8}
            onPress={pick}
            style={styles.action}
          >
            <MaterialCommunityIcons name="swap-horizontal" size={20} color={colors.brandDeep} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remover material"
            disabled={disabled}
            hitSlop={8}
            onPress={() => {
              onError(null);
              onChange(null);
            }}
            style={styles.action}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.danger} />
          </Pressable>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Selecionar material em PDF"
          disabled={disabled}
          onPress={pick}
          style={({ pressed }) => [styles.empty, pressed && styles.emptyPressed]}
        >
          <Text style={styles.placeholder} numberOfLines={1}>
            Selecione o arquivo PDF (máx. 100 MB)
          </Text>
          <MaterialCommunityIcons name="paperclip" size={20} color={colors.brandDeep} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.white,
    borderColor: '#DFE4EA',
    borderRadius: 7,
    borderWidth: 1,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  label: {
    color: colors.brandDeep,
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 12,
  },
  empty: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    minHeight: 32,
    paddingBottom: 6,
  },
  emptyPressed: {
    opacity: 0.6,
  },
  placeholder: {
    color: '#878787',
    flex: 1,
    fontSize: 13,
  },
  selected: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    minHeight: 40,
    paddingBottom: 4,
  },
  info: {
    flex: 1,
  },
  name: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '500',
  },
  size: {
    color: colors.textDarkMuted,
    fontSize: 10,
  },
  action: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
});
