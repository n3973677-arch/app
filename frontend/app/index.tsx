import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Video } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  isEncryptionSetup,
  getEncryptionKey,
  encryptText,
  decryptText,
  encryptBase64,
  decryptBase64,
} from '../utils/encryption';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;
const { width } = Dimensions.get('window');

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  image_base64?: string;
  video_base64?: string;
}

export default function ChatScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [tercerCodigo, setTercerCodigo] = useState(false);
  const [modoIntimo, setModoIntimo] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [encryptionKey, setEncryptionKey] = useState<string | null>(null);
  const [isEncrypted, setIsEncrypted] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Check encryption setup on mount
  useEffect(() => {
    checkEncryptionSetup();
  }, []);

  // Initialize user ID
  useEffect(() => {
    initializeUser();
  }, []);

  // Load history when user ID is set
  useEffect(() => {
    if (userId && encryptionKey !== undefined) {
      loadHistory();
    }
  }, [userId, encryptionKey]);

  const checkEncryptionSetup = async () => {
    try {
      const setupDone = await isEncryptionSetup();
      if (setupDone) {
        const key = await getEncryptionKey();
        setEncryptionKey(key);
        setIsEncrypted(true);
      } else {
        // No encryption setup, continue without encryption
        setEncryptionKey(null);
        setIsEncrypted(false);
      }
    } catch (error) {
      console.error('Error checking encryption:', error);
      setEncryptionKey(null);
      setIsEncrypted(false);
    }
  };

  const initializeUser = async () => {
    try {
      let storedUserId = await AsyncStorage.getItem('user_id');
      if (!storedUserId) {
        storedUserId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('user_id', storedUserId);
      }
      setUserId(storedUserId);
    } catch (error) {
      console.error('Error initializing user:', error);
    }
  };

  const loadHistory = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/history/${userId}`);
      const data = await response.json();
      
      if (data.messages) {
        // Decrypt messages if encryption is enabled
        if (isEncrypted && encryptionKey) {
          try {
            const decryptedMessages = data.messages.map((msg: Message) => {
              try {
                return {
                  ...msg,
                  content: msg.content ? decryptText(msg.content, encryptionKey) : '',
                  image_base64: msg.image_base64 ? decryptBase64(msg.image_base64, encryptionKey) : undefined,
                  video_base64: msg.video_base64 ? decryptBase64(msg.video_base64, encryptionKey) : undefined,
                };
              } catch (decryptError) {
                console.error('Error decrypting message:', decryptError);
                return {
                  ...msg,
                  content: '🔒 [Mensaje encriptado - error al desencriptar]',
                };
              }
            });
            setMessages(decryptedMessages);
          } catch (error) {
            console.error('Error decrypting history:', error);
            Alert.alert(
              '🔒 Error de Desencriptación',
              'No se pudieron desencriptar algunos mensajes. Esto puede ocurrir si cambiaste tu contraseña.'
            );
          }
        } else {
          setMessages(data.messages);
        }
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso necesario', 'Necesitamos acceso a tu galería');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.2,  // MUY baja calidad para reducir tamaño
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setSelectedImage(result.assets[0].base64);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'No se pudo seleccionar la imagen');
    }
  };

  const pickVideo = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso necesario', 'Necesitamos acceso a tu galería');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setSelectedVideo(result.assets[0].base64);
      }
    } catch (error) {
      console.error('Error picking video:', error);
      Alert.alert('Error', 'No se pudo seleccionar el video');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso necesario', 'Necesitamos acceso a tu cámara');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.2,  // MUY baja calidad
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setSelectedImage(result.assets[0].base64);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'No se pudo tomar la foto');
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim() && !selectedImage && !selectedVideo) return;

    // Prepare data for encryption/sending
    let textToSend = inputText;
    let imageToSend = selectedImage;
    let videoToSend = selectedVideo;

    // Encrypt if encryption is enabled
    if (isEncrypted && encryptionKey) {
      try {
        if (inputText) {
          textToSend = encryptText(inputText, encryptionKey);
        }
        if (selectedImage) {
          imageToSend = encryptBase64(selectedImage, encryptionKey);
        }
        if (selectedVideo) {
          videoToSend = encryptBase64(selectedVideo, encryptionKey);
        }
      } catch (error) {
        console.error('Error encrypting data:', error);
        Alert.alert('Error', 'No se pudo encriptar el mensaje');
        setLoading(false);
        return;
      }
    }

    // Display original (unencrypted) message to user
    const userMessage: Message = {
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString(),
      image_base64: selectedImage || undefined,
      video_base64: selectedVideo || undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setSelectedImage(null);
    setSelectedVideo(null);
    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          text: textToSend,
          tercer_codigo: tercerCodigo,
          modo_intimo: modoIntimo,
          image_base64: imageToSend,
          video_base64: videoToSend,
        }),
      });

      const data = await response.json();
      
      if (data.content) {
        // Decrypt response if encryption is enabled
        let responseContent = data.content;
        if (isEncrypted && encryptionKey) {
          try {
            responseContent = decryptText(data.content, encryptionKey);
          } catch (decryptError) {
            console.error('Error decrypting response:', decryptError);
            responseContent = '🔒 [Respuesta encriptada - error al desencriptar]';
          }
        }

        setMessages(prev => [...prev, {
          role: 'assistant',
          content: responseContent,
          timestamp: data.timestamp,
        }]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'No se pudo enviar el mensaje');
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    Alert.alert(
      '🚨 MODO PÁNICO',
      '⚠️ ADVERTENCIA: Esta acción borrará PERMANENTEMENTE todo tu historial de conversaciones.\n\n¿Estás completamente seguro?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: '🗑️ BORRAR TODO',
          style: 'destructive',
          onPress: async () => {
            try {
              await fetch(`${BACKEND_URL}/api/clear-history`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ user_id: userId }),
              });
              setMessages([]);
              setShowSidebar(false);
              Alert.alert('✅ Borrado', 'Todo el historial ha sido eliminado permanentemente');
            } catch (error) {
              console.error('Error clearing history:', error);
              Alert.alert('Error', 'No se pudo borrar el historial');
            }
          },
        },
      ]
    );
  };

  const createBackup = async () => {
    setBackupLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/backup-database`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user_id: userId }),
      });
      const data = await response.json();
      
      if (data.success) {
        Alert.alert(
          '✅ Backup Creado',
          `Se guardaron ${data.message_count} mensajes.\nFecha: ${new Date(data.backup_date).toLocaleString()}`
        );
      }
    } catch (error) {
      console.error('Error creating backup:', error);
      Alert.alert('Error', 'No se pudo crear el backup');
    } finally {
      setBackupLoading(false);
    }
  };

  const exportConversations = async () => {
    setExportLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/export-conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          user_id: userId,
          format: 'txt'
        }),
      });
      const data = await response.json();
      
      if (data.success) {
        Alert.alert(
          '📄 Conversaciones Exportadas',
          `Total de mensajes: ${data.message_count}\n\nEl contenido se ha guardado en el servidor.\n\n¿Quieres verlo?`,
          [
            { text: 'Cerrar', style: 'cancel' },
            {
              text: 'Ver Contenido',
              onPress: () => {
                Alert.alert('📝 Exportación', data.content.substring(0, 500) + '...\n\n[Contenido completo guardado]');
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error exporting conversations:', error);
      Alert.alert('Error', 'No se pudo exportar las conversaciones');
    } finally {
      setExportLoading(false);
    }
  };

  const renderMessage = (message: Message, index: number) => {
    const isUser = message.role === 'user';
    const isGuardian = message.content.includes('🛡️');

    return (
      <View
        key={index}
        style={[
          styles.messageContainer,
          isUser ? styles.userMessage : styles.botMessage,
          isGuardian && styles.guardianMessage,
        ]}
      >
        <View style={styles.messageHeader}>
          <Text style={styles.messageRole}>
            {isUser ? '👤 Tú' : isGuardian ? '🛡️ Guardian' : '🌸 Grok'}
          </Text>
        </View>
        
        {message.image_base64 && (
          <Image
            source={{ uri: `data:image/jpeg;base64,${message.image_base64}` }}
            style={styles.messageImage}
            resizeMode="cover"
          />
        )}
        
        {message.video_base64 && (
          <Video
            source={{ uri: `data:video/mp4;base64,${message.video_base64}` }}
            style={styles.messageVideo}
            useNativeControls
            resizeMode="contain"
          />
        )}
        
        <Text style={[styles.messageText, isUser && styles.userMessageText]}>
          {message.content}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🏰 El Lugar</Text>
          <TouchableOpacity
            onPress={() => setShowSidebar(true)}
            style={styles.menuButton}
          >
            <Ionicons name="menu" size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>🌸</Text>
              <Text style={styles.emptyStateSubtext}>Bienvenido a El Lugar</Text>
              <Text style={styles.emptyStateDescription}>
                Un espacio seguro para conversar
              </Text>
            </View>
          )}
          {messages.map((msg, idx) => renderMessage(msg, idx))}
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#4dabf7" />
              <Text style={styles.loadingText}>Pensando...</Text>
            </View>
          )}
        </ScrollView>

        {/* Image/Video Preview */}
        {(selectedImage || selectedVideo) && (
          <View style={styles.mediaPreview}>
            {selectedImage && (
              <View style={styles.previewContainer}>
                <Image
                  source={{ uri: `data:image/jpeg;base64,${selectedImage}` }}
                  style={styles.previewImage}
                />
                <TouchableOpacity
                  style={styles.removeMediaButton}
                  onPress={() => setSelectedImage(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#ff6b6b" />
                </TouchableOpacity>
              </View>
            )}
            {selectedVideo && (
              <View style={styles.previewContainer}>
                <Text style={styles.videoPreviewText}>📹 Video seleccionado</Text>
                <TouchableOpacity
                  style={styles.removeMediaButton}
                  onPress={() => setSelectedVideo(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#ff6b6b" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Input Area */}
        <View style={styles.inputContainer}>
          <View style={styles.mediaButtonsRow}>
            <TouchableOpacity style={styles.mediaButton} onPress={takePhoto}>
              <Ionicons name="camera" size={24} color="#4dabf7" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaButton} onPress={pickImage}>
              <Ionicons name="image" size={24} color="#4dabf7" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaButton} onPress={pickVideo}>
              <Ionicons name="videocam" size={24} color="#4dabf7" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Escribe un mensaje..."
              placeholderTextColor="#999"
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[styles.sendButton, loading && styles.sendButtonDisabled]}
              onPress={sendMessage}
              disabled={loading}
            >
              <Ionicons name="send" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Sidebar Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showSidebar}
          onRequestClose={() => setShowSidebar(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowSidebar(false)}
          >
            <View style={styles.sidebar}>
              <Text style={styles.sidebarTitle}>⚙️ Sistema</Text>
              
              {/* Encryption Status */}
              <View style={[styles.sidebarButton, isEncrypted ? styles.encryptedBox : styles.unencryptedBox]}>
                <Ionicons
                  name={isEncrypted ? 'shield-checkmark' : 'shield-outline'}
                  size={24}
                  color={isEncrypted ? '#51cf66' : '#ff6b6b'}
                />
                <Text style={styles.sidebarButtonText}>
                  {isEncrypted ? '🔒 E2E Activa' : '🔓 Sin Encriptar'}
                </Text>
              </View>

              {!isEncrypted && (
                <TouchableOpacity
                  style={[styles.sidebarButton, styles.setupEncryptionButton]}
                  onPress={() => {
                    setShowSidebar(false);
                    router.push('/setup-encryption');
                  }}
                >
                  <Ionicons name="lock-closed" size={24} color="#4dabf7" />
                  <Text style={styles.sidebarButtonText}>🔐 Activar E2E</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity
                style={styles.sidebarButton}
                onPress={() => {
                  setTercerCodigo(!tercerCodigo);
                }}
              >
                <Ionicons
                  name={tercerCodigo ? 'checkbox' : 'square-outline'}
                  size={24}
                  color="#4dabf7"
                />
                <Text style={styles.sidebarButtonText}>⚡ Tercer Código</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.sidebarButton, modoIntimo && styles.intimoActiveBox]}
                onPress={() => {
                  setModoIntimo(!modoIntimo);
                }}
              >
                <Ionicons
                  name={modoIntimo ? 'heart' : 'heart-outline'}
                  size={24}
                  color={modoIntimo ? '#e64980' : '#4dabf7'}
                />
                <Text style={[styles.sidebarButtonText, modoIntimo && styles.intimoActiveText]}>
                  {modoIntimo ? '🔥 Modo Íntimo ON' : '💋 Modo Íntimo'}
                </Text>
              </TouchableOpacity>

              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>💾 Respaldo de Datos</Text>

              <TouchableOpacity
                style={[styles.sidebarButton, styles.backupButton]}
                onPress={createBackup}
                disabled={backupLoading}
              >
                <Ionicons name="cloud-upload" size={24} color="#51cf66" />
                <Text style={[styles.sidebarButtonText, styles.backupButtonText]}>
                  {backupLoading ? 'Creando...' : '💾 Crear Backup'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.sidebarButton, styles.exportButton]}
                onPress={exportConversations}
                disabled={exportLoading}
              >
                <Ionicons name="document-text" size={24} color="#339af0" />
                <Text style={[styles.sidebarButtonText, styles.exportButtonText]}>
                  {exportLoading ? 'Exportando...' : '📄 Exportar Chat'}
                </Text>
              </TouchableOpacity>

              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>⚠️ Zona Peligrosa</Text>

              <TouchableOpacity
                style={[styles.sidebarButton, styles.panicButton]}
                onPress={clearHistory}
              >
                <Ionicons name="alert-circle" size={24} color="#ff6b6b" />
                <Text style={[styles.sidebarButtonText, styles.panicButtonText]}>
                  🚨 MODO PÁNICO
                </Text>
              </TouchableOpacity>

              <Text style={styles.warningText}>
                ⚠️ Modo Pánico borra PERMANENTEMENTE todo el historial
              </Text>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowSidebar(false)}
              >
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#4dabf7',
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  menuButton: {
    padding: 8,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 100,
  },
  emptyStateText: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateSubtext: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptyStateDescription: {
    fontSize: 16,
    color: '#666',
  },
  messageContainer: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#4dabf7',
  },
  botMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  guardianMessage: {
    backgroundColor: '#ffe066',
    borderColor: '#ffd43b',
  },
  messageHeader: {
    marginBottom: 4,
  },
  messageRole: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
  },
  messageText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
  },
  userMessageText: {
    color: '#fff',
  },
  messageImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 8,
  },
  messageVideo: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  loadingText: {
    marginLeft: 8,
    color: '#666',
    fontSize: 14,
  },
  mediaPreview: {
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  previewContainer: {
    position: 'relative',
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  videoPreviewText: {
    fontSize: 14,
    color: '#666',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  removeMediaButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  inputContainer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    padding: 12,
  },
  mediaButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 8,
  },
  mediaButton: {
    padding: 8,
    marginRight: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    backgroundColor: '#f8f9fa',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    marginRight: 8,
  },
  sendButton: {
    width: 44,
    height: 44,
    backgroundColor: '#4dabf7',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sidebar: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  sidebarTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#333',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 12,
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#e9ecef',
    marginVertical: 16,
  },
  sidebarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 12,
  },
  sidebarButtonText: {
    fontSize: 16,
    marginLeft: 12,
    color: '#333',
    fontWeight: '600',
  },
  backupButton: {
    backgroundColor: '#d3f9d8',
  },
  backupButtonText: {
    color: '#2b8a3e',
  },
  exportButton: {
    backgroundColor: '#d0ebff',
  },
  exportButtonText: {
    color: '#1864ab',
  },
  panicButton: {
    backgroundColor: '#ffe5e5',
  },
  panicButtonText: {
    color: '#ff6b6b',
  },
  warningText: {
    fontSize: 12,
    color: '#ff6b6b',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  closeButton: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#4dabf7',
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  encryptedBox: {
    backgroundColor: '#d3f9d8',
    borderWidth: 2,
    borderColor: '#51cf66',
  },
  unencryptedBox: {
    backgroundColor: '#ffe5e5',
    borderWidth: 2,
    borderColor: '#ff6b6b',
  },
  setupEncryptionButton: {
    backgroundColor: '#e7f5ff',
  },
  intimoActiveBox: {
    backgroundColor: '#ffe0f0',
    borderWidth: 2,
    borderColor: '#e64980',
  },
  intimoActiveText: {
    color: '#e64980',
    fontWeight: 'bold',
  },
});