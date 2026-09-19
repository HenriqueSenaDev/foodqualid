import { ActivityIndicator } from 'react-native';

import { colors } from '@/constants/colors';

type SpinnerProps = {
  color?: string;
  size?: 'small' | 'large';
};

export function Spinner({ color = colors.brandDeep, size = 'small' }: SpinnerProps) {
  return <ActivityIndicator color={color} size={size} />;
}
