"""MongoDB access for the AI engine (read-only).
Uses MONGO_URI from environment. Special characters in passwords
are URL-encoded automatically if MONGO_USER and MONGO_PASS are set separately.
"""
import os
from urllib.parse import quote_plus
from pymongo import MongoClient

_client = None


def get_db():
    global _client
    if _client is None:
        uri = os.environ.get("MONGO_URI", "")

        # If separate credentials are provided, build a safe URI
        user = os.environ.get("MONGO_USER", "")
        password = os.environ.get("MONGO_PASS", "")
        host = os.environ.get("MONGO_HOST", "")

        if user and password and host:
            safe_uri = f"mongodb+srv://{quote_plus(user)}:{quote_plus(password)}@{host}/gramvikas_ai"
            _client = MongoClient(safe_uri, serverSelectionTimeoutMS=8000)
        elif uri:
            _client = MongoClient(uri, serverSelectionTimeoutMS=8000)
        else:
            _client = MongoClient("mongodb://localhost:27017", serverSelectionTimeoutMS=8000)

    return _client["gramvikas_ai"]
