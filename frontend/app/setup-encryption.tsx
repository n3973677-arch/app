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

export default function SetupEncryption() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSetup = async () => {
    // Validation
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
      // Generate encryption key
      await generateEncryptionKey(password);

      Alert.alert(
        '🔒 Encriptación Activada',
        'Tus mensajes, imágenes y videos ahora están completamente encriptados. Solo tú puedes leerlos.\n\n⚠️ IMPORTANTE: Si olvidas esta contraseña, perderás TODOS tus datos permanentemente.',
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
          <View style={styles.header}>
            <Ionicons name="shield-checkmark" size={80} color="#4dabf7" />
            <Text style={styles.title}>🔒 Encriptación E2E</Text>
            <Text style={styles.subtitle}>
              Configura tu contraseña maestra
            </Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>✨ Máxima Privacidad</Text>
            <Text style={styles.infoText}>
              • Tus mensajes se encriptan en tu dispositivo{'\n'}
              • Nadie puede leerlos (ni siquiera el servidor){'\n'}
              • Solo tú tienes la clave{'\n'}
              • Protección tipo WhatsApp/Signal
            </Text>
          </View>

          <View style={styles.warningBox}>
            <Text style={styles.warningTitle}>⚠️ MUY IMPORTANTE</Text>
            <Text style={styles.warningText}>
              Si olvidas esta contraseña, perderás TODOS tus datos permanentemente. No hay forma de recuperarlos.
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
                placeholderTextColor="#999"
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
                  color="#666"
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Confirmar Contraseña</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repite la contraseña"
              placeholderTextColor="#999"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            style={[styles.setupButton, loading && styles.setupButtonDisabled]}
            onPress={handleSetup}
            disabled={loading}
          >
            <Ionicons name="shield-checkmark" size={24} color="#fff" />
            <Text style={styles.setupButtonText}>
              {loading ? 'Configurando...' : 'Activar Encriptación E2E'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.skipButtonText}>
              Continuar sin encriptación
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
  infoBox: {
    backgroundColor: '#d0ebff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1864ab',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#1864ab',
    lineHeight: 22,
  },
  warningBox: {
    backgroundColor: '#ffe5e5',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ff6b6b',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#ff6b6b',
    lineHeight: 22,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  passwordInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
  },
  setupButton: {
    flexDirection: 'row',
    backgroundColor: '#4dabf7',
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
    color: '#fff',
    marginLeft: 8,
  },
  skipButton: {
    padding: 16,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 14,
    color: '#666',
    textDecorationLine: 'underline',
  },
});
