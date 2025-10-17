from locust import HttpUser, task, between
import json
import random

class GenCoderUser(HttpUser):
    wait_time = between(1, 3)  # Wait 1-3 seconds between requests
    
    def on_start(self):
        """Called when a user starts. Used for login and setup."""
        self.login()
    
    def login(self):
        """Login or create a test user session."""
        login_data = {
            "email": "admin@email.com",
            "password": "test-admin"
        }
        
        # Try to login first, if fails, create user
        response = self.client.post("/api/users/login/", json=login_data)
        
        if response.status_code == 200:
            # Store auth token if your API uses tokens
            auth_data = response.json()
            if 'token' in auth_data:
                self.token = auth_data['token']
            print(f"Login successful for user")
        else:
            print(f"Login failed: {response.status_code}")
    
    @task(5)
    def get_questions_list(self):
        """Test fetching the paginated questions list."""
        # Test basic list endpoint
        response = self.client.get("/api/questions/")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Questions list fetched: {data.get('count', 0)} total questions")
            
            # Store question IDs for other tests
            if 'results' in data and data['results']:
                self.question_ids = [q['id'] for q in data['results']]
                print(f"✓ Found question IDs: {self.question_ids}")
        else:
            print(f"✗ Failed to fetch questions list: {response.status_code}")
    
    @task(3)
    def get_specific_question(self):
        """Test fetching the specific question with ID 17."""
        response = self.client.get("/api/questions/17/")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Question 17 fetched: '{data.get('title', 'No title')}'")
        else:
            print(f"✗ Failed to fetch question 17: {response.status_code}")
    
    

    
    

