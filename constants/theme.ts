/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

// ============ UNIFIED COLOR PALETTE ============
// Earthy, warm tones for the entire app
export const AppColors = {
  // Primary Colors
  primary: '#a67b47',        // Accent color
  primaryLight: '#d8b892',   // Header color
  primaryDark: '#3e3327',    // Dark text
  
  // Background Colors
  bgMain: '#f7f0e3',         // Main background
  bgPanel: '#f0e3cf',        // Panel/sidebar background
  bgLight: '#faf8f4',        // Light background
  bgWhite: '#ffffff',        // White
  
  // Text Colors
  textPrimary: '#3e3327',    // Main text
  textSecondary: '#666666',  // Secondary text
  textLight: '#999999',      // Light text
  
  // Semantic Colors
  success: '#4CAF50',
  error: '#ff4d4f',
  warning: '#ffc069',
  info: '#1890ff',
  
  // Border & Divider
  borderColor: '#e8e4dc',
  dividerColor: '#ddd',
  
  // Overlay
  overlay: '#00000055',
  overlay80: '#00000080',
};

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: AppColors.textPrimary,
    background: AppColors.bgMain,
    tint: AppColors.primary,
    icon: AppColors.textSecondary,
    tabIconDefault: AppColors.textSecondary,
    tabIconSelected: AppColors.primary,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
