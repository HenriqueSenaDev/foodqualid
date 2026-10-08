import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '@/constants/colors';
import { employeeSchema, EmployeeFormValues } from '@/lib/employee-form';
import { deleteEmployee, Employee, updateEmployee } from '@/lib/employees';
import { ApiError } from '@/lib/http-client';
import { Button } from './button';
import { EmployeeFields } from './employee-fields';

export function EditEmployeeDialog({
  employee,
  onCancel,
  onSaved,
}: {
  employee: Employee;
  onCancel: () => void;
  onSaved: (employee: Employee) => void;
}) {
  const [error, setErrorMessage] = useState<string | null>(null);
  const submitting = useRef(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: employee.name,
      email: employee.email,
      jobTitle: employee.jobTitle ?? '',
    },
  });
  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await handleSubmit(async (values) => {
        setErrorMessage(null);
        try {
          onSaved(await updateEmployee(employee.id, values));
        } catch (err) {
          if (err instanceof ApiError && err.status === 409)
            setError('email', { message: err.message });
          else
            setErrorMessage(
              err instanceof Error ? err.message : 'Não foi possível salvar.',
            );
        }
      })();
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!submitting.current) onCancel();
      }}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.edit} accessibilityViewIsModal>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text accessibilityRole="header" style={styles.editTitle}>
              Editar funcionário
            </Text>
            <EmployeeFields
              control={control}
              errors={errors}
              disabled={isSubmitting}
              onSubmit={submit}
            />
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
            <View style={styles.actions}>
              <Button
                label="Cancelar"
                variant="outline"
                disabled={isSubmitting}
                onPress={onCancel}
                style={styles.action}
              />
              <Button
                label="Salvar"
                loading={isSubmitting}
                onPress={submit}
                style={styles.action}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function DeleteEmployeeDialog({
  employee,
  onCancel,
  onDeleted,
}: {
  employee: Employee;
  onCancel: () => void;
  onDeleted: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await deleteEmployee(employee.id);
      onDeleted(employee.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível excluir.',
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!pending.current) onCancel();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.confirmation} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.deleteTitle}>
            Deseja excluir {employee.name}?
          </Text>
          <Text style={styles.description}>
            O acesso será revogado e o funcionário sairá da lista ativa. Seus
            registros serão preservados.
          </Text>
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button
              label="Cancelar"
              variant="neutral"
              disabled={busy}
              onPress={onCancel}
              style={styles.action}
            />
            <Button
              label="Excluir"
              variant="danger"
              loading={busy}
              onPress={remove}
              style={styles.action}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  edit: {
    backgroundColor: colors.brandDeep,
    padding: 20,
    borderRadius: 20,
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
  },
  editTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
  },
  confirmation: {
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: 20,
    width: '100%',
    maxWidth: 360,
    gap: 16,
  },
  deleteTitle: {
    color: colors.brandDeep,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  description: {
    color: colors.textDark,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
  error: { color: colors.danger, fontSize: 13, marginBottom: 12 },
});
