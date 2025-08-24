# 📄 PDF Question Answering App (RAG-based)

A **Retrieval-Augmented Generation (RAG)** project that allows users to **upload PDFs and ask questions**, receiving accurate answers based on document context.  

This app combines the power of **LLMs (GPT-4o-mini)**, **FastAPI backend**, **HuggingFace embeddings**, and **Pinecone Vectorstore** with a simple **frontend (HTML, CSS, JS)** for interaction.  

---

## 🚀 Features

- 📂 Upload PDF files  
- 🔍 Extract, split, and embed text for efficient retrieval  
- 🤖 Query your PDFs using GPT-4o-mini with RAG workflow  
- ⚡ Built with **FastAPI** backend  
- 🌐 Simple frontend using **HTML, CSS, JS (fetch API)**  

---

## 🛠️ Workflow

1. **Upload PDF** → Processed using PyPDFLoader  
2. **Chunking** → Split into smaller text chunks with Text Splitter  
3. **Embeddings** → Generate vector embeddings using HuggingFace models  
4. **Vector Store** → Store embeddings in Pinecone  
5. **Query** → Convert question to embedding, retrieve top results  
6. **Answer** → GPT-4o-mini generates an answer using retrieved context  

---

## 📂 Project Structure

```
📦 question_answering_pdf
├── main.py              # FastAPI entry point
├── upload.py            # Upload endpoint
├── retrieve.py          # Retrieve/Q&A endpoint
├── loader.py            # PDF loading and splitting
├── schema.py            # Pydantic models
├── templates/           # HTML frontend
├── static/              # CSS, JS files
└── README.md            # Project documentation
```

---

## ⚙️ Installation

```bash
# Clone the repository
git clone https://github.com/iamNabeelBabar/question_answering_pdf.git
cd question_answering_pdf

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate   # (Linux/Mac)
venv\Scripts\activate      # (Windows)

# Install dependencies
pip install -r requirements.txt
```

---

## ▶️ Usage

1. Start the FastAPI server:
```bash
uvicorn main:app --reload
```

2. Open the frontend in your browser:
```
http://127.0.0.1:8000
```

3. Upload a PDF and ask questions interactively.  

---

## 🧰 Tech Stack

- **LLM**: GPT-4o-mini  
- **Backend**: FastAPI  
- **Document Loader**: PyPDFLoader  
- **Text Splitter**: LangChain Text Splitter  
- **Embeddings**: HuggingFace Transformers  
- **Vector Store**: Pinecone  
- **Frontend**: HTML, CSS, JavaScript (fetch API)  

---

## 🤝 Contributing

Contributions are welcome!  
- Fork the repo  
- Create a feature branch  
- Submit a pull request 🚀  

---

## 📜 License

This project is licensed under the MIT License.  

---

## 🔗 Repository

👉 [GitHub Link](https://github.com/iamNabeelBabar/question_answering_pdf.git)
