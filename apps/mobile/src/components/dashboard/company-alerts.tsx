import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/button";
import { Spinner } from "@/components/spinner";
import { colors } from "@/constants/colors";
import {
  AlertsResponse,
  describeCompanyAlert,
  getCompanyAlerts,
} from "@/lib/company-alerts";
import { DashboardAlertCard } from "./dashboard-alert-card";

export function CompanyAlertsPanel({
  companyId,
  onLoaded,
  linkCompanies = false,
}: {
  companyId?: string;
  onLoaded?: (data: AlertsResponse | null) => void;
  linkCompanies?: boolean;
}) {
  const router = useRouter();
  const [data, setData] = useState<AlertsResponse | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => { onLoadedRef.current = onLoaded; }, [onLoaded]);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(false);
    const minimumLoadingTime = new Promise<void>((resolve) => setTimeout(resolve, 600));
    try {
      const result = await getCompanyAlerts(companyId);
      if (id === requestId.current) {
        setData(result);
        onLoadedRef.current?.(result);
      }
    } catch {
      if (id === requestId.current) {
        setData(null);
        setError(true);
      }
    } finally {
      await minimumLoadingTime;
      if (id === requestId.current) setLoading(false);
    }
  }, [companyId]);
  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>ALERTAS</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Atualizar alertas"
          accessibilityState={{ disabled: loading }}
          disabled={loading}
          hitSlop={8}
          onPress={() => void load()}
          style={styles.refresh}
        >
          <MaterialCommunityIcons name="refresh" size={22} color={colors.brandDeep} />
        </Pressable>
      </View>
      {linkCompanies && !loading && !error && data && data.totalAlerts > 0 ? (
        <Text style={styles.summary}>
          {data.totalAlerts} alertas em suas empresas
        </Text>
      ) : null}
      {loading ? (
        <View accessibilityRole="progressbar" accessibilityLabel="Atualizando alertas" style={styles.loading}>
          <Spinner size="large" />
          <Text style={styles.emptySubtitle}>Atualizando alertas...</Text>
        </View>
      ) : error ? (
        <>
          <Text>Não foi possível carregar os alertas.</Text>
          <Button
            label="Tentar novamente"
            onPress={() => void load()}
          />
        </>
      ) : data?.totalAlerts === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialCommunityIcons name="check-circle-outline" size={36} color={colors.brandDeep} />
          <Text style={styles.emptyTitle}>Tudo certo!</Text>
          <Text style={styles.emptySubtitle}>Nenhum alerta no momento.</Text>
        </View>
      ) : (
        data?.companies
          .filter((item) => item.alerts.length > 0)
          .map((item) => (
            <View key={item.company.id} style={styles.group}>
              <Text style={styles.company}>
                {item.company.name} · {item.alerts.length} alertas
              </Text>
              {item.alerts.map((alert, index) => (
                <DashboardAlertCard
                  key={`${alert.type}-${index}`}
                  {...describeCompanyAlert(alert)}
                  severity={alert.severity}
                  onPress={
                    linkCompanies
                      ? () =>
                          router.push({
                            pathname: "/company-home",
                            params: {
                              id: item.company.id,
                              name: item.company.name,
                              address: item.company.address ?? "",
                            },
                          })
                      : undefined
                  }
                />
              ))}
            </View>
          ))
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  summary: {
    backgroundColor: colors.danger,
    borderRadius: 7,
    padding: 16,
    color: colors.brandDeep,
    fontSize: 13,
    lineHeight: 19,
  },
  section: { padding: 20, gap: 12 },
  headingRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  heading: { fontSize: 13, fontWeight: "600", color: colors.brandDeep },
  refresh: { alignItems: "center", justifyContent: "center", width: 32, height: 32 },
  loading: { alignItems: "center", backgroundColor: colors.white, borderRadius: 7, gap: 12, padding: 24 },
  emptyCard: { alignItems: "center", backgroundColor: colors.white, borderRadius: 7, gap: 6, padding: 24 },
  emptyTitle: { color: colors.textDark, fontSize: 15, fontWeight: "600" },
  emptySubtitle: { color: colors.textDarkMuted, fontSize: 13, lineHeight: 19, textAlign: "center" },
  company: { fontSize: 14, lineHeight: 20, fontWeight: "600", color: colors.brandDeep },
  group: { gap: 8 },
});
