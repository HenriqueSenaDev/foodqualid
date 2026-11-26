import { useLocalSearchParams, useNavigation } from 'expo-router';
import type { NavigationProp, ParamListBase } from 'expo-router/react-navigation';
import { useCallback, useState } from 'react';

import {
  clearedRouteToastParams,
  resolveRouteToast,
  RouteToastMessages,
} from './route-toast';

/**
 * Toast de sucesso guiado por parâmetro de rota (ex.: `?created=<id>`).
 *
 * - Quem conclui a operação só navega com o parâmetro (ou chama `show`) depois
 *   que a API confirmou o sucesso; em caso de erro nada é definido.
 * - Cada operação usa um valor novo, então cada uma exibe o toast uma vez.
 * - Ao fechar, o parâmetro é removido da rota desta tela: remontar a tela ou
 *   recarregar a página não exibe o mesmo toast de novo.
 *
 * `messages` deve ser uma constante de módulo (referência estável).
 */
export function useRouteToast<Param extends string>(messages: RouteToastMessages<Param>) {
  // Navegação da própria tela: limpa os parâmetros desta rota mesmo que outra
  // tela esteja em foco quando o toast se fecha sozinho.
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const params = useLocalSearchParams();
  const [dismissedToken, setDismissedToken] = useState<string | null>(null);

  const active = resolveRouteToast(messages, params);
  const token = active?.token ?? null;
  const visible = token !== null && token !== dismissedToken;

  const dismiss = useCallback(() => {
    setDismissedToken(token);
    navigation.setParams(clearedRouteToastParams(messages));
  }, [messages, navigation, token]);

  const show = useCallback(
    (param: Param) => {
      navigation.setParams({
        ...clearedRouteToastParams(messages),
        [param]: Date.now().toString(),
      });
    },
    [messages, navigation],
  );

  return { message: active?.message ?? '', visible, dismiss, show };
}