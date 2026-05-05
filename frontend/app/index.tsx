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
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as Speech from 'expo-speech';
import { useAudioRecorder, RecordingPresets, AudioModule } from 'expo-audio';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  isEncryptionSetup,
  getEncryptionKey,
  encryptText,
  decryptText,
  encryptBase64,
  decryptBase64,
  resetEncryption,
} from '../utils/encryption';
import { THEMES, Theme, loadTheme, saveTheme, getThemeById } from '../utils/themes';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;
const { width } = Dimensions.get('window');

// Dark Mode Colors
const COLORS = {
  background: '#0a0a0a',
  surface: '#1a1a2e',
  surfaceLight: '#16213e',
  gold: '#d4af37',
  goldDark: '#aa8a2e',
  pink: '#ff6b9d',
  pinkDark: '#e85d8c',
  text: '#ffffff',
  textSecondary: '#888888',
  textMuted: '#666666',
  border: 'rgba(212, 175, 55, 0.2)',
  userBubble: 'rgba(212, 175, 55, 0.15)',
  botBubble: 'rgba(255, 107, 157, 0.1)',
  success: '#4ade80',
  error: '#f87171',
};

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  image_base64?: string;
  video_base64?: string;
  audio_base64?: string;
  sources?: string[];
  grok_estado?: {
    estado: string;
    emoji: string;
    intensidad?: number;
    descripcion?: string;
  };
  guardian_estado?: {
    estado: string;
    emoji: string;
    descripcion?: string;
  };
  poeta_verso?: string;
  tercer_codigo_activo?: boolean;
  cached?: boolean;
  reactions?: { [emoji: string]: number };
}

