/**
 * SubscK - サブスク管理アプリ テーマ設定
 * v1.6.0 リニューアル: インディゴ基調のモダンなデザイントークン
 */

import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#12131A",
    textSecondary: "#6B7080",
    background: "#F5F6FA",
    cardBackground: "#FFFFFF",
    surfaceMuted: "#EEF0F6",
    tint: "#5B5FEF",
    tintSoft: "#ECECFE",
    icon: "#6B7080",
    tabIconDefault: "#9AA0B4",
    tabIconSelected: "#5B5FEF",
    destructive: "#F04438",
    success: "#12B76A",
    warning: "#F79009",
    border: "#E4E7EF",
  },
  dark: {
    text: "#F4F5F9",
    textSecondary: "#9AA0B4",
    background: "#0B0C12",
    cardBackground: "#161821",
    surfaceMuted: "#1F222D",
    tint: "#8B8EFF",
    tintSoft: "#23244A",
    icon: "#9AA0B4",
    tabIconDefault: "#6B7080",
    tabIconSelected: "#8B8EFF",
    destructive: "#FF6B60",
    success: "#32D583",
    warning: "#FDB022",
    border: "#262936",
  },
};

/** ヒーローカードなどのグラデーション（light, dark） */
export const Gradients = {
  hero: {
    light: ["#5B5FEF", "#8B5CF6"] as const,
    dark: ["#4D51D8", "#7442E0"] as const,
  },
};

// カテゴリカラー
export const CategoryColors: Record<string, string> = {
  entertainment: "#F79009",
  music: "#9E5CF6",
  video: "#F63D68",
  productivity: "#5B5FEF",
  cloud: "#2E90FA",
  gaming: "#12B76A",
  news: "#F04438",
  fitness: "#EE7A36",
  other: "#8A90A5",
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

// スペーシング
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

// ボーダー半径
export const BorderRadius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 9999,
};

// 影（カード用・浮いた要素用）
export const Shadows = {
  card: {
    shadowColor: "#1B1D3A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  floating: {
    shadowColor: "#5B5FEF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
};

// タイポグラフィ
export const Typography = {
  largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: "800" as const, letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "700" as const, letterSpacing: -0.3 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: "600" as const },
  body: { fontSize: 16, lineHeight: 22, fontWeight: "400" as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "500" as const },
};
