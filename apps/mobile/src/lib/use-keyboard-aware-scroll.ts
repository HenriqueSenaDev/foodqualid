import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  TextInputProps,
  UIManager,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useKeyboardAwareScroll(options: { reserveKeyboardOverlap?: boolean } = {}) {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);
  const viewportRef = useRef<View>(null);
  const focusedInput = useRef<number | null>(null);
  const scrollOffset = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);

  const updateKeyboardOverlap = useCallback(() => {
    if (!options.reserveKeyboardOverlap) return;
    viewportRef.current?.measureInWindow((_x, y, _width, height) => {
      setKeyboardOverlap(Math.max(0, y + height - (keyboardTop.current ?? y + height)));
    });
  }, [options.reserveKeyboardOverlap]);

  const revealFocusedInput = useCallback(() => {
    const input = focusedInput.current;
    const scrollView = scrollViewRef.current;
    if (input == null || scrollView == null) return;

    viewportRef.current?.measureInWindow((_x, scrollY, _width, scrollHeight) => {
      UIManager.measureInWindow(input, (_inputX, inputY, _inputWidth, inputHeight) => {
        const visibleBottom = Math.min(
          scrollY + scrollHeight,
          keyboardTop.current ??
            (typeof Keyboard.metrics === 'function' ? Keyboard.metrics()?.screenY : undefined) ??
            scrollY + scrollHeight,
        );
        const distanceAbove = inputY - 48 - (scrollY + 12);
        const distanceBelow = inputY + inputHeight + 24 - visibleBottom;
        const distance = distanceAbove < 0 ? distanceAbove : Math.max(0, distanceBelow);
        if (distance !== 0) {
          scrollView.scrollTo({ y: scrollOffset.current + distance, animated: true });
        }
      });
    });
  }, []);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardHeight(event.endCoordinates.height);
      setTimeout(() => {
        updateKeyboardOverlap();
        setTimeout(revealFocusedInput, 100);
      }, 100);
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = null;
      setKeyboardHeight(0);
      setKeyboardOverlap(0);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [revealFocusedInput, updateKeyboardOverlap]);

  const onInputFocus = useCallback(
    (event: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
      focusedInput.current = event.nativeEvent.target;
      setTimeout(revealFocusedInput, 350);
    },
    [revealFocusedInput],
  );

  const onScroll = useCallback((event: { nativeEvent: { contentOffset: { y: number } } }) => {
    scrollOffset.current = event.nativeEvent.contentOffset.y;
  }, []);

  const onViewportLayout = useCallback(() => {
    setTimeout(() => {
      updateKeyboardOverlap();
      setTimeout(revealFocusedInput, 100);
    }, 100);
  }, [revealFocusedInput, updateKeyboardOverlap]);

  return {
    scrollViewRef,
    viewportRef,
    onInputFocus,
    onScroll,
    onViewportLayout,
    bottomPadding: options.reserveKeyboardOverlap
      ? 32 + keyboardOverlap
      : Math.max(24, insets.bottom + 24) + keyboardHeight,
  };
}
