import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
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
  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setError(false);
    onLoaded?.(null);
    getCompanyAlerts(companyId)
      .then((result) => {
        if (active) {
          setData(result);
          onLoaded?.(result);
        }
      })
      .catch(() => {
        if (active) {
          setData(null);
          setError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companyId, onLoaded]);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => load(), [load, attempt]));

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>ALERTAS</Text>
      {linkCompanies && !loading && !error && data && data.totalAlerts > 0 ? (
        <Text style={styles.summary}>
          {data.totalAlerts} alertas em suas empresas
        </Text>
      ) : null}
      {loading ? (
        <Spinner />
      ) : error ? (
        <>
          <Text>Não foi possível carregar os alertas.</Text>
          <Button
            label="Tentar novamente"
            onPress={() => setAttempt((value) => value + 1)}
          />
        </>
      ) : data?.totalAlerts === 0 ? (
        <Text>Nenhum alerta ativo.</Text>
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
    fontSize: 11,
  },
  section: { padding: 20, gap: 12 },
  heading: { fontSize: 11, fontWeight: "500", color: colors.brandDeep },
  company: { fontSize: 13, fontWeight: "600", color: colors.brandDeep },
  group: { gap: 8 },
});
