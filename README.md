# **Complete RAG with FastAPI**

This project demonstrates a **Retrieval-Augmented Generation (RAG)** pipeline for **PDF Question Answering**. It uses **LangChain**, **PyPDFLoader**, **RecursiveCharacterTextSplitter**, **HuggingFace embeddings**, and **GPT-4o-mini** as the LLM. The app integrates with **FastAPI** for seamless frontend/backend interaction, making it a modular and extendable solution for RAG applications.

---

## **Features**
- **Load PDFs** using `PyPDFLoader`
- **Preprocess & split text** with `RecursiveCharacterTextSplitter`
- **Generate embeddings** with HuggingFace (`BAAI/bge-small-en-v1.5`)
- **Store & retrieve vectors** for semantic search
- **Answer questions** with `gpt-4o-mini` LLM
- **FastAPI integration** for serving responses to frontend or APIs
- Modular design — extend to chatbots, dashboards, or production RAG systems

---

## **Project Structure**
services/
├── loader.py           # Loads PDF and extracts text
├── splitter.py         # Splits text into chunks
├── embedding.py        # Generates HuggingFace embeddings
├── vector_store.py     # Handles vector storage & retrieval
├── rag_chain.py        # Builds the RAG pipeline with LLM
main.py                 # FastAPI entrypoint
.env                    # API keys and environment variables
requirements.txt        # Dependencies

---

## **Installation**
1. **Clone the repository**
   git clone https://github.com/yourusername/complete-rag-fastapi.git  
   cd complete-rag-fastapi  

2. **Create and activate a virtual environment**
   python -m venv venv  
   source venv/bin/activate   # Linux/Mac  
   venv\Scripts\activate      # Windows  

3. **Install dependencies**
   pip install -r requirements.txt  

4. **Set up environment variables**  
   Create a `.env` file and add your API keys:  
   OPENAI_API_KEY=your_openai_key  

---

## **Usage**
1. Place your PDF file in the project directory.  
2. Update the `file_path` in `main.py` with your PDF filename.  
3. Run the FastAPI server:  
   uvicorn main:app --reload  

4. Open the interactive API docs at:  
   http://127.0.0.1:8000/docs  

---

## **Example Query**
import requests  

query = {"question": "What is AI's role in healthcare?"}  
response = requests.post("http://127.0.0.1:8000/ask", json=query)  

print(response.json())  

---

## **Future Improvements**
- Add support for **multiple PDFs**
- Integrate **Pinecone** or other vector DBs
- Enhance **frontend UI** (React/Next.js)
- Support **streaming responses** like ChatGPT
- Add **user session memory** for multi-turn conversations

---

## **License**
This project is licensed under the **MIT License**.
