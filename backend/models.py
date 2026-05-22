import os
import re
import joblib
from io import BytesIO
from typing import Any, Dict, List
import pdfplumber
import docx

class ResumeAnalyzer:
    def __init__(self):
        self.base_dir = os.path.dirname(os.path.abspath(__file__))
        self.model_path = os.path.join(self.base_dir, 'models', 'domain_classifier.pkl')
        self.vectorizer_path = os.path.join(self.base_dir, 'models', 'tfidf_vectorizer.pkl')

        try:
            self.model = joblib.load(self.model_path)
            self.vectorizer = joblib.load(self.vectorizer_path)
        except Exception as e:
            self.model = None
            self.vectorizer = None

        self.technical_clusters = {
            "Linux Administrator": ["RHCSA", "LVM", "SSH", "Firewalld", "Bash", "Shell", "Samba", "NFS", "DNF", "YUM"],
            "Data Science": ["Python", "Machine Learning", "NLP", "TF-IDF", "Vector Database", "Neural Networks", "Pandas"],
            "Frontend": ["React", "TailwindCSS", "HTML", "CSS", "JavaScript"],
            "Backend": ["FastAPI", "NodeJS", "API Security", "SQL", "Microservices"],
            "Software Engineering": ["Data Structures", "Algorithms", "Git", "DevOps"]
        }

        self.id_to_domain = {0: "Data Science", 1: "Frontend", 2: "Backend", 
                             3: "Mobile Developer", 4: "Linux Administrator", 5: "Software Engineering"}

    def is_valid_resume(self, text: str) -> bool:
        """
        Gatekeeper: Checks if the document structure resembles a resume.
        """
        # 1. Structural Markers (Must find at least 2)
        markers = ["education", "experience", "skills", "projects", "summary", "achievements", "objective"]
        found_markers = sum(1 for m in markers if m in text.lower())

        # 2. Minimum Length (Resumes are usually > 400 chars)
        is_long_enough = len(text.strip()) > 400

        # 3. Technical Density (Must find at least 2 technical keywords)
        all_keywords = [k.lower() for sublist in self.technical_clusters.values() for k in sublist]
        found_tech = sum(1 for k in all_keywords if k in text.lower())

        return (found_markers >= 2) and is_long_enough and (found_tech >= 2)

    def clean_text(self, text: str) -> str:
        text = text.lower()
        text = re.sub(r'http\S+\s*', ' ', text)
        text = re.sub(r'[^a-zA-Z0-9\s]', ' ', text)
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def extract_text_from_any(self, file_bytes: bytes, filename: str) -> str:
        ext = filename.lower().split('.')[-1]
        text = ""
        try:
            if ext == "pdf":
                with pdfplumber.open(BytesIO(file_bytes)) as pdf:
                    text = "\n".join([p.extract_text() or "" for p in pdf.pages])
            elif ext in ["docx", "doc"]:
                doc = docx.Document(BytesIO(file_bytes))
                text = "\n".join([para.text for para in doc.paragraphs])
            else:
                text = file_bytes.decode('utf-8', errors='ignore')
        except:
            return ""
        return text.strip()

    def predict_domain(self, file_content: bytes, filename: str) -> Dict[str, Any]:
        """
        Final Logic: Validate -> Clean -> Predict
        """
        raw_text = self.extract_text_from_any(file_content, filename)
        
        # --- THE STRICT GATEKEEPER ---
        if not self.is_valid_resume(raw_text):
            return {
                "domain": "Unknown", 
                "skills": [], 
                "error": "fail to analyze: Document does not appear to be a valid technical resume."
            }

        processed_text = self.clean_text(raw_text)

        # 1. Skill Density Match
        domain_scores = {}
        detected_per_domain = {}
        for domain, keywords in self.technical_clusters.items():
            found = [k for k in keywords if k.lower() in processed_text]
            domain_scores[domain] = len(found)
            detected_per_domain[domain] = found

        top_skill_domain = max(domain_scores, key=domain_scores.get)
        max_score = domain_scores[top_skill_domain]

        # 2. ML Model Prediction
        ml_domain = "Unknown"
        if self.model and self.vectorizer:
            features = self.vectorizer.transform([processed_text])
            if features.nnz > 0:
                prediction = self.model.predict(features)[0]
                ml_domain = self.id_to_domain.get(prediction, "Software Engineering")

        # 3. Hybrid Decision
        final_domain = top_skill_domain if max_score >= 3 else (ml_domain if ml_domain != "Unknown" else top_skill_domain)

        return {
            "domain": final_domain,
            "skills": detected_per_domain.get(final_domain, ["Technical Engineering"])
        }