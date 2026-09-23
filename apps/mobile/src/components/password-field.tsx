import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors } from '@/constants/colors';

import { TextField, TextFieldProps } from './text-field';

type PasswordFieldProps = Omit<TextFieldProps, 'secureTextEntry' | 'rightAccessory'>;

export function PasswordField(props: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      secureTextEntry={!isVisible}
      textContentType="password"
      rightAccessory={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
          hitSlop={12}
          onPress={() => setIsVisible((value) => !value)}
          style={styles.toggle}
        >
          <MaterialCommunityIcons
            name={isVisible ? 'eye-off-outline' : 'eye-outline'}
            size={18}
            color={colors.brandLime}
          />
        </Pressable>
      }
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  toggle: {
    alignItems: 'center',
    height: 32,
    justifyContent: 'center',
    marginRight: -4,
    width: 32,
  },
});
