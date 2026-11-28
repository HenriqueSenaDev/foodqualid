import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { colors } from '@/constants/colors';
import { ChecklistAnswerType } from '@/lib/checklists';

const OPTIONS: { type: ChecklistAnswerType; label: string }[] = [
  { type: 'COMPLIANT', label: 'Conforme' },
  { type: 'NON_COMPLIANT', label: 'Não conforme' },
  { type: 'NOT_APPLICABLE', label: 'N/A' },
];

const OPTION_SELECTED_STYLE = {
  COMPLIANT: { backgroundColor: colors.brandLime },
  NON_COMPLIANT: { backgroundColor: colors.danger },
  NOT_APPLICABLE: { backgroundColor: colors.answerNotApplicable },
} as const;

type ChecklistAnswerFieldProps = {
  /** Posição do item na categoria (exibida e usada na acessibilidade). */
  number: number;
  statement: string;
  type?: ChecklistAnswerType;
  notes: string;
  /** Foto anexada; `uri` vazio indica foto salva que não pôde ser carregada. */
  photo: { uri: string } | null;
  style?: StyleProp<ViewStyle>;
  onSelectType: (type: ChecklistAnswerType) => void;
  onChangeNotes: (notes: string) => void;
  onPickPhoto: () => void;
  onRemovePhoto: () => void;
  onNotesFocus?: TextInputProps['onFocus'];
};

/**
 * Resposta de um item do checklist: Conforme / Não conforme / N/A e, para
 * "Não conforme", observação e foto. Compartilhado entre o preenchimento e a
 * edição do checklist pela Consultora.
 */
export function ChecklistAnswerField({
  number,
  statement,
  type,
  notes,
  photo,
  style,
  onSelectType,
  onChangeNotes,
  onPickPhoto,
  onRemovePhoto,
  onNotesFocus,
}: ChecklistAnswerFieldProps) {
  const [notesFocused, setNotesFocused] = useState(false);

  return (
    <View style={style}>
      <Text style={styles.statement}>
        {number}. {statement}
      </Text>
      <View style={styles.optionsRow}>
        {OPTIONS.map((option) => {
          const isSelected = type === option.type;

          return (
            <Pressable
              key={option.type}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelectType(option.type)}
              style={[
                styles.option,
                isSelected ? OPTION_SELECTED_STYLE[option.type] : styles.optionIdle,
              ]}
            >
              <Text
                style={[
                  styles.optionLabel,
                  option.type === 'NON_COMPLIANT' && isSelected && styles.optionLabelOnDanger,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {type === 'NON_COMPLIANT' ? (
        <View style={[styles.notesBox, notesFocused && styles.notesBoxFocused]}>
          <View style={styles.notesContent}>
            <Text style={styles.notesLabel}>Observações</Text>
            <TextInput
              accessibilityLabel={`Observações do item ${number}`}
              maxLength={255}
              multiline
              onBlur={() => setNotesFocused(false)}
              onChangeText={onChangeNotes}
              onFocus={(event) => {
                setNotesFocused(true);
                onNotesFocus?.(event);
              }}
              placeholder="Descreva a não conformidade encontrada..."
              placeholderTextColor={colors.textDarkMuted}
              style={styles.notesInput}
              value={notes}
            />
          </View>
          {photo ? (
            <View style={styles.photoWrapper}>
              {photo.uri ? (
                <Image
                  accessibilityLabel={`Foto do item ${number}`}
                  source={{ uri: photo.uri }}
                  style={styles.photoThumb}
                />
              ) : (
                <View
                  accessibilityLabel={`Foto do item ${number} indisponível no momento`}
                  style={[styles.photoThumb, styles.photoUnavailable]}
                >
                  <MaterialCommunityIcons name="image-off-outline" size={20} color={colors.textDarkMuted} />
                </View>
              )}
              <Pressable
                accessibilityLabel={`Remover foto do item ${number}`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={onRemovePhoto}
                style={styles.photoRemove}
              >
                <MaterialCommunityIcons name="close" size={12} color={colors.white} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityLabel={`Anexar foto ao item ${number}`}
              accessibilityRole="button"
              hitSlop={8}
              onPress={onPickPhoto}
              style={styles.cameraButton}
            >
              <MaterialCommunityIcons name="camera-outline" size={26} color={colors.brandDeep} />
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  statement: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    alignItems: 'center',
    borderRadius: 6,
    flex: 1,
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 4,
  },
  optionIdle: {
    backgroundColor: colors.answerIdle,
  },
  optionLabel: {
    color: colors.textDark,
    fontSize: 12,
    fontWeight: '500',
  },
  optionLabelOnDanger: {
    color: colors.white,
  },
  notesBox: {
    alignItems: 'center',
    borderColor: colors.danger,
    borderRadius: 6,
    borderWidth: 2,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    padding: 10,
  },
  notesBoxFocused: {
    borderColor: '#A8CE4D',
  },
  notesContent: {
    flex: 1,
  },
  cameraButton: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  photoWrapper: {
    height: 40,
    width: 40,
  },
  photoThumb: {
    borderRadius: 4,
    height: 40,
    width: 40,
  },
  photoUnavailable: {
    alignItems: 'center',
    backgroundColor: colors.answerIdle,
    justifyContent: 'center',
  },
  photoRemove: {
    alignItems: 'center',
    backgroundColor: colors.danger,
    borderRadius: 8,
    height: 16,
    justifyContent: 'center',
    position: 'absolute',
    right: -6,
    top: -6,
    width: 16,
  },
  notesLabel: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '500',
  },
  notesInput: {
    color: colors.textDark,
    fontSize: 15,
    lineHeight: 21,
    minHeight: 52,
    padding: 0,
    paddingTop: 4,
  },
});
