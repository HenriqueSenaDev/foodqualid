export type RouteToastMessages<Param extends string> = Readonly<Record<Param, string>>;

export type ActiveRouteToast<Param extends string> = {
  param: Param;
  message: string;
  /** Identifica a operação concluída: muda a cada nova operação. */
  token: string;
};

type RouteParams = Readonly<Record<string, string | string[] | undefined>>;

function readParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.trim().length > 0 ? raw : undefined;
}

/**
 * Descobre qual toast de sucesso deve aparecer a partir dos parâmetros da rota.
 * A ordem das chaves em `messages` define a prioridade quando há mais de um.
 */
export function resolveRouteToast<Param extends string>(
  messages: RouteToastMessages<Param>,
  params: RouteParams,
): ActiveRouteToast<Param> | null {
  for (const param of Object.keys(messages) as Param[]) {
    const value = readParam(params[param]);

    if (value) {
      return { param, message: messages[param], token: `${param}:${value}` };
    }
  }

  return null;
}

/** Parâmetros que removem todos os toasts de sucesso da rota. */
export function clearedRouteToastParams<Param extends string>(
  messages: RouteToastMessages<Param>,
): Record<Param, undefined> {
  return Object.fromEntries(
    Object.keys(messages).map((param) => [param, undefined]),
  ) as Record<Param, undefined>;
}