# 🏰 El Lugar - Aplicación Móvil de Chat con IA

Una aplicación móvil moderna de chat emocional con inteligencia artificial, memoria conversacional y soporte multimedia.

## ✨ Características

### 🤖 Chat Inteligente
- **IA Emocional**: Usa OpenAI GPT-4o-mini para respuestas empáticas y contextuales
- **Memoria Conversacional**: Recuerda conversaciones pasadas
- **Búsqueda Semántica**: FAISS para encontrar contexto relevante

### 📸 Soporte Multimedia
- **Imágenes**: Toma fotos con la cámara o selecciona de tu galería
- **Videos**: Envía videos desde tu galería
- **Análisis Visual**: La IA puede analizar imágenes que envíes

### 🛡️ Características Especiales
- **Tercer Código**: Activa el agente Guardian para protección adicional
- **Modo Pánico**: Borra todo el historial instantáneamente
- **Persistencia**: Todos los mensajes se guardan en MongoDB

## 🚀 Tecnologías

### Backend (FastAPI)
- **FastAPI**: Framework web moderno y rápido
- **MongoDB**: Base de datos para persistencia
- **FAISS**: Búsqueda vectorial para contexto semántico
- **Emergent LLM Key**: Integración con OpenAI sin costo adicional
- **emergentintegrations**: Librería para integración de IA

### Frontend (Expo/React Native)
- **Expo**: Plataforma de desarrollo móvil
- **React Native**: Framework multiplataforma
- **expo-image-picker**: Captura y selección de medios
- **expo-av**: Reproducción de video
- **AsyncStorage**: Almacenamiento local

## 📱 Uso de la Aplicación

### Chat Básico
1. Escribe un mensaje en el campo de texto
2. Presiona el botón enviar (➡️)
3. Espera la respuesta de Grok 🌸

### Enviar Imágenes
1. Toca el icono de cámara 📷 para tomar una foto
2. O toca el icono de galería 🖼️ para seleccionar una imagen
3. Escribe un mensaje (opcional)
4. Presiona enviar

### Enviar Videos
1. Toca el icono de video 🎥
2. Selecciona un video de tu galería
3. Escribe un mensaje (opcional)
4. Presiona enviar

### Menú de Sistema
1. Toca el menú hamburguesa (☰) en la esquina superior derecha
2. **Tercer Código**: Activa/desactiva protección Guardian
3. **Modo Pánico**: Borra todo el historial

## 🔑 API Endpoints

### Health Check
```bash
GET /api/health
```

### Enviar Mensaje
```bash
POST /api/message
Content-Type: application/json

{
  "user_id": "string",
  "text": "string",
  "tercer_codigo": false,
  "image_base64": "string (optional)",
  "video_base64": "string (optional)"
}
```

### Obtener Historial
```bash
GET /api/history/{user_id}?limit=50
```

### Borrar Historial
```bash
POST /api/clear-history
Content-Type: application/json

{
  "user_id": "string"
}
```

## 🔧 Configuración

### Variables de Entorno (Backend)
```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="el_lugar_db"
EMERGENT_LLM_KEY=sk-emergent-5257e5c73E229Cc9a2
```

### Variables de Entorno (Frontend)
```env
EXPO_PUBLIC_BACKEND_URL=https://encrypted-rag-app.preview.emergentagent.com
```

## 🎨 Diseño

- **Color Principal**: #4dabf7 (Azul cielo)
- **Color Secundario**: #ffe066 (Amarillo Guardian)
- **Fuente**: Sistema nativo
- **Iconos**: Ionicons de Expo

## 🔒 Permisos

### iOS
- Cámara: "Toma fotos en el chat"
- Galería: "Comparte imágenes del chat"
- Micrófono: "Graba videos con audio"

### Android
- CAMERA
- READ_MEDIA_IMAGES
- READ_MEDIA_VIDEO
- READ_EXTERNAL_STORAGE
- WRITE_EXTERNAL_STORAGE

## 📝 Notas Importantes

1. **Imágenes**: Siempre se envían en formato base64
2. **Videos**: Soportados pero pueden ser grandes (se recomienda calidad media)
3. **Tercer Código**: Agrega un mensaje de Guardian al final de cada respuesta
4. **Modo Pánico**: No tiene confirmación adicional, úsalo con cuidado
5. **User ID**: Se genera automáticamente y se guarda localmente

## 🚀 Instalación y Ejecución

### Backend
```bash
cd /app/backend
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001
```

### Frontend
```bash
cd /app/frontend
yarn install
yarn start
```

### Desarrollo
- Backend: http://localhost:8001
- Frontend: http://localhost:3000
- API Docs: http://localhost:8001/docs

## 🎯 Próximas Características

- [ ] Notificaciones push
- [ ] Temas personalizados
- [ ] Exportar conversaciones
- [ ] Compartir mensajes
- [ ] Búsqueda en historial
- [ ] Múltiples perfiles de usuario
- [ ] Encriptación end-to-end

## 🆘 Solución de Problemas

### La app no se conecta al backend
- Verifica que EXPO_PUBLIC_BACKEND_URL esté correctamente configurado
- Asegúrate de que el backend esté corriendo

### Las imágenes no se envían
- Verifica los permisos de la app
- Asegúrate de que la imagen esté en formato JPEG/PNG
- Reduce el tamaño de la imagen si es muy grande

### El historial no se carga
- Verifica la conexión a MongoDB
- Revisa los logs del backend

### La IA no responde
- Verifica que EMERGENT_LLM_KEY esté configurado
- Revisa los logs del backend para errores de OpenAI
- Asegúrate de tener créditos en tu cuenta Emergent

## 📄 Licencia

Desarrollado con ❤️ usando Emergent Agent

---

**Versión**: 1.0.0  
**Última actualización**: 2025
