import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Theme {
  id: string;
  name: string;
  emoji: string;
  colors: {
    background: string;
    surface: string;
    surfaceLight: string;
    primary: string;
    primaryDark: string;
    accent: string;
    accentDark: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    userBubble: string;
    botBubble: string;
    success: string;
    error: string;
  };
}

export const THEMES: Theme[] = [
  {
    id: 'gold',
    name: 'Oro Oscuro',
    emoji: '🌟',
    colors: {
      background: '#0a0a0a',
      surface: '#1a1a2e',
      surfaceLight: '#16213e',
      primary: '#d4af37',
      primaryDark: '#aa8a2e',
      accent: '#ff6b9d',
      accentDark: '#e85d8c',
      text: '#ffffff',
      textSecondary: '#888888',
      textMuted: '#666666',
      border: 'rgba(212, 175, 55, 0.2)',
      userBubble: 'rgba(212, 175, 55, 0.15)',
      botBubble: 'rgba(255, 107, 157, 0.1)',
      success: '#4ade80',
      error: '#f87171',
    },
  },
  {
    id: 'neon',
    name: 'Neón Cyber',
    emoji: '💜',
    colors: {
      background: '#0d0221',
      surface: '#1a0533',
      surfaceLight: '#2d1155',
      primary: '#00f5ff',
      primaryDark: '#00c4cc',
      accent: '#ff00ff',
      accentDark: '#cc00cc',
      text: '#ffffff',
      textSecondary: '#9d8ec7',
      textMuted: '#6b5b95',
      border: 'rgba(0, 245, 255, 0.2)',
      userBubble: 'rgba(0, 245, 255, 0.15)',
      botBubble: 'rgba(255, 0, 255, 0.1)',
      success: '#39ff14',
      error: '#ff3366',
    },
  },
  {
    id: 'rose',
    name: 'Rosa Elegante',
    emoji: '🌹',
    colors: {
      background: '#1a0a10',
      surface: '#2d1520',
      surfaceLight: '#3d2030',
      primary: '#ff6b9d',
      primaryDark: '#e85d8c',
      accent: '#ffd700',
      accentDark: '#ccac00',
      text: '#ffffff',
      textSecondary: '#c4899e',
      textMuted: '#8b5a6b',
      border: 'rgba(255, 107, 157, 0.2)',
      userBubble: 'rgba(255, 107, 157, 0.15)',
      botBubble: 'rgba(255, 215, 0, 0.1)',
      success: '#4ade80',
      error: '#ff4444',
    },
  },
  {
    id: 'emerald',
    name: 'Esmeralda',
    emoji: '💚',
    colors: {
      background: '#0a1a0a',
      surface: '#0d2818',
      surfaceLight: '#1a3a25',
      primary: '#50c878',
      primaryDark: '#3da862',
      accent: '#ffd700',
      accentDark: '#ccac00',
      text: '#ffffff',
      textSecondary: '#7eb89a',
      textMuted: '#5a8a6e',
      border: 'rgba(80, 200, 120, 0.2)',
      userBubble: 'rgba(80, 200, 120, 0.15)',
      botBubble: 'rgba(255, 215, 0, 0.1)',
      success: '#50c878',
      error: '#ff6b6b',
    },
  },
  {
    id: 'blood',
    name: 'Sangre Oscura',
    emoji: '🖤',
    colors: {
      background: '#0a0000',
      surface: '#1a0505',
      surfaceLight: '#2d0a0a',
      primary: '#dc143c',
      primaryDark: '#b01030',
      accent: '#ff4500',
      accentDark: '#cc3700',
      text: '#ffffff',
      textSecondary: '#c47070',
      textMuted: '#8a4a4a',
      border: 'rgba(220, 20, 60, 0.2)',
      userBubble: 'rgba(220, 20, 60, 0.15)',
      botBubble: 'rgba(255, 69, 0, 0.1)',
      success: '#4ade80',
      error: '#ff0000',
    },
  },
];

const THEME_KEY = 'el_lugar_theme';

export const saveTheme = async (themeId: string): Promise<void> => {
  await AsyncStorage.setItem(THEME_KEY, themeId);
};

export const loadTheme = async (): Promise<string> => {
  const saved = await AsyncStorage.getItem(THEME_KEY);
  return saved || 'gold';
};

export const getThemeById = (id: string): Theme => {
  return THEMES.find(t => t.id === id) || THEMES[0];
};
