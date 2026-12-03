import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { AppHeader } from "@/components/app-header";
import { EmployeeBottomNav } from "@/components/employee-bottom-nav";
import { colors } from "@/constants/colors";
import { AlertsResponse } from "@/lib/company-alerts";
import { CompanyAlertsPanel } from "./company-alerts";

export function EmployeeDashboardScreen() {
  const [data, setData] = useState<AlertsResponse | null>(null);
  const company = data?.companies[0]?.company;
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ScrollView>
        {data?.employee ? (
          <View style={styles.greeting}>
            <Text style={styles.role}>
              {data.employee.jobTitle || "Funcionário"}
            </Text>
            <Text style={styles.name}>
              Olá {data.employee.fullName.split(" ")[0]}!
            </Text>
          </View>
        ) : null}
        <CompanyAlertsPanel onLoaded={setData} />
      </ScrollView>
      {company ? (
        <EmployeeBottomNav
          activeTab="home"
          companyId={company.id}
          companyName={company.name}
        />
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  greeting: {
    padding: 20,
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#E1E1E1",
  },
  role: { fontSize: 11, color: colors.brandDeep },
  name: { fontSize: 24, fontWeight: "600", color: colors.brandDeep },
});
