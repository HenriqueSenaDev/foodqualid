import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { formatTrainingDate } from '@/lib/training-form';

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

type MonthCursor = { year: number; month: number };

type DatePickerFieldProps = {
  label: string;
  value: string | null;
  onChange: (date: string) => void;
  today: string;
  minDate?: string;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
};

function cursorOf(date: string): MonthCursor {
  const [year, month] = date.split('-').map(Number);
  return { year, month: month - 1 };
}

function toDateOnly(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

function buildMonth({ year, month }: MonthCursor): (string | null)[] {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(toDateOnly(year, month, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

export function DatePickerField({
  label,
  value,
  onChange,
  today,
  minDate,
  required = false,
  error,
  disabled = false,
  placeholder = 'Selecione a data',
}: DatePickerFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cursor, setCursor] = useState<MonthCursor>(() => cursorOf(value ?? today));
  const cells = useMemo(() => buildMonth(cursor), [cursor]);

  const open = () => {
    setCursor(cursorOf(value ?? today));
    setIsOpen(true);
  };

  const moveMonth = (offset: number) => {
    setCursor((current) => {
      const date = new Date(Date.UTC(current.year, current.month + offset, 1));
      return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
    });
  };

  const canGoBack =
    !minDate || toDateOnly(cursor.year, cursor.month, 1) > minDate.slice(0, 8) + '01';

  const select = (date: string) => {
    onChange(date);
    setIsOpen(false);
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatTrainingDate(value) : placeholder}`}
        disabled={disabled}
        onPress={open}
        style={({ pressed }) => [
          styles.field,
          error ? styles.fieldWithError : null,
          isOpen && !error ? styles.fieldFocused : null,
          pressed && styles.fieldPressed,
        ]}
      >
        <View style={styles.control}>
          <Text style={styles.label}>
            {label}
            {required ? <Text style={styles.asterisk}> *</Text> : null}
          </Text>
          <Text style={[styles.value, !value && styles.placeholder]}>
            {value ? formatTrainingDate(value) : placeholder}
          </Text>
        </View>
        <MaterialCommunityIcons name="calendar-blank-outline" size={22} color={colors.brandDeep} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal transparent animationType="fade" visible={isOpen} onRequestClose={() => setIsOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setIsOpen(false)}>
          <Pressable style={styles.calendar} accessibilityViewIsModal onPress={() => undefined}>
            <View style={styles.monthRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mês anterior"
                disabled={!canGoBack}
                hitSlop={8}
                onPress={() => moveMonth(-1)}
                style={[styles.monthButton, !canGoBack && styles.disabled]}
              >
                <MaterialCommunityIcons name="chevron-left" size={24} color={colors.brandDeep} />
              </Pressable>
              <Text accessibilityRole="header" style={styles.monthTitle}>
                {MONTHS[cursor.month]} {cursor.year}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Próximo mês"
                hitSlop={8}
                onPress={() => moveMonth(1)}
                style={styles.monthButton}
              >
                <MaterialCommunityIcons name="chevron-right" size={24} color={colors.brandDeep} />
              </Pressable>
            </View>

            <View style={styles.week}>
              {WEEKDAYS.map((weekday, index) => (
                <Text key={`${weekday}-${index}`} style={styles.weekday}>
                  {weekday}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((date, index) => {
                if (!date) {
                  return <View key={`empty-${index}`} style={styles.day} />;
                }

                const isSelected = date === value;
                const isToday = date === today;
                const isDisabled = Boolean(minDate && date < minDate);

                return (
                  <Pressable
                    key={date}
                    accessibilityRole="button"
                    accessibilityLabel={formatTrainingDate(date)}
                    accessibilityState={{ selected: isSelected, disabled: isDisabled }}
                    disabled={isDisabled}
                    onPress={() => select(date)}
                    style={styles.day}
                  >
                    <View
                      style={[
                        styles.dayCircle,
                        isToday && styles.dayToday,
                        isSelected && styles.daySelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          isDisabled && styles.dayTextDisabled,
                          isSelected && styles.dayTextSelected,
                        ]}
                      >
                        {Number(date.slice(8))}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  field: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: 'transparent',
    borderRadius: 7,
    borderWidth: 2,
    flexDirection: 'row',
    height: 52,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  fieldWithError: {
    borderColor: colors.danger,
  },
  fieldFocused: {
    borderColor: colors.brandDeep,
  },
  fieldPressed: {
    backgroundColor: '#F9FAFB',
  },
  control: {
    flex: 1,
  },
  label: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  asterisk: {
    color: colors.danger,
    fontSize: 12,
  },
  value: {
    color: colors.brandDeep,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 3,
  },
  placeholder: {
    color: '#878787',
  },
  error: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 4,
  },
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  calendar: {
    backgroundColor: colors.white,
    borderRadius: 12,
    maxWidth: 360,
    padding: 16,
    width: '100%',
  },
  monthRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthButton: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  monthTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.3,
  },
  week: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekday: {
    color: colors.textDarkMuted,
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  day: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: `${100 / 7}%`,
  },
  dayCircle: {
    alignItems: 'center',
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  dayToday: {
    borderColor: colors.brandDeep,
    borderWidth: 1,
  },
  daySelected: {
    backgroundColor: colors.brandDeep,
  },
  dayText: {
    color: colors.textDark,
    fontSize: 14,
  },
  dayTextDisabled: {
    color: '#BFC7C6',
  },
  dayTextSelected: {
    color: colors.white,
    fontWeight: '600',
  },
});
