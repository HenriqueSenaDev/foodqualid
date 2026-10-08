import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

import { colors } from '@/constants/colors';
import { logout } from '@/lib/auth';

export function UserMenu() {
  const router = useRouter();
  const triggerRef = useRef<View>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 60, right: 20 });

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    triggerRef.current?.measureInWindow((x, y, width, height) => {
      const windowWidth = Dimensions.get('window').width;
      setMenuPosition({
        top: Math.round(y + height + 2),
        right: Math.max(16, Math.round(windowWidth - (x + width))),
      });
      setIsOpen(true);
    });
  };

  const handleLogoutPress = async () => {
    setIsOpen(false);
    await logout();
    router.replace('/login');
  };

  return (
    <View style={styles.container}>
      <View ref={triggerRef} collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Menu do usuário"
          hitSlop={12}
          onPress={handleToggle}
          style={({ pressed }) => [
            styles.trigger,
            pressed && styles.triggerPressed,
          ]}
        >
          <Feather name="user" size={18} color={colors.white} />
        </Pressable>
      </View>

      <Modal
        transparent
        visible={isOpen}
        animationType="none"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsOpen(false)}>
          <View style={styles.backdrop}>
            <View
              style={[
                styles.popover,
                { top: menuPosition.top, right: menuPosition.right },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sair da conta"
                onPress={handleLogoutPress}
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Feather name="log-out" size={15} color={colors.danger} />
                <Text style={styles.menuItemLabel}>Sair</Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trigger: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  triggerPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  backdrop: {
    flex: 1,
  },
  popover: {
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    elevation: 8,
    minWidth: 110,
    overflow: 'hidden',
    position: 'absolute',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  menuItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  menuItemPressed: {
    backgroundColor: '#F5F5F5',
  },
  menuItemLabel: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '500',
  },
});
