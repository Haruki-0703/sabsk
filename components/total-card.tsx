import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { BorderRadius, Gradients, Shadows } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { formatCurrency } from "@/types/subscription";

interface TotalCardProps {
  monthlyTotal: number;
  yearlyTotal: number;
  subscriptionCount: number;
}

export function TotalCard({ monthlyTotal, yearlyTotal, subscriptionCount }: TotalCardProps) {
  const scheme = useColorScheme() ?? "light";

  return (
    <LinearGradient
      colors={Gradients.hero[scheme]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      {/* 装飾の円 */}
      <View style={[styles.orb, styles.orbLarge]} />
      <View style={[styles.orb, styles.orbSmall]} />

      <ThemedText style={styles.label}>今月のサブスク</ThemedText>
      <View style={styles.amountRow}>
        <ThemedText style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
          {formatCurrency(monthlyTotal)}
        </ThemedText>
        <ThemedText style={styles.perMonth}>/ 月</ThemedText>
      </View>

      <View style={styles.footer}>
        <View style={styles.pill}>
          <ThemedText style={styles.pillText}>年間 {formatCurrency(yearlyTotal)}</ThemedText>
        </View>
        <View style={styles.pill}>
          <ThemedText style={styles.pillText}>{subscriptionCount}件</ThemedText>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    padding: 24,
    borderRadius: BorderRadius.xl,
    overflow: "hidden",
    ...Shadows.floating,
  },
  orb: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  orbLarge: { width: 180, height: 180, right: -50, top: -70 },
  orbSmall: { width: 90, height: 90, right: 60, bottom: -40 },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.85)",
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 6,
  },
  amount: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -1,
    includeFontPadding: false,
    flexShrink: 1,
  },
  perMonth: {
    marginLeft: 6,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.8)",
  },
  footer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 20,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  pillText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
