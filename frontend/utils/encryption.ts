import * as SecureStore from 'expo-secure-store';
import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY_STORAGE = 'e2e_encryption_key';
const SALT_STORAGE = 'e2e_salt';

/**
 * Generate a strong encryption key from user's password/PIN
 */
export const generateEncryptionKey = async (password: string): Promise<string> => {
  // Generate a random salt
  const salt = CryptoJS.lib.WordArray.random(128/8).toString();
  
  // Derive key using PBKDF2 (Password-Based Key Derivation Function)
  const key = CryptoJS.PBKDF2(password, salt, {
    keySize: 256/32,
    iterations: 10000
  }).toString();
  
  // Store salt securely
  await SecureStore.setItemAsync(SALT_STORAGE, salt);
  await SecureStore.setItemAsync(ENCRYPTION_KEY_STORAGE, key);
  
  return key;
};

/**
 * Verify password and retrieve encryption key
 */
export const unlockEncryption = async (password: string): Promise<string | null> => {
  try {
    const salt = await SecureStore.getItemAsync(SALT_STORAGE);
    if (!salt) return null;
    
    // Derive key from password
    const derivedKey = CryptoJS.PBKDF2(password, salt, {
      keySize: 256/32,
      iterations: 10000
    }).toString();
    
    // Verify it matches stored key
    const storedKey = await SecureStore.getItemAsync(ENCRYPTION_KEY_STORAGE);
    if (storedKey === derivedKey) {
      return derivedKey;
    }
    
    return null;
  } catch (error) {
    console.error('Error unlocking encryption:', error);
    return null;
  }
};

/**
 * Check if encryption is already set up
 */
export const isEncryptionSetup = async (): Promise<boolean> => {
  try {
    const key = await SecureStore.getItemAsync(ENCRYPTION_KEY_STORAGE);
    return key !== null;
  } catch {
    return false;
  }
};

/**
 * Get the current encryption key (must be unlocked first)
 */
export const getEncryptionKey = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(ENCRYPTION_KEY_STORAGE);
  } catch {
    return null;
  }
};

/**
 * Encrypt text data
 */
export const encryptText = (text: string, key: string): string => {
  try {
    const encrypted = CryptoJS.AES.encrypt(text, key).toString();
    return encrypted;
  } catch (error) {
    console.error('Error encrypting text:', error);
    throw error;
  }
};

/**
 * Decrypt text data
 */
export const decryptText = (encryptedText: string, key: string): string => {
  try {
    const decrypted = CryptoJS.AES.decrypt(encryptedText, key);
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Error decrypting text:', error);
    throw error;
  }
};

/**
 * Encrypt base64 data (for images/videos)
 */
export const encryptBase64 = (base64Data: string, key: string): string => {
  try {
    // For large data, we encrypt in chunks to avoid memory issues
    const chunkSize = 50000; // 50KB chunks
    if (base64Data.length <= chunkSize) {
      return CryptoJS.AES.encrypt(base64Data, key).toString();
    }
    
    // Split into chunks and encrypt each
    const chunks: string[] = [];
    for (let i = 0; i < base64Data.length; i += chunkSize) {
      const chunk = base64Data.slice(i, i + chunkSize);
      const encryptedChunk = CryptoJS.AES.encrypt(chunk, key).toString();
      chunks.push(encryptedChunk);
    }
    
    // Join with delimiter
    return chunks.join('|||CHUNK|||');
  } catch (error) {
    console.error('Error encrypting base64:', error);
    throw error;
  }
};

/**
 * Decrypt base64 data (for images/videos)
 */
export const decryptBase64 = (encryptedData: string, key: string): string => {
  try {
    // Check if it's chunked
    if (encryptedData.includes('|||CHUNK|||')) {
      const chunks = encryptedData.split('|||CHUNK|||');
      const decryptedChunks = chunks.map(chunk => {
        const decrypted = CryptoJS.AES.decrypt(chunk, key);
        return decrypted.toString(CryptoJS.enc.Utf8);
      });
      return decryptedChunks.join('');
    }
    
    // Single chunk decryption
    const decrypted = CryptoJS.AES.decrypt(encryptedData, key);
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Error decrypting base64:', error);
    throw error;
  }
};

/**
 * Reset encryption (delete all keys) - USE WITH CAUTION
 */
export const resetEncryption = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(ENCRYPTION_KEY_STORAGE);
    await SecureStore.deleteItemAsync(SALT_STORAGE);
  } catch (error) {
    console.error('Error resetting encryption:', error);
  }
};
