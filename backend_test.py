#!/usr/bin/env python3
"""
El Lugar Chatbot Backend API Test Suite
Tests all backend endpoints with comprehensive scenarios
"""

import requests
import json
import base64
import uuid
from datetime import datetime
import time

# Configuration
BACKEND_URL = "https://encrypted-rag-app.preview.emergentagent.com/api"
TEST_USER_ID = f"test_user_{uuid.uuid4().hex[:8]}"

def create_test_image_base64():
    """Create a simple test image in base64 format"""
    # Create a simple 10x10 red square PNG image
    import io
    from PIL import Image
    
    # Create a 10x10 red image
    img = Image.new('RGB', (10, 10), color='red')
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    img_data = buffer.getvalue()
    
    return base64.b64encode(img_data).decode('utf-8')

def test_health_endpoint():
    """Test the health check endpoint"""
    print("\n🔍 Testing Health Endpoint...")
    try:
        response = requests.get(f"{BACKEND_URL}/health", timeout=10)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if "status" in data and data["status"] == "healthy":
                print("✅ Health check passed")
                return True
            else:
                print("❌ Health check failed - invalid response format")
                return False
        else:
            print(f"❌ Health check failed - status code {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Health check failed with error: {e}")
        return False

def test_send_text_message():
    """Test sending a simple text message"""
    print("\n🔍 Testing Send Text Message...")
    try:
        payload = {
            "user_id": TEST_USER_ID,
            "text": "Hola, ¿cómo estás? Este es un mensaje de prueba.",
            "tercer_codigo": False
        }
        
        response = requests.post(
            f"{BACKEND_URL}/message",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if "role" in data and "content" in data and "timestamp" in data:
                print("✅ Text message sent successfully")
                print(f"AI Response: {data['content'][:100]}...")
                return True
            else:
                print("❌ Text message failed - invalid response format")
                return False
        else:
            print(f"❌ Text message failed - status code {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Text message failed with error: {e}")
        return False

def test_send_message_with_tercer_codigo():
    """Test sending a message with tercer_codigo enabled"""
    print("\n🔍 Testing Message with Tercer Codigo...")
    try:
        payload = {
            "user_id": TEST_USER_ID,
            "text": "Este es un mensaje con protección Guardian activada.",
            "tercer_codigo": True
        }
        
        response = requests.post(
            f"{BACKEND_URL}/message",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if "Guardian" in data.get("content", ""):
                print("✅ Tercer codigo message sent successfully with Guardian response")
                return True
            else:
                print("❌ Tercer codigo failed - Guardian message not found in response")
                return False
        else:
            print(f"❌ Tercer codigo message failed - status code {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Tercer codigo message failed with error: {e}")
        return False

def test_send_message_with_image():
    """Test sending a message with base64 image"""
    print("\n🔍 Testing Message with Image...")
    try:
        # Create test image
        test_image_b64 = create_test_image_base64()
        
        payload = {
            "user_id": TEST_USER_ID,
            "text": "¿Qué ves en esta imagen?",
            "tercer_codigo": False,
            "image_base64": test_image_b64
        }
        
        response = requests.post(
            f"{BACKEND_URL}/message",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if "role" in data and "content" in data:
                print("✅ Image message sent successfully")
                print(f"AI Response: {data['content'][:100]}...")
                return True
            else:
                print("❌ Image message failed - invalid response format")
                return False
        else:
            print(f"❌ Image message failed - status code {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Image message failed with error: {e}")
        return False

def test_get_history():
    """Test getting message history"""
    print("\n🔍 Testing Get Message History...")
    try:
        response = requests.get(
            f"{BACKEND_URL}/history/{TEST_USER_ID}",
            timeout=10
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if "messages" in data and isinstance(data["messages"], list):
                print(f"✅ History retrieved successfully - {len(data['messages'])} messages found")
                return True
            else:
                print("❌ History retrieval failed - invalid response format")
                return False
        else:
            print(f"❌ History retrieval failed - status code {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ History retrieval failed with error: {e}")
        return False

def test_clear_history():
    """Test clearing message history (Modo Pánico)"""
    print("\n🔍 Testing Clear History (Modo Pánico)...")
    try:
        payload = {
            "user_id": TEST_USER_ID
        }
        
        response = requests.post(
            f"{BACKEND_URL}/clear-history",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success") == True:
                print(f"✅ History cleared successfully - {data.get('deleted_count', 0)} messages deleted")
                return True
            else:
                print("❌ History clearing failed - success not true")
                return False
        else:
            print(f"❌ History clearing failed - status code {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ History clearing failed with error: {e}")
        return False

def test_verify_history_cleared():
    """Verify that history was actually cleared"""
    print("\n🔍 Verifying History is Cleared...")
    try:
        response = requests.get(
            f"{BACKEND_URL}/history/{TEST_USER_ID}",
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if len(data.get("messages", [])) == 0:
                print("✅ History successfully cleared - no messages found")
                return True
            else:
                print(f"❌ History not cleared - {len(data['messages'])} messages still exist")
                return False
        else:
            print(f"❌ History verification failed - status code {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ History verification failed with error: {e}")
        return False

def run_all_tests():
    """Run all backend tests"""
    print("🚀 Starting El Lugar Backend API Tests")
    print(f"Backend URL: {BACKEND_URL}")
    print(f"Test User ID: {TEST_USER_ID}")
    print("=" * 60)
    
    test_results = []
    
    # Test 1: Health Check
    test_results.append(("Health Check", test_health_endpoint()))
    
    # Test 2: Send Text Message
    test_results.append(("Send Text Message", test_send_text_message()))
    
    # Test 3: Send Message with Tercer Codigo
    test_results.append(("Message with Tercer Codigo", test_send_message_with_tercer_codigo()))
    
    # Test 4: Send Message with Image
    test_results.append(("Message with Image", test_send_message_with_image()))
    
    # Test 5: Get History
    test_results.append(("Get Message History", test_get_history()))
    
    # Test 6: Clear History
    test_results.append(("Clear History (Modo Pánico)", test_clear_history()))
    
    # Test 7: Verify History Cleared
    test_results.append(("Verify History Cleared", test_verify_history_cleared()))
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 TEST RESULTS SUMMARY")
    print("=" * 60)
    
    passed = 0
    failed = 0
    
    for test_name, result in test_results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{test_name:<30} {status}")
        if result:
            passed += 1
        else:
            failed += 1
    
    print("-" * 60)
    print(f"Total Tests: {len(test_results)}")
    print(f"Passed: {passed}")
    print(f"Failed: {failed}")
    print(f"Success Rate: {(passed/len(test_results)*100):.1f}%")
    
    if failed == 0:
        print("\n🎉 All tests passed! Backend API is working correctly.")
    else:
        print(f"\n⚠️  {failed} test(s) failed. Please check the issues above.")
    
    return failed == 0

if __name__ == "__main__":
    try:
        # Install required dependencies if not available
        try:
            from PIL import Image
        except ImportError:
            print("Installing Pillow for image testing...")
            import subprocess
            subprocess.check_call(["pip", "install", "Pillow"])
            from PIL import Image
        
        success = run_all_tests()
        exit(0 if success else 1)
        
    except KeyboardInterrupt:
        print("\n\n⚠️ Tests interrupted by user")
        exit(1)
    except Exception as e:
        print(f"\n\n❌ Test suite failed with error: {e}")
        exit(1)