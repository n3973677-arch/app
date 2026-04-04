import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { generateEncryptionKey } from '../utils/encryption';

const COLORS = {
  background: '#0a0a0a',
  surface: '#1a1a2e',
  surfaceLight: '#16213e',
  gold: '#d4af37',
  pink: '#ff6b9d',
  text: '#ffffff',
  textSecondary: '#888888',
  border: 'rgba(212, 175, 55, 0.2)',
  success: '#4ade80',
  error: '#f87171',
};

export default function SetupEncryption() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSetup = async () => {
    if (!password || password.length < 8) {
      Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }

    setLoading(true);

    try {
      await generateEncryptionKey(password);

      Alert.alert(
        '🔒 Encriptación Activada',
        'Tus mensajes están completamente encriptados.\n\n⚠️ Si olvidas esta contraseña, perderás TODOS tus datos.',
        [
          {
            text: 'Entendido',
            onPress: () => router.replace('/'),
          },
        ]
      );
    } catch (error) {
      console.error('Error setting up encryption:', error);
      Alert.alert('Error', 'No se pudo configurar la encriptación');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
            <Text style={styles.backText}>Volver</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Ionicons name="shield-checkmark" size={80} color={COLORS.gold} />
            <Text style={styles.title}>🔒 Encriptación E2E</Text>
            <Text style={styles.subtitle}>Configura tu contraseña maestra</Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>✨ Máxima Privacidad</Text>
            <Text style={styles.infoText}>
              • Mensajes encriptados en tu dispositivo{'\n'}
              • Nadie puede leerlos (ni el servidor){'\n'}
              • Solo tú tienes la clave{'\n'}
              • Protección tipo Signal
            </Text>
          </View>

          <View style={styles.warningBox}>
            <Text style={styles.warningTitle}>⚠️ MUY IMPORTANTE</Text>
            <Text style={styles.warningText}>
              Si olvidas esta contraseña, perderás TODOS tus datos. No hay recuperación posible.
            </Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Contraseña Maestra</Text>
            <View style={styles.passwordInput}>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Mínimo 8 caracteres"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Confirmar Contraseña</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repite la contraseña"
              placeholderTextColor={COLORS.textSecondary}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            style={[styles.setupButton, loading && styles.setupButtonDisabled]}
            onPress={handleSetup}
            disabled={loading}
          >
            <Ionicons name="shield-checkmark" size={24} color={COLORS.background} />
            <Text style={styles.setupButtonText}>
              {loading ? 'Configurando...' : 'Activar Encriptación E2E'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={() => router.back()}
          >
            <Text style={styles.skipButtonText}>Volver sin activar</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backText: {
    color: COLORS.text,
    fontSize: 16,
    marginLeft: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  infoBox: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.gold,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 22,
  },
  warningBox: {
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.error,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: COLORS.error,
    lineHeight: 22,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 12,
  },
  passwordInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    color: COLORS.text,
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
  },
  setupButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.gold,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  setupButtonDisabled: {
    opacity: 0.5,
  },
  setupButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.background,
    marginLeft: 8,
  },
  skipButton: {
    padding: 16,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textDecorationLine: 'underline',
  },
});
