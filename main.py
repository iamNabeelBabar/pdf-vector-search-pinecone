from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import upload, retrieve
import uvicorn
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = FastAPI()

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Or specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(upload.router)
app.include_router(retrieve.router)

# Example: access API key anywhere
openai_api_key = os.getenv("OPENAI_API_KEY")
print("Loaded OpenAI Key:", "Found ✅" if openai_api_key else "Missing ❌")

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=4545, reload=True)