interface Personality {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

interface Memory {
  fact: string;
  category: string;
  created_at: string;
}

interface UserData {
  email: string;
  name: string;
  role: string;
}

export default function ChatScreen() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [userData, setUserData] = useState<UserData | null>(null);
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
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  
  // Conversations State
  const [conversations, setConversations] = useState<any[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [showConversationsModal, setShowConversationsModal] = useState(false);
  
  // Admin Panel State
  const [invitations, setInvitations] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [newInvitationUses, setNewInvitationUses] = useState('5');
  const [invitationNotes, setInvitationNotes] = useState('');
  const [lastCreatedInvitation, setLastCreatedInvitation] = useState<any>(null);

  // Music Recognition State
  const [isRecordingMusic, setIsRecordingMusic] = useState(false);
  const [recognizedSong, setRecognizedSong] = useState<any>(null);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [musicLoading, setMusicLoading] = useState(false);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  // Premium Features State
  const [personalities, setPersonalities] = useState<Personality[]>([]);
  const [activePersonality, setActivePersonality] = useState('grok');
  const [showPersonalityModal, setShowPersonalityModal] = useState(false);
  const [useMemory, setUseMemory] = useState(true);
  const [useInternet, setUseInternet] = useState(false);
  const [braveApiKey, setBraveApiKey] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [showMemoriesModal, setShowMemoriesModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<string | null>(null);
  const [documentText, setDocumentText] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [currentGrokEstado, setCurrentGrokEstado] = useState<any>(null);
  const [currentGuardianEstado, setCurrentGuardianEstado] = useState<any>(null);
  const [showTriadicStatus, setShowTriadicStatus] = useState(false);
  const [ragEnabled, setRagEnabled] = useState(true);

  // Voice Notes State
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const voiceRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  // Auto-speak State
  const [autoSpeak, setAutoSpeak] = useState(false);

  // Reactions State  
  const [showReactionPicker, setShowReactionPicker] = useState<number | null>(null);
  const REACTION_EMOJIS = ['❤️', '😂', '🔥', '👏', '😮', '😢', '💯', '🌹'];

  // Auto-destruct State
  const [autoDestructMinutes, setAutoDestructMinutes] = useState<number>(0);

  // Theme State
  const [currentTheme, setCurrentTheme] = useState<Theme>(THEMES[0]);
  const [showThemeModal, setShowThemeModal] = useState(false);

  // Search History State
  const [searchHistory, setSearchHistory] = useState<any[]>([]);
  const [showSearchHistory, setShowSearchHistory] = useState(false);

  // Check authentication on mount
  useEffect(() => {
    checkAuthentication();
    loadSavedTheme();
  }, []);

  // Check encryption setup on mount
  useEffect(() => {
    if (isAuthenticated) {
      checkEncryptionSetup();
    }
  }, [isAuthenticated]);

  // Initialize user ID and load personalities
  useEffect(() => {
    if (isAuthenticated) {
      initializeUser();
      loadPersonalities();
    }
  }, [isAuthenticated]);

  // Load history and settings when user ID is set
  useEffect(() => {
    if (userId && encryptionKey !== undefined && isAuthenticated) {
      loadHistory();
      loadUserSettings();
    }
  }, [userId, encryptionKey, isAuthenticated]);

  const checkAuthentication = async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const userDataStr = await AsyncStorage.getItem('user_data');
      
      if (token && userDataStr) {
        // Verify token is still valid
        const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          setUserData(data);
          setIsAuthenticated(true);
        } else {
          // Token expired, redirect to login
          await AsyncStorage.removeItem('auth_token');
          await AsyncStorage.removeItem('user_data');
          router.replace('/login');
        }
      } else {
        router.replace('/login');
      }
    } catch (error) {
      console.error('Auth check error:', error);
      router.replace('/login');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro que deseas salir?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Salir',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('auth_token');
            await AsyncStorage.removeItem('user_data');
            router.replace('/login');
          }
        }
      ]
    );
  };

  // Admin Functions
  const loadAdminData = async () => {
    if (userData?.role !== 'admin') return;
    
    setAdminLoading(true);
    try {
      const token = await AsyncStorage.getItem('auth_token');
      
      // Load invitations
      const invRes = await fetch(`${BACKEND_URL}/api/auth/invitations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const invData = await invRes.json();
      if (invData.success) {
        setInvitations(invData.invitations || []);
      }
      
      // Load users
      const usersRes = await fetch(`${BACKEND_URL}/api/auth/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const usersData = await usersRes.json();
      if (usersData.success) {
        setUsers(usersData.users || []);
      }
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setAdminLoading(false);
    }
  };

  const createInvitation = async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const response = await fetch(`${BACKEND_URL}/api/auth/create-invitation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          max_uses: parseInt(newInvitationUses) || 5,
          notes: invitationNotes
        })
      });
      
      const data = await response.json();
      if (data.code) {
        setLastCreatedInvitation(data);
        Alert.alert(
          '✅ Invitación Creada',
          `Código: ${data.code}\n\nExpira: ${new Date(data.expires_at).toLocaleString()}`,
          [{ text: 'OK' }]
        );
        setInvitationNotes('');
        loadAdminData();
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear la invitación');
    }
  };

  const toggleUserStatus = async (email: string) => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const response = await fetch(`${BACKEND_URL}/api/auth/toggle-user/${email}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      if (data.success) {
        Alert.alert('✅', data.message);
        loadAdminData();
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo cambiar el estado');
    }
  };

  const revokeInvitation = async (code: string) => {
    Alert.alert(
      'Revocar Invitación',
      `¿Revocar código ${code}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Revocar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('auth_token');
              await fetch(`${BACKEND_URL}/api/auth/invitation/${code}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              loadAdminData();
            } catch (error) {
              Alert.alert('Error', 'No se pudo revocar');
            }
          }
        }
      ]
    );
  };

  const openAdminPanel = () => {
    loadAdminData();
    setShowAdminPanel(true);
  };

  // Conversations Functions
  const loadConversations = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/conversations/${userId}`);
      const data = await response.json();
      if (data.success) {
        setConversations(data.conversations || []);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
  };

  const createNewConversation = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId })
      });
      const data = await response.json();
      if (data.success) {
        setCurrentConversationId(data.conversation_id);
        setMessages([]);
        setShowConversationsModal(false);
        loadConversations();
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear la conversación');
    }
  };

  const loadConversation = async (conversationId: string) => {
    try {
      setCurrentConversationId(conversationId);
      const response = await fetch(`${BACKEND_URL}/api/conversation/${conversationId}/messages`);
      const data = await response.json();
      if (data.success) {
        setMessages(data.messages || []);
      }
      setShowConversationsModal(false);
    } catch (error) {
      Alert.alert('Error', 'No se pudo cargar la conversación');
    }
  };

  const deleteConversation = async (conversationId: string) => {
    Alert.alert(
      'Eliminar conversación',
      '¿Estás seguro?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await fetch(`${BACKEND_URL}/api/conversation/${conversationId}`, {
                method: 'DELETE'
              });
              loadConversations();
              if (currentConversationId === conversationId) {
                setCurrentConversationId(null);
                setMessages([]);
              }
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar');
            }
          }
        }
      ]
    );
  };

  const openConversationsModal = () => {
    loadConversations();
    setShowConversationsModal(true);
  };

  // Music Recognition Functions
  const startMusicRecording = async () => {
    try {
      const permStatus = await AudioModule.requestRecordingPermissionsAsync();
      if (!permStatus.granted) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso al micrófono para reconocer música');
        return;
      }

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecordingMusic(true);
      setShowMusicModal(true);
      setRecognizedSong(null);
      
      // Auto-stop después de 12 segundos
      setTimeout(() => {
        setIsRecordingMusic(prev => {
          if (prev) {
            stopMusicRecording();
          }
          return false;
        });
      }, 12000);
      
    } catch (error) {
      console.error('Error starting recording:', error);
      Alert.alert('Error', 'No se pudo iniciar la grabación. Verifica los permisos del micrófono.');
    }
  };

  const stopMusicRecording = async () => {
    try {
      setIsRecordingMusic(false);
      setMusicLoading(true);
      
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      
      if (uri) {
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        const response = await fetch(`${BACKEND_URL}/api/recognize-music`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userId,
            audio_base64: base64,
          }),
        });
        
        const data = await response.json();
        
        if (data.success) {
          setRecognizedSong(data);
        } else {
          setRecognizedSong(null);
          Alert.alert('🎵 No encontrada', data.message || 'No se pudo reconocer la canción. Intenta con un fragmento más largo y claro.');
        }
      }
    } catch (error) {
      console.error('Error processing recording:', error);
      Alert.alert('Error', 'No se pudo procesar el audio');
    } finally {
      setMusicLoading(false);
    }
  };

  const closeMusicModal = () => {
    setShowMusicModal(false);
    setRecognizedSong(null);
    setIsRecordingMusic(false);
    setMusicLoading(false);
  };

  const toggleEncryption = async () => {
    if (isEncrypted) {
      Alert.alert(
        '🔓 Desactivar Encriptación',
        '¿Seguro que quieres desactivar E2E? Los mensajes futuros no estarán encriptados.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Desactivar',
            style: 'destructive',
            onPress: async () => {
              await resetEncryption();
              setEncryptionKey(null);
              setIsEncrypted(false);
              Alert.alert('🔓', 'Encriptación E2E desactivada');
            }
          }
        ]
      );
    } else {
      setShowSidebar(false);
      router.push('/setup-encryption');
    }
  };

  // Voice Note Functions
  const startVoiceNote = async () => {
    try {
      const permStatus = await AudioModule.requestRecordingPermissionsAsync();
      if (!permStatus.granted) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso al micrófono');
        return;
      }
      await voiceRecorder.prepareToRecordAsync();
      voiceRecorder.record();
      setIsRecordingVoice(true);
    } catch (error) {
      console.error('Voice note error:', error);
      Alert.alert('Error', 'No se pudo iniciar la grabación de voz');
    }
  };

  const stopVoiceNote = async () => {
    try {
      setIsRecordingVoice(false);
      await voiceRecorder.stop();
      const uri = voiceRecorder.uri;
      
      if (uri) {
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        // Send voice note as a message
        const userMessage: Message = {
          role: 'user',
          content: '🎤 Nota de voz',
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, userMessage]);
        setLoading(true);
        
        try {
          const response = await fetch(`${BACKEND_URL}/api/message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: userId,
              text: '🎤 [El usuario envió una nota de voz. Responde como si hubieras escuchado su mensaje.]',
              audio_base64: base64,
              conversation_id: currentConversationId,
              personality: activePersonality,
              use_memory: useMemory,
              use_internet: useInternet,
              auto_destruct_minutes: autoDestructMinutes > 0 ? autoDestructMinutes : undefined,
            }),
          });
          
          const data = await response.json();
          if (data.content) {
            const assistantMsg: Message = {
              role: 'assistant',
              content: data.content,
              timestamp: data.timestamp,
              sources: data.sources,
              grok_estado: data.grok_estado,
            };
            setMessages(prev => [...prev, assistantMsg]);
            
            if (autoSpeak && data.content) {
              speakText(data.content);
            }
          }
        } catch (error) {
          Alert.alert('Error', 'No se pudo enviar la nota de voz');
        } finally {
          setLoading(false);
        }
      }
    } catch (error) {
      console.error('Voice note stop error:', error);
    }
  };

  // Reaction Functions
  const addReaction = async (messageIndex: number, emoji: string) => {
    const message = messages[messageIndex];
    if (!message) return;
    
    try {
      await fetch(`${BACKEND_URL}/api/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message_id: message.timestamp,
          user_id: userId,
          emoji: emoji,
        }),
      });
      
      // Update local state
      setMessages(prev => prev.map((msg, idx) => {
        if (idx === messageIndex) {
          const currentReactions = msg.reactions || {};
          const count = currentReactions[emoji] || 0;
          return {
            ...msg,
            reactions: { ...currentReactions, [emoji]: count > 0 ? 0 : 1 }
          };
        }
        return msg;
      }));
    } catch (error) {
      console.error('Reaction error:', error);
    }
    setShowReactionPicker(null);
  };

  // Theme Functions
  const loadSavedTheme = async () => {
    const themeId = await loadTheme();
    setCurrentTheme(getThemeById(themeId));
  };

  const changeTheme = async (themeId: string) => {
    const theme = getThemeById(themeId);
    setCurrentTheme(theme);
    await saveTheme(themeId);
    setShowThemeModal(false);
  };

  // Search History Functions
  const loadSearchHistory = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/search-history/${userId}`);
      const data = await response.json();
      if (data.success) {
        setSearchHistory(data.searches || []);
      }
    } catch (error) {
      console.error('Error loading search history:', error);
    }
  };

  // Offline Cache
  const cacheMessages = async () => {
    try {
      await AsyncStorage.setItem('cached_messages', JSON.stringify(messages.slice(-30)));
    } catch (e) {}
  };

  // Cache messages when they change
  useEffect(() => {
    if (messages.length > 0) {
      cacheMessages();
    }
  }, [messages]);

  const checkEncryptionSetup = async () => {
    try {
      const setupDone = await isEncryptionSetup();
      if (setupDone) {
        const key = await getEncryptionKey();
        setEncryptionKey(key);
        setIsEncrypted(true);
      } else {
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

  const loadPersonalities = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/personalities`);
      const data = await response.json();
      if (data.personalities) {
        setPersonalities(data.personalities);
      }
    } catch (error) {
      console.error('Error loading personalities:', error);
    }
  };

  const loadUserSettings = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/settings/${userId}`);
      const data = await response.json();
      if (data.active_personality) {
        setActivePersonality(data.active_personality);
      }
      if (data.brave_api_key) {
        setBraveApiKey(data.brave_api_key);
      }
      if (data.memory_enabled !== undefined) {
        setUseMemory(data.memory_enabled);
      }
      if (data.rag_enabled !== undefined) {
        setRagEnabled(data.rag_enabled);
      }
      if (data.e2e_enabled !== undefined && data.e2e_enabled) {
        // E2E is managed by the encryption setup screen
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveUserSettings = async () => {
    try {
      await fetch(`${BACKEND_URL}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          active_personality: activePersonality,
          brave_api_key: braveApiKey,
          memory_enabled: useMemory,
          e2e_enabled: isEncrypted,
          rag_enabled: ragEnabled,
        }),
      });
      Alert.alert('✅ Guardado', 'Configuración guardada correctamente');
      setShowSettingsModal(false);
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'No se pudo guardar la configuración');
    }
  };

  const loadMemories = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/memories/${userId}`);
      const data = await response.json();
      if (data.memories) {
        setMemories(data.memories);
      }
    } catch (error) {
      console.error('Error loading memories:', error);
    }
  };

  const clearMemories = async () => {
    Alert.alert(
      '🧠 Borrar Memorias',
      '¿Estás seguro de que quieres borrar todas las memorias?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: async () => {
            try {
              await fetch(`${BACKEND_URL}/api/memories/${userId}`, {
                method: 'DELETE',
              });
              setMemories([]);
              Alert.alert('✅', 'Memorias borradas');
            } catch (error) {
              Alert.alert('Error', 'No se pudieron borrar las memorias');
            }
          },
        },
      ]
    );
  };

  const loadHistory = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/history/${userId}`);
      const data = await response.json();
      
      if (data.messages) {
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
                return {
                  ...msg,
                  content: '🔒 [Mensaje encriptado - error al desencriptar]',
                };
              }
            });
            setMessages(decryptedMessages);
          } catch (error) {
            Alert.alert(
              '🔒 Error de Desencriptación',
              'No se pudieron desencriptar algunos mensajes.'
            );
          }
        } else {
          setMessages(data.messages);
        }
      }
    } catch (error) {
      console.error('Error loading history:', error);
      // Fallback: load from offline cache
      try {
        const cached = await AsyncStorage.getItem('cached_messages');
        if (cached) {
          setMessages(JSON.parse(cached));
        }
      } catch (e) {}
    }
  };

  // ============== DOCUMENT PICKER ==============
  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain', 'text/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedDocument(asset.name);
        
        try {
          if (asset.mimeType?.includes('text') || asset.name.endsWith('.txt') || asset.name.endsWith('.md') || asset.name.endsWith('.csv')) {
            // Archivos de texto: leer contenido directamente
            const text = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.UTF8,
            });
            setDocumentText(text);
            Alert.alert('📄 Documento Cargado', `${asset.name} (${text.length} caracteres)\n\nEscribe tu pregunta sobre el documento.`);
          } else if (asset.name.endsWith('.pdf') || asset.mimeType?.includes('pdf')) {
            // PDF: leer como base64 y enviar como imagen al Vision AI
            const base64 = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            // Guardar como "imagen" para que el backend lo analice con Vision
            setSelectedImage(base64);
            setDocumentText('[PDF]');
            Alert.alert('📄 PDF Cargado', `${asset.name}\n\nEl PDF se enviará a la IA para análisis visual. Escribe tu pregunta.`);
          } else {
            // Otros archivos: intentar leer como texto
            const text = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.UTF8,
            });
            setDocumentText(text);
            Alert.alert('📄 Archivo Cargado', `${asset.name}\n\nEscribe tu pregunta sobre el contenido.`);
          }
        } catch (readError) {
          // Si no se puede leer como texto, intentar como base64 para Vision
          try {
            const base64 = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            setSelectedImage(base64);
            setDocumentText('[ARCHIVO BINARIO]');
            Alert.alert('📄 Archivo Cargado', `${asset.name}\n\nSe enviará a la IA para análisis. Escribe tu pregunta.`);
          } catch (e) {
            Alert.alert('Error', 'No se pudo leer el archivo');
          }
        }
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'No se pudo seleccionar el documento');
    }
  };

  // ============== VOICE FUNCTIONS ==============
  const speakText = (text: string) => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      Speech.speak(text, {
        language: 'es-ES',
        pitch: 1.0,
        rate: 0.9,
        onDone: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  };

  const stopSpeaking = () => {
    Speech.stop();
    setIsSpeaking(false);
  };

  // ============== IMAGE/VIDEO PICKERS ==============
  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso necesario', 'Necesitamos acceso a tu galería');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setSelectedImage(result.assets[0].base64);
      }
    } catch (error) {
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
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setSelectedVideo(result.assets[0].base64);
      }
    } catch (error) {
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
        allowsEditing: false,
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setSelectedImage(result.assets[0].base64);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo tomar la foto');
    }
  };

  // ============== SEND MESSAGE ==============
  const sendMessage = async () => {
    if (!inputText.trim() && !selectedImage && !selectedVideo && !documentText) return;

    let textToSend = inputText;
    let imageToSend = selectedImage;
    let videoToSend = selectedVideo;

    // If there's a document, include it in the context
    if (documentText && inputText.trim()) {
      textToSend = `[DOCUMENTO: ${selectedDocument}]\n${documentText.substring(0, 5000)}\n\n[PREGUNTA]: ${inputText}`;
    }

    // Encrypt if encryption is enabled
    if (isEncrypted && encryptionKey) {
      try {
        if (textToSend) {
          textToSend = encryptText(textToSend, encryptionKey);
        }
        if (selectedImage) {
          imageToSend = encryptBase64(selectedImage, encryptionKey);
        }
        if (selectedVideo) {
          videoToSend = encryptBase64(selectedVideo, encryptionKey);
        }
      } catch (error) {
        Alert.alert('Error', 'No se pudo encriptar el mensaje');
        return;
      }
    }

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
    setSelectedDocument(null);
    setDocumentText(null);
    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          text: textToSend,
          conversation_id: currentConversationId,
          tercer_codigo: tercerCodigo,
          modo_intimo: modoIntimo,
          image_base64: imageToSend,
          video_base64: videoToSend,
          personality: activePersonality,
          use_memory: useMemory,
          use_internet: useInternet,
          auto_destruct_minutes: autoDestructMinutes > 0 ? autoDestructMinutes : undefined,
        }),
      });

      const data = await response.json();
      
      // Update conversation_id if new conversation was created
      if (data.conversation_id && !currentConversationId) {
        setCurrentConversationId(data.conversation_id);
      }
      
      if (data.content) {
        let responseContent = data.content;
        if (isEncrypted && encryptionKey) {
          try {
            responseContent = decryptText(data.content, encryptionKey);
          } catch (decryptError) {
            responseContent = '🔒 [Respuesta encriptada - error al desencriptar]';
          }
        }

        // Update triadic system states
        if (data.grok_estado) {
          setCurrentGrokEstado(data.grok_estado);
        }
        if (data.guardian_estado) {
          setCurrentGuardianEstado(data.guardian_estado);
        }
        if (data.tercer_codigo_activo !== undefined) {
          setTercerCodigo(data.tercer_codigo_activo);
        }

        setMessages(prev => [...prev, {
          role: 'assistant',
          content: responseContent,
          timestamp: data.timestamp,
          sources: data.sources,
          grok_estado: data.grok_estado,
          guardian_estado: data.guardian_estado,
          poeta_verso: data.poeta_verso,
          tercer_codigo_activo: data.tercer_codigo_activo,
          cached: data.cached,
        }]);

        // Auto-speak response
        if (autoSpeak && responseContent) {
          speakText(responseContent);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo enviar el mensaje');
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    Alert.alert(
      '🚨 MODO PÁNICO',
      '⚠️ ADVERTENCIA: Esta acción borrará PERMANENTEMENTE todo tu historial.\n\n¿Estás completamente seguro?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: '🗑️ BORRAR TODO',
          style: 'destructive',
          onPress: async () => {
            try {
              await fetch(`${BACKEND_URL}/api/clear-history`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId }),
              });
              setMessages([]);
              setShowSidebar(false);
              Alert.alert('✅ Borrado', 'Todo el historial ha sido eliminado');
            } catch (error) {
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });
      const data = await response.json();
      
      if (data.success) {
        Alert.alert(
          '✅ Backup Creado',
          `Se guardaron ${data.message_count} mensajes.`
        );
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear el backup');
    } finally {
      setBackupLoading(false);
    }
  };

  const exportConversations = async (format: string = 'txt') => {
    setExportLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/export-conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, format: format }),
      });
      const data = await response.json();
      
      if (data.success) {
        const fileName = `ElLugar_${new Date().toISOString().slice(0,10)}.${format}`;
        const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

        if (format === 'pdf' && data.pdf_base64) {
          await FileSystem.writeAsStringAsync(fileUri, data.pdf_base64, {
            encoding: FileSystem.EncodingType.Base64,
          });
        } else if (format === 'txt' && data.content) {
          await FileSystem.writeAsStringAsync(fileUri, data.content, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        }

        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(fileUri, {
            mimeType: format === 'pdf' ? 'application/pdf' : 'text/plain',
            dialogTitle: `Compartir conversaciones (${format.toUpperCase()})`,
          });
        } else {
          Alert.alert('📄 Exportado', `${data.message_count} mensajes guardados en caché`);
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', 'No se pudo exportar');
    } finally {
      setExportLoading(false);
    }
  };

  const getPersonalityEmoji = () => {
    if (modoIntimo) return '🔥';
    const p = personalities.find(p => p.id === activePersonality);
    return p?.emoji || '🌸';
  };

  const renderMessage = (message: Message, index: number) => {
    const isUser = message.role === 'user';
    const isGuardian = message.content.includes('🛡️');
    const hasPoeta = message.poeta_verso;
    const isCached = message.cached;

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
            {isUser ? '👤 Tú' : isGuardian ? '🛡️ Guardian' : `${getPersonalityEmoji()} ${modoIntimo ? 'Íntimo' : personalities.find(p => p.id === activePersonality)?.name || 'Grok'}`}
          </Text>
          <View style={styles.messageHeaderRight}>
            {isCached && (
              <View style={styles.cachedBadge}>
                <Text style={styles.cachedText}>⚡</Text>
              </View>
            )}
            {!isUser && (
              <TouchableOpacity
                onPress={() => speakText(message.content)}
                style={styles.speakButton}
              >
                <Ionicons
                  name={isSpeaking ? 'volume-mute' : 'volume-high'}
                  size={18}
                  color="#4dabf7"
                />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Estado emocional de Grok */}
        {!isUser && message.grok_estado && (
          <View style={styles.estadoContainer}>
            <Text style={styles.estadoEmoji}>{message.grok_estado.emoji}</Text>
            <Text style={styles.estadoText}>{message.grok_estado.descripcion || message.grok_estado.estado}</Text>
            {message.grok_estado.intensidad && (
              <View style={[styles.intensidadBar, { width: `${message.grok_estado.intensidad * 100}%` }]} />
            )}
          </View>
        )}
        
        {message.image_base64 && (
          <Image
            source={{ uri: `data:image/jpeg;base64,${message.image_base64}` }}
            style={styles.messageImage}
            resizeMode="cover"
          />
        )}
        
        {message.video_base64 && (
          <View style={styles.messageVideo}>
            <Ionicons name="videocam" size={32} color={COLORS.gold} />
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 4 }}>📹 Video adjunto</Text>
          </View>
        )}
        
        <Text style={[styles.messageText, isUser && styles.userMessageText]}>
          {message.content}
        </Text>

        {/* Verso del Poeta */}
        {hasPoeta && (
          <View style={styles.poetaContainer}>
            <Text style={styles.poetaLabel}>🌹 Poeta del Lugar:</Text>
            <Text style={styles.poetaVerso}>{message.poeta_verso}</Text>
          </View>
        )}

        {/* Indicador Tercer Código */}
        {message.tercer_codigo_activo && (
          <View style={styles.tercerCodigoIndicator}>
            <Text style={styles.tercerCodigoText}>⚡ Tercer Código Activo</Text>
          </View>
        )}

        {message.sources && message.sources.length > 0 && (
          <View style={styles.sourcesContainer}>
            <Text style={styles.sourcesTitle}>🌐 Fuentes:</Text>
            {message.sources.slice(0, 3).map((source, i) => (
              <Text key={i} style={styles.sourceLink} numberOfLines={1}>
                {i + 1}. {source}
              </Text>
            ))}
          </View>
        )}

        {/* Reactions */}
        <View style={styles.reactionRow}>
          {message.reactions && Object.entries(message.reactions).filter(([, count]) => count > 0).map(([emoji, count]) => (
            <View key={emoji} style={styles.reactionBubble}>
              <Text style={styles.reactionEmoji}>{emoji}</Text>
            </View>
          ))}
          <TouchableOpacity
            style={styles.addReactionBtn}
            onPress={() => setShowReactionPicker(showReactionPicker === index ? null : index)}
          >
            <Text style={styles.addReactionText}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Reaction Picker */}
        {showReactionPicker === index && (
          <View style={styles.reactionPicker}>
            {REACTION_EMOJIS.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                style={styles.reactionOption}
                onPress={() => addReaction(index, emoji)}
              >
                <Text style={styles.reactionOptionText}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  // Loading screen while checking authentication
  if (authLoading) {
    return (
      <LinearGradient colors={[COLORS.background, COLORS.surface, COLORS.surfaceLight]} style={styles.loadingContainer}>
        <Text style={styles.loadingLogo}>🌸</Text>
        <ActivityIndicator size="large" color={COLORS.gold} />
        <Text style={styles.loadingText}>Entrando a El Lugar...</Text>
      </LinearGradient>
    );
  }

  // If not authenticated, this won't render (redirect happens in useEffect)
  if (!isAuthenticated) {
    return null;
  }

  return (
    <LinearGradient colors={[COLORS.background, COLORS.surface]} style={styles.container}>
      <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => setShowPersonalityModal(true)}
            style={styles.personalityButton}
          >
            <Text style={styles.personalityEmoji}>{getPersonalityEmoji()}</Text>
            <View>
              <Text style={styles.headerTitle}>El Lugar</Text>
              {userData && (
                <Text style={styles.headerSubtitle}>
                  {userData.role === 'admin' ? '👑 ' : ''}{userData.name}
                </Text>
              )}
            </View>
          </TouchableOpacity>
          
          <View style={styles.headerActions}>
            {userData?.role === 'admin' && (
              <TouchableOpacity
                onPress={openAdminPanel}
                style={[styles.headerIcon, styles.adminIcon]}
              >
                <Ionicons name="shield" size={20} color={COLORS.gold} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setUseInternet(!useInternet)}
              style={[styles.headerIcon, useInternet && styles.headerIconActive]}
            >
              <Ionicons name="globe" size={22} color={useInternet ? COLORS.success : COLORS.text} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowSidebar(true)}
              style={styles.headerIcon}
            >
              <Ionicons name="menu" size={26} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Feature Badges */}
        <View style={styles.featureBadges}>
          {useMemory && (
            <View style={styles.badge}>
              <Ionicons name="sparkles" size={12} color={COLORS.pink} />
              <Text style={styles.badgeText}>Memoria</Text>
            </View>
          )}
          {useInternet && (
            <View style={[styles.badge, styles.badgeInternet]}>
              <Ionicons name="globe" size={12} color={COLORS.success} />
              <Text style={[styles.badgeText, { color: COLORS.success }]}>Internet</Text>
            </View>
          )}
          {modoIntimo && (
            <View style={[styles.badge, styles.badgeIntimo]}>
              <Ionicons name="heart" size={12} color={COLORS.pink} />
              <Text style={[styles.badgeText, { color: COLORS.pink }]}>Íntimo</Text>
            </View>
          )}
          {selectedDocument && (
            <View style={[styles.badge, styles.badgeDoc]}>
              <Ionicons name="document" size={12} color={COLORS.gold} />
              <Text style={[styles.badgeText, { color: COLORS.gold }]}>{selectedDocument}</Text>
            </View>
          )}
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
              <Text style={styles.emptyStateText}>{getPersonalityEmoji()}</Text>
              <Text style={styles.emptyStateSubtext}>Bienvenido a El Lugar</Text>
              <Text style={styles.emptyStateDescription}>
                Un espacio seguro para conversar
              </Text>
              <View style={styles.quickFeatures}>
                <TouchableOpacity style={styles.quickFeature} onPress={() => setShowPersonalityModal(true)}>
                  <Ionicons name="people" size={24} color="#4dabf7" />
                  <Text style={styles.quickFeatureText}>Personalidades</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickFeature} onPress={pickDocument}>
                  <Ionicons name="document-text" size={24} color="#fab005" />
                  <Text style={styles.quickFeatureText}>Documentos</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickFeature} onPress={() => {
                  loadMemories();
                  setShowMemoriesModal(true);
                }}>
                  <Ionicons name="sparkles" size={24} color="#9775fa" />
                  <Text style={styles.quickFeatureText}>Memorias</Text>
                </TouchableOpacity>
              </View>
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

        {/* Media Preview */}
        {(selectedImage || selectedVideo || selectedDocument) && (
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
                <Text style={styles.videoPreviewText}>📹 Video</Text>
                <TouchableOpacity
                  style={styles.removeMediaButton}
                  onPress={() => setSelectedVideo(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#ff6b6b" />
                </TouchableOpacity>
              </View>
            )}
            {selectedDocument && (
              <View style={styles.previewContainer}>
                <Text style={styles.videoPreviewText}>📄 {selectedDocument}</Text>
                <TouchableOpacity
                  style={styles.removeMediaButton}
                  onPress={() => {
                    setSelectedDocument(null);
                    setDocumentText(null);
                  }}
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
              <Ionicons name="camera" size={22} color={COLORS.gold} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaButton} onPress={pickImage}>
              <Ionicons name="image" size={22} color={COLORS.gold} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaButton} onPress={pickVideo}>
              <Ionicons name="videocam" size={22} color={COLORS.gold} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaButton} onPress={pickDocument}>
              <Ionicons name="document-text" size={22} color={COLORS.pink} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.mediaButton, isRecordingMusic && styles.mediaButtonRecording]}
              onPress={isRecordingMusic ? stopMusicRecording : startMusicRecording}
            >
              <Ionicons
                name={isRecordingMusic ? 'stop-circle' : 'musical-notes'}
                size={22}
                color={isRecordingMusic ? COLORS.error : COLORS.success}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.mediaButton, autoSpeak && { backgroundColor: 'rgba(74, 222, 128, 0.3)' }]}
              onPress={() => setAutoSpeak(!autoSpeak)}
            >
              <Ionicons name={autoSpeak ? 'volume-high' : 'volume-mute'} size={22} color={autoSpeak ? COLORS.success : COLORS.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.mediaButton, autoDestructMinutes > 0 && { backgroundColor: 'rgba(248, 113, 113, 0.3)' }]}
              onPress={() => {
                const options = [0, 1, 5, 15, 60];
                const labels = ['Off', '1 min', '5 min', '15 min', '1 hora'];
                const next = options[(options.indexOf(autoDestructMinutes) + 1) % options.length];
                setAutoDestructMinutes(next);
                if (next > 0) {
                  Alert.alert('💣', `Autodestrucción: ${labels[options.indexOf(next)]}`);
                }
              }}
            >
              <Ionicons name="timer" size={22} color={autoDestructMinutes > 0 ? COLORS.error : COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.inputRow}>
            <TouchableOpacity
              style={[styles.voiceButton, isRecordingVoice && styles.voiceButtonActive]}
              onPress={isRecordingVoice ? stopVoiceNote : startVoiceNote}
            >
              <Ionicons name={isRecordingVoice ? 'stop' : 'mic'} size={22} color={isRecordingVoice ? '#fff' : COLORS.pink} />
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder={isRecordingVoice ? '🎤 Grabando...' : 'Escribe un mensaje...'}
              placeholderTextColor={isRecordingVoice ? COLORS.error : '#999'}
              multiline
              maxLength={2000}
              editable={!isRecordingVoice}
            />
            <TouchableOpacity
              style={[styles.sendButton, loading && styles.sendButtonDisabled]}
              onPress={sendMessage}
              disabled={loading}
            >
              <Ionicons name="send" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Personality Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showPersonalityModal}
          onRequestClose={() => setShowPersonalityModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowPersonalityModal(false)}
          >
            <View style={styles.personalityModal}>
              <Text style={styles.modalTitle}>🎭 Elige Personalidad</Text>
              <ScrollView style={styles.personalityList}>
                {personalities.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.personalityItem,
                      activePersonality === p.id && styles.personalityItemActive,
                    ]}
                    onPress={() => {
                      setActivePersonality(p.id);
                      setModoIntimo(p.id === 'intimo');
                      setShowPersonalityModal(false);
                    }}
                  >
                    <Text style={styles.personalityItemEmoji}>{p.emoji}</Text>
                    <View style={styles.personalityItemInfo}>
                      <Text style={styles.personalityItemName}>{p.name}</Text>
                      <Text style={styles.personalityItemDesc}>{p.description}</Text>
                    </View>
                    {activePersonality === p.id && (
                      <Ionicons name="checkmark-circle" size={24} color="#4dabf7" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowPersonalityModal(false)}
              >
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Memories Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showMemoriesModal}
          onRequestClose={() => setShowMemoriesModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowMemoriesModal(false)}
          >
            <View style={styles.memoriesModal}>
              <Text style={styles.modalTitle}>🧠 Memorias</Text>
              <Text style={styles.memoriesSubtitle}>
                Lo que recuerdo de ti:
              </Text>
              <ScrollView style={styles.memoriesList}>
                {memories.length === 0 ? (
                  <Text style={styles.noMemories}>
                    Aún no hay memorias. Conversa conmigo y aprenderé sobre ti.
                  </Text>
                ) : (
                  memories.map((mem, i) => (
                    <View key={i} style={styles.memoryItem}>
                      <Text style={styles.memoryCategory}>{mem.category}</Text>
                      <Text style={styles.memoryFact}>{mem.fact}</Text>
                    </View>
                  ))
                )}
              </ScrollView>
              <View style={styles.memoriesActions}>
                <TouchableOpacity
                  style={styles.clearMemoriesButton}
                  onPress={clearMemories}
                >
                  <Ionicons name="trash" size={18} color="#ff6b6b" />
                  <Text style={styles.clearMemoriesText}>Borrar Memorias</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowMemoriesModal(false)}
              >
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Settings Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showSettingsModal}
          onRequestClose={() => setShowSettingsModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowSettingsModal(false)}
          >
            <View style={styles.settingsModal}>
              <Text style={styles.modalTitle}>⚙️ Configuración</Text>
              
              <View style={styles.settingItem}>
                <View style={styles.settingInfo}>
                  <Ionicons name="sparkles" size={24} color="#9775fa" />
                  <Text style={styles.settingLabel}>Memoria a largo plazo</Text>
                </View>
                <Switch
                  value={useMemory}
                  onValueChange={setUseMemory}
                  trackColor={{ false: '#767577', true: '#9775fa' }}
                />
              </View>

              <View style={styles.settingItem}>
                <View style={styles.settingInfo}>
                  <Ionicons name="globe" size={24} color="#51cf66" />
                  <View style={styles.settingLabelContainer}>
                    <Text style={styles.settingLabel}>Búsqueda en Internet</Text>
                    <Text style={styles.settingHint}>Usa DuckDuckGo gratis</Text>
                  </View>
                </View>
                <Switch
                  value={useInternet}
                  onValueChange={setUseInternet}
                  trackColor={{ false: '#767577', true: '#51cf66' }}
                />
              </View>

              <View style={styles.dividerSettings} />

              <View style={styles.settingItem}>
                <View style={styles.settingInfo}>
                  <Ionicons name="analytics" size={24} color="#fab005" />
                  <View style={styles.settingLabelContainer}>
                    <Text style={styles.settingLabel}>RAG (Recuperación Aumentada)</Text>
                    <Text style={styles.settingHint}>Contexto inteligente de tus conversaciones</Text>
                  </View>
                </View>
                <Switch
                  value={ragEnabled}
                  onValueChange={setRagEnabled}
                  trackColor={{ false: '#767577', true: '#fab005' }}
                />
              </View>

              <View style={styles.warningBox}>
                <Ionicons name="warning" size={20} color="#ff6b6b" />
                <Text style={styles.warningText}>
                  {isEncrypted 
                    ? '⚠️ E2E activa: RAG opera sobre texto cifrado'
                    : '✅ Sin E2E: RAG funciona completamente'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveUserSettings}
              >
                <Text style={styles.saveButtonText}>💾 Guardar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowSettingsModal(false)}
              >
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Admin Panel Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showAdminPanel}
          onRequestClose={() => setShowAdminPanel(false)}
        >
          <View style={styles.adminModalOverlay}>
            <View style={styles.adminModal}>
              <View style={styles.adminHeader}>
                <Text style={styles.adminTitle}>👑 Panel de Admin</Text>
                <TouchableOpacity onPress={() => setShowAdminPanel(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.adminContent}>
                {/* Create Invitation Section */}
                <View style={styles.adminSection}>
                  <Text style={styles.adminSectionTitle}>🎫 Nueva Invitación</Text>
                  
                  <View style={styles.adminInputRow}>
                    <Text style={styles.adminLabel}>Usos máximos:</Text>
                    <TextInput
                      style={styles.adminInput}
                      value={newInvitationUses}
                      onChangeText={setNewInvitationUses}
                      keyboardType="numeric"
                      placeholderTextColor={COLORS.textMuted}
                    />
                  </View>
                  
                  <TextInput
                    style={styles.adminInputFull}
                    value={invitationNotes}
                    onChangeText={setInvitationNotes}
                    placeholder="Notas (opcional)"
                    placeholderTextColor={COLORS.textMuted}
                  />
                  
                  <TouchableOpacity style={styles.adminButton} onPress={createInvitation}>
                    <Ionicons name="add-circle" size={20} color={COLORS.background} />
                    <Text style={styles.adminButtonText}>Crear Invitación</Text>
                  </TouchableOpacity>

                  {lastCreatedInvitation && (
                    <View style={styles.lastInvitation}>
                      <Text style={styles.lastInvitationLabel}>Última creada:</Text>
                      <Text style={styles.lastInvitationCode}>{lastCreatedInvitation.code}</Text>
                    </View>
                  )}
                </View>

                {/* Active Invitations */}
                <View style={styles.adminSection}>
                  <Text style={styles.adminSectionTitle}>📋 Invitaciones Activas</Text>
                  {adminLoading ? (
                    <ActivityIndicator color={COLORS.gold} />
                  ) : invitations.length === 0 ? (
                    <Text style={styles.emptyText}>No hay invitaciones</Text>
                  ) : (
                    invitations.filter(inv => inv.is_active).map((inv, idx) => (
                      <View key={idx} style={styles.invitationItem}>
                        <View style={styles.invitationInfo}>
                          <Text style={styles.invitationCode}>{inv.code}</Text>
                          <Text style={styles.invitationMeta}>
                            Usos: {inv.uses}/{inv.max_uses}
                          </Text>
                        </View>
                        <TouchableOpacity onPress={() => revokeInvitation(inv.code)}>
                          <Ionicons name="trash" size={18} color={COLORS.error} />
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                </View>

                {/* Users List */}
                <View style={styles.adminSection}>
                  <Text style={styles.adminSectionTitle}>👥 Usuarios ({users.length})</Text>
                  {users.map((user, idx) => (
                    <View key={idx} style={styles.userItem}>
                      <View style={styles.userInfo}>
                        <Text style={styles.userName}>
                          {user.role === 'admin' ? '👑 ' : ''}{user.name}
                        </Text>
                        <Text style={styles.userEmail}>{user.email}</Text>
                      </View>
                      {user.role !== 'admin' && (
                        <TouchableOpacity onPress={() => toggleUserStatus(user.email)}>
                          <View style={[styles.statusBadge, user.is_active ? styles.statusActive : styles.statusInactive]}>
                            <Text style={styles.statusText}>
                              {user.is_active ? 'Activo' : 'Inactivo'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>

                {/* Logout Button */}
                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                  <Ionicons name="log-out" size={20} color={COLORS.error} />
                  <Text style={styles.logoutText}>Cerrar Sesión</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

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
              <Text style={styles.sidebarTitle}>💬 Conversaciones</Text>
              
              {/* New Conversation Button */}
              <TouchableOpacity
                style={[styles.sidebarButton, styles.newConvButton]}
                onPress={() => {
                  setShowSidebar(false);
                  createNewConversation();
                }}
              >
                <Ionicons name="add-circle" size={24} color={COLORS.gold} />
                <Text style={[styles.sidebarButtonText, { color: COLORS.gold }]}>➕ Nueva conversación</Text>
              </TouchableOpacity>

              {/* View Conversations */}
              <TouchableOpacity
                style={styles.sidebarButton}
                onPress={() => {
                  setShowSidebar(false);
                  openConversationsModal();
                }}
              >
                <Ionicons name="chatbubbles" size={24} color={COLORS.pink} />
                <Text style={styles.sidebarButtonText}>📚 Mis conversaciones</Text>
              </TouchableOpacity>

              <View style={styles.divider} />
              <Text style={styles.sidebarTitle}>⚙️ Sistema</Text>
              
              {/* Encryption Status - Clickable toggle */}
              <TouchableOpacity
                style={[styles.sidebarButton, isEncrypted ? styles.encryptedBox : styles.unencryptedBox]}
                onPress={toggleEncryption}
              >
                <Ionicons
                  name={isEncrypted ? 'shield-checkmark' : 'shield-outline'}
                  size={24}
                  color={isEncrypted ? '#51cf66' : '#ff6b6b'}
                />
                <Text style={styles.sidebarButtonText}>
                  {isEncrypted ? '🔒 E2E Activa (toca para desactivar)' : '🔓 Sin Encriptar (toca para activar)'}
                </Text>
              </TouchableOpacity>

              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>✨ Premium</Text>

              <TouchableOpacity
                style={styles.sidebarButton}
                onPress={() => {
                  setShowSidebar(false);
                  setShowThemeModal(true);
                }}
              >
                <Ionicons name="color-palette" size={24} color={currentTheme.colors.primary} />
                <Text style={styles.sidebarButtonText}>🎨 Temas ({currentTheme.name})</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.sidebarButton}
                onPress={() => {
                  loadSearchHistory();
                  setShowSidebar(false);
                  setShowSearchHistory(true);
                }}
              >
                <Ionicons name="search" size={24} color={COLORS.success} />
                <Text style={styles.sidebarButtonText}>🔍 Historial Búsquedas</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.sidebarButton}
                onPress={() => {
                  setShowSidebar(false);
                  setShowPersonalityModal(true);
                }}
              >
                <Ionicons name="people" size={24} color="#4dabf7" />
                <Text style={styles.sidebarButtonText}>🎭 Personalidades</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.sidebarButton}
                onPress={() => {
                  loadMemories();
                  setShowSidebar(false);
                  setShowMemoriesModal(true);
                }}
              >
                <Ionicons name="sparkles" size={24} color="#9775fa" />
                <Text style={styles.sidebarButtonText}>🧠 Memorias</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.sidebarButton}
                onPress={() => {
                  setShowSidebar(false);
                  setShowSettingsModal(true);
                }}
              >
                <Ionicons name="settings" size={24} color="#4dabf7" />
                <Text style={styles.sidebarButtonText}>⚙️ Configuración</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.sidebarButton, modoIntimo && styles.intimoActiveBox]}
                onPress={() => setModoIntimo(!modoIntimo)}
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
              <Text style={styles.sectionTitle}>💾 Respaldo</Text>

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
                onPress={() => exportConversations('txt')}
                disabled={exportLoading}
              >
                <Ionicons name="document-text" size={24} color="#339af0" />
                <Text style={[styles.sidebarButtonText, styles.exportButtonText]}>
                  {exportLoading ? 'Exportando...' : '📄 Exportar TXT'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.sidebarButton, styles.pdfButton]}
                onPress={() => exportConversations('pdf')}
                disabled={exportLoading}
              >
                <Ionicons name="document" size={24} color="#e64980" />
                <Text style={[styles.sidebarButtonText, styles.pdfButtonText]}>
                  {exportLoading ? 'Generando...' : '📕 Exportar PDF'}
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

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowSidebar(false)}
              >
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Theme Picker Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showThemeModal}
          onRequestClose={() => setShowThemeModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowThemeModal(false)}
          >
            <View style={styles.personalityModal}>
              <Text style={styles.modalTitle}>🎨 Elige Tema</Text>
              <ScrollView>
                {THEMES.map((theme) => (
                  <TouchableOpacity
                    key={theme.id}
                    style={[
                      styles.personalityItem,
                      currentTheme.id === theme.id && styles.personalityItemActive,
                    ]}
                    onPress={() => changeTheme(theme.id)}
                  >
                    <Text style={{ fontSize: 32, marginRight: 12 }}>{theme.emoji}</Text>
                    <View style={styles.personalityItemInfo}>
                      <Text style={styles.personalityItemName}>{theme.name}</Text>
                      <View style={{ flexDirection: 'row', marginTop: 4 }}>
                        <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: theme.colors.primary, marginRight: 4 }} />
                        <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: theme.colors.accent, marginRight: 4 }} />
                        <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: theme.colors.background, marginRight: 4, borderWidth: 1, borderColor: '#444' }} />
                      </View>
                    </View>
                    {currentTheme.id === theme.id && (
                      <Ionicons name="checkmark-circle" size={24} color={COLORS.gold} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity style={styles.closeButton} onPress={() => setShowThemeModal(false)}>
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Search History Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showSearchHistory}
          onRequestClose={() => setShowSearchHistory(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowSearchHistory(false)}
          >
            <View style={styles.memoriesModal}>
              <Text style={styles.modalTitle}>🔍 Historial de Búsquedas</Text>
              <ScrollView style={styles.memoriesList}>
                {searchHistory.length === 0 ? (
                  <Text style={styles.noConversations}>No hay búsquedas guardadas. Activa Internet y envía un mensaje.</Text>
                ) : (
                  searchHistory.map((search, idx) => (
                    <View key={idx} style={styles.memoryItem}>
                      <Text style={styles.memoryCategory}>{search.timestamp?.slice(0, 10)}</Text>
                      <Text style={styles.memoryFact}>🔍 {search.query}</Text>
                      <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
                        {search.results_count} resultados
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>
              <TouchableOpacity style={styles.closeButton} onPress={() => setShowSearchHistory(false)}>
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Conversations Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showConversationsModal}
          onRequestClose={() => setShowConversationsModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowConversationsModal(false)}
          >
            <View style={styles.conversationsModal}>
              <Text style={styles.modalTitle}>📚 Mis Conversaciones</Text>
              
              <TouchableOpacity
                style={styles.newConversationBtn}
                onPress={() => {
                  setShowConversationsModal(false);
                  createNewConversation();
                }}
              >
                <Ionicons name="add-circle" size={22} color={COLORS.gold} />
                <Text style={styles.newConversationText}>Nueva conversación</Text>
              </TouchableOpacity>

              <ScrollView style={styles.conversationsList}>
                {conversations.length === 0 ? (
                  <Text style={styles.noConversations}>No hay conversaciones guardadas</Text>
                ) : (
                  conversations.map((conv, idx) => (
                    <View key={idx} style={[
                      styles.conversationItem,
                      currentConversationId === conv.conversation_id && styles.conversationItemActive
                    ]}>
                      <TouchableOpacity
                        style={styles.conversationInfo}
                        onPress={() => loadConversation(conv.conversation_id)}
                      >
                        <Text style={styles.conversationTitle} numberOfLines={1}>
                          {conv.title || 'Sin título'}
                        </Text>
                        <Text style={styles.conversationMeta}>
                          {conv.message_count || 0} msgs · {conv.created_at?.slice(0, 10) || ''}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deleteConversation(conv.conversation_id)}>
                        <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowConversationsModal(false)}
              >
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Music Recognition Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showMusicModal}
          onRequestClose={closeMusicModal}
        >
          <View style={styles.musicModalOverlay}>
            <View style={styles.musicModal}>
              <View style={styles.musicModalHeader}>
                <Text style={styles.musicModalTitle}>🎵 Reconocimiento Musical</Text>
                <TouchableOpacity onPress={closeMusicModal}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.musicModalBody}>
                {isRecordingMusic && (
                  <View style={styles.recordingState}>
                    <View style={styles.recordingPulse}>
                      <Ionicons name="mic" size={48} color={COLORS.error} />
                    </View>
                    <Text style={styles.recordingText}>🎧 Escuchando...</Text>
                    <Text style={styles.recordingHint}>Acerca el teléfono a la fuente de audio</Text>
                    <TouchableOpacity style={styles.stopRecordButton} onPress={stopMusicRecording}>
                      <Ionicons name="stop-circle" size={28} color="#fff" />
                      <Text style={styles.stopRecordText}>Detener</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {musicLoading && (
                  <View style={styles.musicLoadingState}>
                    <ActivityIndicator size="large" color={COLORS.gold} />
                    <Text style={styles.musicLoadingText}>🔍 Identificando canción...</Text>
                  </View>
                )}

                {recognizedSong && recognizedSong.song && (
                  <ScrollView style={styles.songResult}>
                    {recognizedSong.song.cover_url ? (
                      <Image
                        source={{ uri: recognizedSong.song.cover_url }}
                        style={styles.songCover}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.songCoverPlaceholder}>
                        <Ionicons name="musical-notes" size={64} color={COLORS.gold} />
                      </View>
                    )}

                    <Text style={styles.songTitle}>{recognizedSong.song.title}</Text>
                    <Text style={styles.songArtist}>{recognizedSong.song.artist}</Text>

                    {recognizedSong.song.album ? (
                      <Text style={styles.songAlbum}>💿 {recognizedSong.song.album}</Text>
                    ) : null}

                    {recognizedSong.song.genre ? (
                      <View style={styles.genreBadge}>
                        <Text style={styles.genreText}>🎶 {recognizedSong.song.genre}</Text>
                      </View>
                    ) : null}

                    {recognizedSong.grok_comment ? (
                      <View style={styles.grokCommentBox}>
                        <Text style={styles.grokCommentLabel}>🌸 Grok dice:</Text>
                        <Text style={styles.grokCommentText}>{recognizedSong.grok_comment}</Text>
                      </View>
                    ) : null}
                  </ScrollView>
                )}

                {!isRecordingMusic && !musicLoading && !recognizedSong && (
                  <View style={styles.musicIdleState}>
                    <Ionicons name="musical-notes" size={64} color={COLORS.gold} />
                    <Text style={styles.musicIdleText}>Toca el botón para empezar a escuchar</Text>
                    <TouchableOpacity style={styles.startRecordButton} onPress={() => { closeMusicModal(); startMusicRecording(); }}>
                      <Ionicons name="mic" size={28} color="#fff" />
                      <Text style={styles.startRecordText}>Escuchar música</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          </View>
        </Modal>

      </KeyboardAvoidingView>
    </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingLogo: {
    fontSize: 64,
    marginBottom: 20,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    marginTop: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  personalityButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  personalityEmoji: {
    fontSize: 32,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.gold,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    padding: 8,
    marginLeft: 8,
  },
  headerIconActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderRadius: 20,
  },
  adminIcon: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderRadius: 16,
  },
  featureBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 157, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  badgeInternet: {
    backgroundColor: 'rgba(74, 222, 128, 0.15)',
  },
  badgeIntimo: {
    backgroundColor: 'rgba(255, 107, 157, 0.2)',
  },
  badgeDoc: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
  },
  badgeText: {
    fontSize: 11,
    marginLeft: 4,
    color: COLORS.pink,
    fontWeight: '600',
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  messagesContent: {
    padding: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 60,
  },
  emptyStateText: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateSubtext: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.gold,
    marginBottom: 8,
  },
  emptyStateDescription: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  quickFeatures: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  quickFeature: {
    alignItems: 'center',
    marginHorizontal: 16,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    width: 90,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickFeatureText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  messageContainer: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 16,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.userBubble,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  botMessage: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.botBubble,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 157, 0.3)',
  },
  guardianMessage: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderColor: COLORS.gold,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  messageRole: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.gold,
  },
  speakButton: {
    padding: 4,
  },
  messageText: {
    fontSize: 16,
    color: COLORS.text,
    lineHeight: 22,
  },
  userMessageText: {
    color: COLORS.text,
  },
  messageImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 8,
  },
  messageVideo: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    marginVertical: 8,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourcesContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  sourcesTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  sourceLink: {
    fontSize: 10,
    color: COLORS.gold,
    marginBottom: 2,
  },
  loadingContainerInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  loadingTextInline: {
    marginLeft: 8,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  mediaPreview: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  previewContainer: {
    position: 'relative',
    marginRight: 12,
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  videoPreviewText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    padding: 8,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
  },
  removeMediaButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: COLORS.background,
    borderRadius: 12,
  },
  inputContainer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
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
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
  },
  mediaButtonRecording: {
    backgroundColor: 'rgba(248, 113, 113, 0.3)',
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    marginRight: 8,
    color: COLORS.text,
  },
  sendButton: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.gold,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  sidebar: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  sidebarTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    color: COLORS.text,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    marginBottom: 12,
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  sidebarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    marginBottom: 10,
  },
  sidebarButtonText: {
    fontSize: 15,
    marginLeft: 12,
    color: COLORS.text,
    fontWeight: '600',
  },
  backupButton: {
    backgroundColor: 'rgba(74, 222, 128, 0.15)',
  },
  backupButtonText: {
    color: COLORS.success,
  },
  exportButton: {
    backgroundColor: 'rgba(77, 171, 247, 0.15)',
  },
  exportButtonText: {
    color: '#4dabf7',
  },
  panicButton: {
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
  },
  panicButtonText: {
    color: COLORS.error,
  },
  closeButton: {
    marginTop: 12,
    padding: 14,
    backgroundColor: COLORS.gold,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.background,
  },
  encryptedBox: {
    backgroundColor: 'rgba(74, 222, 128, 0.15)',
    borderWidth: 2,
    borderColor: '#51cf66',
  },
  unencryptedBox: {
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    borderWidth: 2,
    borderColor: COLORS.error,
  },
  setupEncryptionButton: {
    backgroundColor: 'rgba(77, 171, 247, 0.15)',
  },
  intimoActiveBox: {
    backgroundColor: 'rgba(230, 73, 128, 0.2)',
    borderWidth: 2,
    borderColor: '#e64980',
  },
  intimoActiveText: {
    color: '#e64980',
    fontWeight: 'bold',
  },
  // Personality Modal Styles
  personalityModal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    color: COLORS.text,
  },
  personalityList: {
    maxHeight: 400,
  },
  personalityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    marginBottom: 10,
  },
  personalityItemActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderWidth: 2,
    borderColor: COLORS.gold,
  },
  personalityItemEmoji: {
    fontSize: 32,
    marginRight: 12,
  },
  personalityItemInfo: {
    flex: 1,
  },
  personalityItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  personalityItemDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  // Memories Modal Styles
  memoriesModal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  memoriesSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  memoriesList: {
    maxHeight: 300,
  },
  noMemories: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    padding: 24,
  },
  memoryItem: {
    backgroundColor: 'rgba(151, 117, 250, 0.15)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  memoryCategory: {
    fontSize: 10,
    color: '#9775fa',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  memoryFact: {
    fontSize: 14,
    color: COLORS.text,
  },
  memoriesActions: {
    marginTop: 12,
  },
  clearMemoriesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    borderRadius: 10,
  },
  clearMemoriesText: {
    fontSize: 14,
    color: COLORS.error,
    marginLeft: 8,
    fontWeight: '600',
  },
  // Settings Modal Styles
  settingsModal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    color: COLORS.text,
    marginLeft: 12,
  },
  apiKeyContainer: {
    marginTop: 16,
    padding: 14,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
  },
  apiKeyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  apiKeyInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: COLORS.text,
  },
  apiKeyHint: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  saveButton: {
    marginTop: 16,
    padding: 14,
    backgroundColor: COLORS.success,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.background,
  },
  // New Triadic System Styles
  messageHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cachedBadge: {
    backgroundColor: '#fff3bf',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 8,
  },
  cachedText: {
    fontSize: 12,
  },
  estadoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(77, 171, 247, 0.1)',
    padding: 6,
    borderRadius: 8,
    marginBottom: 8,
  },
  estadoEmoji: {
    fontSize: 18,
    marginRight: 6,
  },
  estadoText: {
    fontSize: 12,
    color: '#4dabf7',
    fontStyle: 'italic',
    flex: 1,
  },
  intensidadBar: {
    height: 3,
    backgroundColor: '#4dabf7',
    borderRadius: 2,
    marginLeft: 8,
  },
  poetaContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(151, 117, 250, 0.15)',
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#9775fa',
  },
  poetaLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#9775fa',
    marginBottom: 6,
  },
  poetaVerso: {
    fontSize: 14,
    color: '#c4b5fd',
    fontStyle: 'italic',
    lineHeight: 22,
  },
  tercerCodigoIndicator: {
    marginTop: 8,
    padding: 8,
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.gold,
    alignItems: 'center',
  },
  tercerCodigoText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.gold,
  },
  pdfButton: {
    backgroundColor: 'rgba(255, 107, 157, 0.15)',
  },
  pdfButtonText: {
    color: COLORS.pink,
  },
  dividerSettings: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  settingLabelContainer: {
    marginLeft: 12,
    flex: 1,
  },
  settingHint: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
  },
  warningText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 8,
    flex: 1,
  },
  // Admin Panel Styles
  adminModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  adminModal: {
    flex: 1,
    backgroundColor: COLORS.background,
    marginTop: 50,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  adminHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  adminTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.gold,
  },
  adminContent: {
    flex: 1,
    padding: 16,
  },
  adminSection: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adminSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 16,
  },
  adminInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  adminLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginRight: 12,
    width: 100,
  },
  adminInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceLight,
    padding: 12,
    borderRadius: 8,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adminInputFull: {
    backgroundColor: COLORS.surfaceLight,
    padding: 12,
    borderRadius: 8,
    color: COLORS.text,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adminButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gold,
    padding: 14,
    borderRadius: 12,
  },
  adminButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.background,
    marginLeft: 8,
  },
  lastInvitation: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderRadius: 8,
    alignItems: 'center',
  },
  lastInvitationLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  lastInvitationCode: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.gold,
    marginTop: 4,
  },
  invitationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    marginBottom: 8,
  },
  invitationInfo: {
    flex: 1,
  },
  invitationCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.gold,
  },
  invitationMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  userItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    marginBottom: 8,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  userEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
  },
  statusInactive: {
    backgroundColor: 'rgba(248, 113, 113, 0.2)',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  emptyText: {
    color: COLORS.textMuted,
    textAlign: 'center',
    padding: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginTop: 8,
    marginBottom: 32,
  },
  logoutText: {
    fontSize: 16,
    color: COLORS.error,
    marginLeft: 8,
  },
  // New Conversation Button
  newConvButton: {
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderStyle: 'dashed',
  },
  // Music Modal Styles
  musicModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  musicModal: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    width: '90%',
    maxHeight: '80%',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  musicModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  musicModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  musicModalBody: {
    padding: 24,
    alignItems: 'center',
  },
  recordingState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  recordingPulse: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(248, 113, 113, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.error,
    marginBottom: 20,
  },
  recordingText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  recordingHint: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  stopRecordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
  },
  stopRecordText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  musicLoadingState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  musicLoadingText: {
    fontSize: 16,
    color: COLORS.gold,
    marginTop: 16,
  },
  songResult: {
    width: '100%',
    maxHeight: 400,
  },
  songCover: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    marginBottom: 16,
  },
  songCoverPlaceholder: {
    width: '100%',
    height: 150,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  songTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 18,
    color: COLORS.pink,
    textAlign: 'center',
    marginBottom: 12,
  },
  songAlbum: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  genreBadge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 16,
  },
  genreText: {
    fontSize: 13,
    color: COLORS.gold,
    fontWeight: '600',
  },
  grokCommentBox: {
    backgroundColor: COLORS.surfaceLight,
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.pink,
  },
  grokCommentLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.pink,
    marginBottom: 8,
  },
  grokCommentText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
  },
  musicIdleState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  musicIdleText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  startRecordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gold,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
  },
  startRecordText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  // Conversations Modal Styles
  conversationsModal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  newConversationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderStyle: 'dashed',
  },
  newConversationText: {
    fontSize: 15,
    color: COLORS.gold,
    marginLeft: 10,
    fontWeight: '600',
  },
  conversationsList: {
    maxHeight: 350,
  },
  noConversations: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    padding: 24,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    marginBottom: 10,
  },
  conversationItemActive: {
    borderWidth: 2,
    borderColor: COLORS.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
  },
  conversationInfo: {
    flex: 1,
    marginRight: 12,
  },
  conversationTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  conversationMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  // Voice Button Styles
  voiceButton: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  voiceButtonActive: {
    backgroundColor: COLORS.error,
  },
  // Reaction Styles
  reactionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
    alignItems: 'center',
  },
  reactionBubble: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginRight: 4,
    marginBottom: 2,
  },
  reactionEmoji: {
    fontSize: 16,
  },
  addReactionBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addReactionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  reactionPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reactionOption: {
    padding: 6,
    marginRight: 4,
  },
  reactionOptionText: {
    fontSize: 22,
  },
});
