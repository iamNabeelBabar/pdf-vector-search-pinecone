import os
import getpass
from dotenv import load_dotenv
from pinecone import Pinecone, ServerlessSpec
from langchain_pinecone import PineconeVectorStore as LangchainPinecone
from fastapi import HTTPException
from langchain_huggingface import HuggingFaceEmbeddings

load_dotenv()  # Load environment variables from .env


# ---------------------------
# Get Pinecone Client
# ---------------------------
def get_pinecone_client():
    """Get a Pinecone client, prompting for API key if not set."""
    try:
        api_key = os.getenv("PINECONE_API_KEY")
        if not api_key:
            api_key = getpass.getpass("Enter your Pinecone API key: ")
            os.environ["PINECONE_API_KEY"] = api_key

        if not api_key.strip():
            raise HTTPException(status_code=500, detail="Pinecone API key is missing or empty.")

        return Pinecone(api_key=api_key)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error initializing Pinecone client: {e}")


# ---------------------------
# Create Index (if not exists)
# ---------------------------
def create_index(pc: Pinecone, index_name: str = None):
    """Create Pinecone index if it doesn't exist."""
    if index_name is None:
        index_name = os.getenv("PINECONE_INDEX", "rag-ai")

    try:
        if not pc.has_index(index_name):
            pc.create_index(
                name=index_name,
                dimension=384,
                metric="cosine",
                spec=ServerlessSpec(cloud="aws", region="us-east-1"),
            )
        return pc.Index(index_name)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating Pinecone index '{index_name}': {e}")


# ---------------------------
# Create Vector Store in Namespace
# ---------------------------
def create_vector(doc_list, embed_model, index_name: str = None, namespace: str = None):
    """Convert documents into Pinecone vectors in given namespace."""
    if index_name is None:
        index_name = os.getenv("PINECONE_INDEX", "rag-ai")

    try:
        if not doc_list:
            raise HTTPException(status_code=400, detail="Document list is empty.")
        if not embed_model:
            raise HTTPException(status_code=400, detail="Embedding model is missing.")

        return LangchainPinecone.from_documents(
            doc_list,
            embed_model,
            index_name=index_name,
            namespace=namespace
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating vectors in index '{index_name}': {e}")


# ---------------------------
# Query Namespace
# ---------------------------
def query_namespace(namespace: str, query: str, k: int = 6, index_name: str = None):
    """Query vectors from a given namespace."""
    if index_name is None:
        index_name = os.getenv("PINECONE_INDEX", "rag-ai")

    try:
        embed_model = HuggingFaceEmbeddings(model_name='BAAI/bge-small-en-v1.5')

        vector_store = LangchainPinecone.from_existing_index(
            index_name=index_name,
            embedding=embed_model,
            namespace=namespace
        )

        results = vector_store.similarity_search(query, k=k)

        # Return just the text chunks (could also return metadata)
        return [r.page_content for r in results]

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error querying namespace '{namespace}': {e}")

