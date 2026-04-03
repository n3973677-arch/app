#!/usr/bin/env python3
"""
El Lugar Backend API Testing Suite
Tests all backend endpoints for the El Lugar chatbot application
"""

import requests
import json
import base64
import time
from datetime import datetime
from typing import Dict, List, Any, Optional

# Configuration
BACKEND_URL = "https://triadic-chat.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

# Test credentials
ADMIN_EMAIL = "makelnay@ellugar.io"
ADMIN_PASSWORD = "lagrokdejuan"
TEST_USER_ID = "test_user_backend_2024"

class BackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.auth_token = None
        self.test_results = []
        self.conversation_id = None
        
    def log_result(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def test_health_endpoint(self):
        """Test GET /api/health"""
        try:
            response = self.session.get(f"{API_BASE}/health", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "healthy":
                    self.log_result("Health Check", True, f"Service healthy: {data.get('service', 'Unknown')}", data)
                else:
                    self.log_result("Health Check", False, f"Unexpected status: {data.get('status')}", data)
            else:
                self.log_result("Health Check", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Health Check", False, f"Exception: {str(e)}")
    
    def test_authentication(self):
        """Test POST /api/auth/login"""
        try:
            login_data = {
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            }
            
            response = self.session.post(
                f"{API_BASE}/auth/login",
                json=login_data,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and data.get("token"):
                    self.auth_token = data["token"]
                    self.session.headers.update({"Authorization": f"Bearer {self.auth_token}"})
                    user_info = data.get("user", {})
                    self.log_result("Authentication", True, 
                                  f"Login successful for {user_info.get('email')} (role: {user_info.get('role')})", 
                                  {"user": user_info})
                else:
                    self.log_result("Authentication", False, f"Login failed: {data.get('message', 'Unknown error')}", data)
            else:
                self.log_result("Authentication", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Authentication", False, f"Exception: {str(e)}")
    
    def test_internet_search(self):
        """Test POST /api/search (DuckDuckGo without API key)"""
        try:
            search_data = {
                "user_id": TEST_USER_ID,
                "query": "inteligencia artificial 2026"
            }
            
            response = self.session.post(
                f"{API_BASE}/search",
                json=search_data,
                timeout=15
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and data.get("results"):
                    results_count = len(data["results"])
                    sources_count = len(data.get("sources", []))
                    self.log_result("Internet Search (DuckDuckGo)", True, 
                                  f"Found {results_count} results with {sources_count} sources", 
                                  {"results_count": results_count, "sources_count": sources_count})
                else:
                    self.log_result("Internet Search (DuckDuckGo)", False, 
                                  f"Search failed: {data.get('error', 'No results')}", data)
            else:
                self.log_result("Internet Search (DuckDuckGo)", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Internet Search (DuckDuckGo)", False, f"Exception: {str(e)}")
    
    def test_music_recognition(self):
        """Test POST /api/recognize-music"""
        try:
            # Create a test base64 audio (invalid but formatted correctly)
            test_audio_base64 = base64.b64encode(b"test_invalid_audio_data").decode()
            
            music_data = {
                "user_id": TEST_USER_ID,
                "audio_base64": test_audio_base64
            }
            
            response = self.session.post(
                f"{API_BASE}/recognize-music",
                json=music_data,
                timeout=20
            )
            
            if response.status_code == 200:
                data = response.json()
                # For invalid audio, we expect success=False with proper error handling
                if not data.get("success") and data.get("error"):
                    self.log_result("Music Recognition", True, 
                                  f"Properly handled invalid audio: {data.get('message', 'No message')}", 
                                  {"error": data.get("error")})
                elif data.get("success") and data.get("song"):
                    # Unexpected success with invalid audio
                    self.log_result("Music Recognition", False, 
                                  "Unexpected success with invalid audio data", data)
                else:
                    self.log_result("Music Recognition", False, 
                                  f"Unexpected response format", data)
            else:
                self.log_result("Music Recognition", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Music Recognition", False, f"Exception: {str(e)}")
    
    def test_personalities_endpoint(self):
        """Test GET /api/personalities"""
        try:
            response = self.session.get(f"{API_BASE}/personalities", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("personalities"):
                    personalities_count = len(data["personalities"])
                    personality_names = [p.get("name", "Unknown") for p in data["personalities"]]
                    self.log_result("Personalities", True, 
                                  f"Found {personalities_count} personalities: {', '.join(personality_names)}", 
                                  {"count": personalities_count, "names": personality_names})
                else:
                    self.log_result("Personalities", False, "No personalities found in response", data)
            else:
                self.log_result("Personalities", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Personalities", False, f"Exception: {str(e)}")
    
    def test_conversations_crud(self):
        """Test Conversations CRUD operations"""
        # Test 1: Create conversation
        try:
            create_data = {
                "user_id": TEST_USER_ID,
                "title": "Test Conversation"
            }
            
            response = self.session.post(
                f"{API_BASE}/conversations",
                json=create_data,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and data.get("conversation_id"):
                    self.conversation_id = data["conversation_id"]
                    self.log_result("Create Conversation", True, 
                                  f"Created conversation: {self.conversation_id}", 
                                  {"conversation_id": self.conversation_id})
                else:
                    self.log_result("Create Conversation", False, f"Failed to create: {data}", data)
                    return
            else:
                self.log_result("Create Conversation", False, f"HTTP {response.status_code}: {response.text}")
                return
                
        except Exception as e:
            self.log_result("Create Conversation", False, f"Exception: {str(e)}")
            return
        
        # Test 2: List conversations
        try:
            response = self.session.get(f"{API_BASE}/conversations/{TEST_USER_ID}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and isinstance(data.get("conversations"), list):
                    conversations_count = len(data["conversations"])
                    self.log_result("List Conversations", True, 
                                  f"Found {conversations_count} conversations", 
                                  {"count": conversations_count})
                else:
                    self.log_result("List Conversations", False, f"Invalid response format", data)
            else:
                self.log_result("List Conversations", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("List Conversations", False, f"Exception: {str(e)}")
        
        # Test 3: Delete conversation (if we created one)
        if self.conversation_id:
            try:
                response = self.session.delete(f"{API_BASE}/conversation/{self.conversation_id}", timeout=10)
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success"):
                        self.log_result("Delete Conversation", True, 
                                      f"Deleted conversation: {self.conversation_id}")
                    else:
                        self.log_result("Delete Conversation", False, f"Delete failed: {data}", data)
                else:
                    self.log_result("Delete Conversation", False, f"HTTP {response.status_code}: {response.text}")
                    
            except Exception as e:
                self.log_result("Delete Conversation", False, f"Exception: {str(e)}")
    
    def test_message_with_internet(self):
        """Test POST /api/message with use_internet=true"""
        try:
            message_data = {
                "user_id": TEST_USER_ID,
                "text": "Hola, cuéntame sobre las últimas noticias de inteligencia artificial",
                "use_internet": True,
                "personality": "grok",
                "tercer_codigo": False,
                "use_memory": False
            }
            
            response = self.session.post(
                f"{API_BASE}/message",
                json=message_data,
                timeout=30  # Longer timeout for internet search
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("role") == "assistant" and data.get("content"):
                    sources = data.get("sources", [])
                    has_sources = len(sources) > 0
                    self.log_result("Message with Internet", True, 
                                  f"Response received with {len(sources)} sources. Has internet data: {has_sources}", 
                                  {"sources_count": len(sources), "has_content": bool(data.get("content"))})
                else:
                    self.log_result("Message with Internet", False, f"Invalid response format", data)
            else:
                self.log_result("Message with Internet", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("Message with Internet", False, f"Exception: {str(e)}")
    
    def test_history_endpoint(self):
        """Test GET /api/history/{user_id}"""
        try:
            response = self.session.get(f"{API_BASE}/history/{TEST_USER_ID}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "messages" in data:
                    messages_count = len(data["messages"])
                    self.log_result("History Endpoint", True, 
                                  f"Retrieved {messages_count} messages", 
                                  {"messages_count": messages_count})
                else:
                    self.log_result("History Endpoint", False, "No messages field in response", data)
            else:
                self.log_result("History Endpoint", False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("History Endpoint", False, f"Exception: {str(e)}")
    
    def run_all_tests(self):
        """Run all backend tests"""
        print(f"🚀 Starting El Lugar Backend API Tests")
        print(f"📡 Backend URL: {BACKEND_URL}")
        print(f"🕐 Test started at: {datetime.now().isoformat()}")
        print("=" * 60)
        
        # Core tests
        self.test_health_endpoint()
        self.test_authentication()
        
        # Feature tests (require authentication for some)
        self.test_internet_search()
        self.test_music_recognition()
        self.test_personalities_endpoint()
        self.test_conversations_crud()
        self.test_message_with_internet()
        self.test_history_endpoint()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for r in self.test_results if r["success"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        print(f"📈 Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        if failed_tests > 0:
            print("\n🔍 FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  ❌ {result['test']}: {result['details']}")
        
        print(f"\n🕐 Test completed at: {datetime.now().isoformat()}")
        
        return {
            "total": total_tests,
            "passed": passed_tests,
            "failed": failed_tests,
            "success_rate": (passed_tests/total_tests)*100,
            "results": self.test_results
        }

def main():
    """Main test execution"""
    tester = BackendTester()
    results = tester.run_all_tests()
    
    # Save results to file
    with open("/app/backend_test_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    print(f"\n💾 Results saved to: /app/backend_test_results.json")
    
    return results

if __name__ == "__main__":
    main()