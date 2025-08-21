# from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Query
# from typing import List
# import re
# import tempfile
# import os

# from utils.pinecone_insertion import (
#     get_pinecone_client,
#     create_index,
#     create_vector,
#     query_namespace,
# )
# from services.cleaned import clean_data
# from services.loader import load_file
# from services.splitter import splitted_data
# from langchain_huggingface import HuggingFaceEmbeddings

# router = APIRouter()

# # ---------------------------
# # Namespace Validation Helper
# # ---------------------------
# def validate_namespace(namespace: str):
#     """Allow only lowercase letters and numbers, no spaces or symbols."""
#     pattern = re.compile(r"^[a-z0-9]+$")
#     if not pattern.match(namespace):
#         raise HTTPException(
#             status_code=400,
#             detail="Namespace must be lowercase letters and numbers only (no spaces or symbols)."
#         )
#     return namespace


# # ---------------------------
# # POST /upload
# # ---------------------------
# @router.post("/upload")
# async def upload_pdf(
#     namespace: str = Form(..., description="Lowercase namespace for Pinecone"),
#     file: UploadFile = File(..., description="PDF file to upload")
# ):
#     # Validate namespace
#     namespace = validate_namespace(namespace)

#     # Save uploaded file to a temporary location
#     with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
#         tmp_path = tmp.name
#         content = await file.read()
#         tmp.write(content)

#     try:
#         # Load, clean, split PDF
#         pages = load_file(tmp_path)
#         cleaned = clean_data(pages)
#         chunks = splitted_data(cleaned)

#         if not chunks:
#             raise HTTPException(status_code=400, detail="No chunks found in PDF after processing.")

#         # Embedding model
#         embed_model = HuggingFaceEmbeddings(model_name='BAAI/bge-small-en-v1.5')

#         # Pinecone setup
#         pc = get_pinecone_client()
#         index = create_index(pc)  # uses your default index name

#         # Store vectors in Pinecone under given namespace
#         vector_store = create_vector(chunks, embed_model=embed_model, index_name=os.getenv("PINECONE_INDEX", "rag-ai"))
#         # LangChain Pinecone store supports namespace during insert if configured in create_vector

#         return {
#             "status": "success",
#             "namespace": namespace,
#             "chunks_inserted": len(chunks)
#         }

#     finally:
#         # Clean up temp file
#         os.remove(tmp_path)


# # ---------------------------
# # GET /query
# # ---------------------------
# @router.get("/query")
# async def query_pdf(
#     namespace: str = Query(..., description="Namespace to query from Pinecone"),
#     q: str = Query(..., description="Query text to search for")
# ):
#     namespace = validate_namespace(namespace)

#     try:
#         results = query_namespace(namespace=namespace, query=q, k=5)
#         return {
#             "status": "success",
#             "query": q,
#             "namespace": namespace,
#             "results": results
#         }
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))


