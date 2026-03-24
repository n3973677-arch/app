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
  const [userId, setUserId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [tercerCodigo, setTercerCodigo] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [showImagePrompt, setShowImagePrompt] = useState(false);
  const [imagePrompt, setImagePrompt] = useState('');
  const [generatingImage, setGeneratingImage] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Initialize user ID
  useEffect(() => {
    initializeUser();
  }, []);

  // Load history when user ID is set
  useEffect(() => {
    if (userId) {
      loadHistory();
    }
  }, [userId]);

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
        setMessages(data.messages);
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
        quality: 0.7,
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
        quality: 0.7,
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

    const userMessage: Message = {
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString(),
      image_base64: selectedImage || undefined,
      video_base64: selectedVideo || undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    const tempImage = selectedImage;
    const tempVideo = selectedVideo;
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
          text: inputText,
          tercer_codigo: tercerCodigo,
          image_base64: tempImage,
          video_base64: tempVideo,
        }),
      });

      const data = await response.json();
      
      if (data.content) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.content,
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
            <TouchableOpacity 
              style={[styles.mediaButton, styles.generateButton]} 
              onPress={() => setShowImagePrompt(true)}
              disabled={generatingImage}
            >
              <Ionicons name="sparkles" size={24} color="#9775fa" />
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

        {/* Image Generation Prompt Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showImagePrompt}
          onRequestClose={() => setShowImagePrompt(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowImagePrompt(false)}
          >
            <View style={styles.promptModal} onStartShouldSetResponder={() => true}>
              <Text style={styles.promptTitle}>🎨 Generar Imagen con IA</Text>
              <Text style={styles.promptSubtitle}>
                Describe la imagen que quieres crear (sin restricciones)
              </Text>
              
              <TextInput
                style={styles.promptInput}
                value={imagePrompt}
                onChangeText={setImagePrompt}
                placeholder="Ej: Un dragón volando sobre una ciudad cyberpunk..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
                maxLength={500}
              />

              <View style={styles.promptButtons}>
                <TouchableOpacity
                  style={[styles.promptButton, styles.cancelButton]}
                  onPress={() => {
                    setShowImagePrompt(false);
                    setImagePrompt('');
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.promptButton, styles.generateButtonFull]}
                  onPress={generateImage}
                  disabled={!imagePrompt.trim() || generatingImage}
                >
                  <Ionicons name="sparkles" size={20} color="#fff" />
                  <Text style={styles.generateButtonText}>
                    {generatingImage ? 'Generando...' : 'Generar'}
                  </Text>
                </TouchableOpacity>
              </View>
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
  generateButton: {
    backgroundColor: '#f3e5ff',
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
  promptModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '70%',
  },
  promptTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  promptSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  promptInput: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  promptButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  promptButton: {
    flex: 1,
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#f8f9fa',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  generateButtonFull: {
    backgroundColor: '#9775fa',
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 8,
  },
});