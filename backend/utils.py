import re
import os
import mimetypes
from pathlib import Path
from typing import Dict, List, Optional, Union, Any
import numpy as np
from datetime import datetime
import json
import requests

class FileHandler:
    SUPPORTED_EXTENSIONS = {'pdf': 'application/pdf', 'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'doc': 'application/msword', 'txt': 'text/plain'}
    MAX_FILE_SIZE = 10 * 1024 * 1024
    
    @staticmethod
    def validate_file(filename: str, file_content: bytes) -> Dict[str, Any]:
        if not filename: return {"valid": False, "error": "No filename"}
        file_extension = filename.lower().split('.')[-1]
        if file_extension not in FileHandler.SUPPORTED_EXTENSIONS:
            return {"valid": False, "error": "Unsupported format"}
        return {"valid": True, "extension": file_extension}

class TextProcessor:
    @staticmethod
    def extract_contact_info(text: str) -> Dict[str, str]:
        # Clean Python logic - No JavaScript syntax allowed here!
        info = {"email": "", "phone": "", "linkedin": "", "github": ""}
        email = re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text)
        if email: info["email"] = email.group()
        
        phone = re.search(r'\b\d{10}\b', text)
        if phone: info["phone"] = phone.group()
        
        li = re.search(r'linkedin\.com/in/[\w-]+', text, re.IGNORECASE)
        if li: info["linkedin"] = "https://" + li.group()
        
        gh = re.search(r'github\.com/[\w-]+', text, re.IGNORECASE)
        if gh: info["github"] = "https://" + gh.group()
        return info

    @staticmethod
    def calculate_readability_score(text: str) -> Dict[str, Any]:
        words = text.split()
        word_count = len(words) or 1
        sentences = len(re.findall(r'[.!?]+', text)) or 1
        syllables = sum(len(re.findall(r'[aeiouy]+', w.lower())) for w in words)
        score = 206.835 - (1.015 * (word_count/sentences)) - (84.6 * (syllables/word_count))
        score = max(0, min(100, round(score)))
        return {"score": score, "level": "Good" if score > 60 else "Average"}

class CompanyMatcher:
    def __init__(self):
        self.adzuna_app_id = "7f69a53d"
        self.adzuna_app_key = "96866fd63c8fabef1e43c3abe7b38a43"
    
    def get_matching_companies(self, job_title: str, location: str = "India", limit: int = 8) -> List[Dict]:
        url = "https://api.adzuna.com/v1/api/jobs/in/search/1" 
        params = {
            "app_id": self.adzuna_app_id,
            "app_key": self.adzuna_app_key,
            "results_per_page": 50, 
            "what": job_title,
            "where": location
        }
        try:
            resp = requests.get(url, params=params, timeout=10)
            data = resp.json()
            results = []
            seen = set()
            for item in data.get('results', []):
                name = item.get('company', {}).get('display_name', 'Tech Corp')
                if name not in seen:
                    seen.add(name)
                    # Use Python's f-string for formatting, not JS backticks
                    brand = name.lower().replace(" ", "").split(',')[0] + ".com"
                    results.append({
                        "name": name,
                        "website": item.get('redirect_url', ''), 
                        "logo": f"https://img.logo.dev/{brand}?size=128&fallback=monogram",
                        "location": item.get('location', {}).get('display_name', location),
                        "description": re.sub('<[^<]+?>', '', item.get('description', ''))[:130] + "...", 
                        "openRoles": int(np.random.randint(2, 20)),
                        "remoteFriendly": "remote" in item.get('description', '').lower(),
                        "rating": float(round(np.random.uniform(3.8, 4.9), 1))
                    })
                if len(results) >= limit: break
            return results
        except Exception as e:
            print(f"Error fetching companies: {e}")
            return []

class CourseRecommender:
    def __init__(self):
        self.rapidapi_key = "d8b7a7d114msh2b77c434c4013c8p172c95jsnbfc6ebc7a07e"
        self.rapidapi_host = "udemy-paid-courses-for-free-api.p.rapidapi.com"
        
    def get_recommended_courses(self, domain: str, limit: int = 6) -> List[Dict]:
        url = f"https://{self.rapidapi_host}/rapidapi/courses/search"
        headers = {"x-rapidapi-key": self.rapidapi_key, "x-rapidapi-host": self.rapidapi_host}
        try:
            resp = requests.get(url, headers=headers, params={"query": domain, "page_size": str(limit)}, timeout=8)
            data = resp.json()
            courses = []
            source = data.get('courses', []) or data.get('results', [])
            for item in source[:limit]:
                courses.append({
                    "title": item.get('title', 'Tech Course'),
                    "platform": "Udemy",
                    "link": f"https://www.udemy.com{item.get('url')}",
                    "image": item.get('image_480x270', '')
                })
            return courses
        except: return []

class Logger:
    @staticmethod
    def log_error(msg: str, context: Dict = None):
        print(f"🚀 [ERROR] {datetime.now().isoformat()} - {msg}")

class ResponseFormatter:
    @staticmethod
    def format_error_response(msg: str, code: str):
        return {"status": "error", "message": msg, "code": code}