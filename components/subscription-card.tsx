import { Image } from "expo-image";
import { useState, useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { BorderRadius, CategoryColors, Shadows } from "@/constants/theme";
import { useThemeColor } from "@/hooks/use-theme-color";
import { getServiceLogoUrl } from "@/lib/service-logos";
import { fetchIconUrl, getIconChar } from "@/lib/icon-utils";
import { 
  Subscription, 
  formatCurrency, 
  formatDate,
  CATEGORY_LABELS,
  CYCLE_LABELS,
} from "@/types/subscription";

interface SubscriptionCardProps {
  subscription: Subscription;
  onPress?: () => void;
}

export function SubscriptionCard({ subscription, onPress }: SubscriptionCardProps) {
  const cardBackground = useThemeColor({}, "cardBackground");
  const textSecondary = useThemeColor({}, "textSecondary");
  const categoryColor = CategoryColors[subscription.category] || CategoryColors.other;
  
  const [logoError, setLogoError] = useState(false);
  const [clearbitIcon, setClearbitIcon] = useState<string | null>(null);
  const logoUrl = getServiceLogoUrl(subscription.name);

  useEffect(() => {
    const loadClearbitIcon = async () => {
      try {
        const icon = await fetchIconUrl(subscription.name, subscription.id);
        setClearbitIcon(icon);
      } catch (error) {
        console.error(`Failed to load Clearbit icon for ${subscription.name}:`, error);
      }
    };

    loadClearbitIcon();
  }, [subscription.name, subscription.id]);

  const displayIcon = clearbitIcon || logoUrl;
  const iconChar = getIconChar(subscription.name);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: cardBackground },
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.content}>
        {/* ロゴまたはカテゴリカラー */}
        <View style={styles.logoContainer}>
          {displayIcon && !logoError ? (
            <Image
              source={{ uri: displayIcon }}
              style={styles.logo}
              contentFit="contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <View style={[styles.categoryIndicator, { backgroundColor: categoryColor }]}>
              <ThemedText style={styles.categoryInitial}>
                {iconChar}
              </ThemedText>
            </View>
          )}
        </View>
        
        <View style={styles.leftSection}>
          <ThemedText style={styles.name} numberOfLines={1}>
            {subscription.name}
          </ThemedText>
          <ThemedText style={[styles.meta, { color: textSecondary }]}>
            {CATEGORY_LABELS[subscription.category]} · 次回 {formatDate(subscription.nextBillingDate)}
          </ThemedText>
        </View>
        <View style={styles.rightSection}>
          <ThemedText style={styles.amount}>
            {formatCurrency(subscription.amount)}
          </ThemedText>
          <ThemedText style={[styles.cycle, { color: textSecondary }]}>
            {CYCLE_LABELS[subscription.cycle]}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    marginHorizontal: 16,
    marginVertical: 6,
    ...Shadows.card,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  logoContainer: {
    marginRight: 14,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
  },
  categoryIndicator: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryInitial: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 24,
  },
  leftSection: {
    flex: 1,
    marginRight: 12,
  },
  rightSection: {
    alignItems: "flex-end",
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 21,
    marginBottom: 3,
  },
  meta: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  amount: {
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 22,
    letterSpacing: -0.3,
  },
  cycle: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
});
