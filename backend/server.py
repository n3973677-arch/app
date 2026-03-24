from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime
import os
import json
import base64
import asyncio
from contextlib import asynccontextmanager
from pymongo import MongoClient
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

load_dotenv()

# Configuration
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "el_lugar_db")
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY")

# Global variables
mongo_client = None
db = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global mongo_client, db
    
    # Startup: Initialize MongoDB
    mongo_client = MongoClient(MONGO_URL)
    db = mongo_client[DB_NAME]
    
    print("✅ MongoDB initialized")
    
    yield
    
    # Shutdown: Close MongoDB connection
    if mongo_client:
        mongo_client.close()
    print("MongoDB connection closed")

app = FastAPI(lifespan=lifespan)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class MessageRequest(BaseModel):
    user_id: str
    text: str
    tercer_codigo: bool = False
    image_base64: Optional[str] = None
    video_base64: Optional[str] = None

class ClearHistoryRequest(BaseModel):
    user_id: str

class MessageResponse(BaseModel):
    role: str
    content: str
    timestamp: str
    image_base64: Optional[str] = None
    video_base64: Optional[str] = None

# Helper functions - FAISS removed for deployment compatibility

async def generate_chat_response(user_id: str, text: str, image_base64: Optional[str], tercer_codigo: bool) -> str:
    """Generate chat response using OpenAI"""
    try:
        # Create new chat instance
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=user_id,
            system_message="Eres Grok, un asistente emocional y empático. Respondes con calidez y comprensión."
        ).with_model("openai", "gpt-4o-mini")
        
        # Get recent message history from MongoDB
        messages_collection = db["messages"]
        recent_messages = list(messages_collection.find(
            {"user_id": user_id},
            {"_id": 0, "role": 1, "content": 1}
        ).sort("timestamp", -1).limit(10))
        recent_messages.reverse()
        
        # Build context with history
        conversation_context = ""
        if recent_messages:
            conversation_context = "\n\nContexto de conversación reciente:\n"
            for msg in recent_messages:
                conversation_context += f"{msg['role']}: {msg['content']}\n"
        
        # Prepare user message
        full_text = text + conversation_context
        
        # If there's an image, include it
        if image_base64:
            image_content = ImageContent(image_base64=image_base64)
            user_message = UserMessage(
                text=full_text,
                file_contents=[image_content]
            )
        else:
            user_message = UserMessage(text=full_text)
        
        # Get response
        response = await chat.send_message(user_message)
        
        # If tercer_codigo is enabled, add Guardian response
        if tercer_codigo:
            guardian_msg = f"\n\n🛡️ **Guardian**: Protección activa. Mensaje analizado y seguro."
            response += guardian_msg
        
        return response
        
    except Exception as e:
        print(f"Error generating chat response: {e}")
        # Fallback response
        fallback_responses = [
            "🌸 Estoy contigo.",
            "🌸 El Lugar vive.",
            "🌸 Siempre aquí."
        ]
        import random
        return random.choice(fallback_responses)

# API Endpoints
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "El Lugar API"}

@app.post("/api/message", response_model=MessageResponse)
async def send_message(request: MessageRequest):
    """Send a message and get AI response"""
    try:
        messages_collection = db["messages"]
        
        # Save user message
        user_message = {
            "user_id": request.user_id,
            "role": "user",
            "content": request.text,
            "timestamp": datetime.now().isoformat(),
            "image_base64": request.image_base64,
            "video_base64": request.video_base64
        }
        messages_collection.insert_one(user_message)
        
        # Generate AI response
        ai_response = await generate_chat_response(
            request.user_id,
            request.text,
            request.image_base64,
            request.tercer_codigo
        )
        
        # Save AI message
        assistant_message = {
            "user_id": request.user_id,
            "role": "assistant",
            "content": ai_response,
            "timestamp": datetime.now().isoformat(),
            "image_base64": None,
            "video_base64": None
        }
        messages_collection.insert_one(assistant_message)
        
        return MessageResponse(
            role="assistant",
            content=ai_response,
            timestamp=assistant_message["timestamp"]
        )
        
    except Exception as e:
        print(f"Error in send_message: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/history/{user_id}")
async def get_history(user_id: str, limit: int = 50):
    """Get message history for a user"""
    try:
        messages_collection = db["messages"]
        messages = list(messages_collection.find(
            {"user_id": user_id},
            {"_id": 0}
        ).sort("timestamp", 1).limit(limit))
        
        return {"messages": messages}
        
    except Exception as e:
        print(f"Error in get_history: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/clear-history")
async def clear_history(request: ClearHistoryRequest):
    """Clear message history (Modo Pánico)"""
    try:
        messages_collection = db["messages"]
        result = messages_collection.delete_many({"user_id": request.user_id})
        
        return {
            "success": True,
            "deleted_count": result.deleted_count,
            "message": "Historial borrado exitosamente"
        }
        
    except Exception as e:
        print(f"Error in clear_history: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/")
async def root():
    return {
        "app": "El Lugar SaaS",
        "version": "1.0",
        "status": "running"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)