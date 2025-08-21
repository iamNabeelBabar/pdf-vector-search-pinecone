from fastapi import APIRouter, UploadFile, File, HTTPException
import tempfile
import os
from app.services.cleaned import clean_data
from app.services.loader import load_file
from app.services.splitter import splitted_data
from app.utils.pinecone_insertion import get_pinecone_client, create_index, create_vector
from langchain_huggingface import HuggingFaceEmbeddings

router = APIRouter(prefix="/upload", tags=["Upload"])

# Reusable embedding model
embed_model = HuggingFaceEmbeddings(model_name='BAAI/bge-small-en-v1.5')

# Support both `/upload` and `/upload/`
@router.post("")
async def upload_pdf(namespace: str, file: UploadFile = File(...)):
    """
    Upload a PDF, process it, and store vectors in the given namespace.
    """
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a PDF.")

    try:
        # Save to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp_file:
            tmp_file.write(await file.read())
            file_path = tmp_file.name

        # Process PDF
        pages = load_file(file_path)
        cleaned = clean_data(pages)
        splitted = splitted_data(cleaned)

        # Store in Pinecone
        pc = get_pinecone_client()
        create_index(pc)
        create_vector(
            doc_list=splitted,
            embed_model=embed_model,
            index_name=os.getenv("PINECONE_INDEX", "rag-ai"),
            namespace=namespace
        )

        os.unlink(file_path)  # Cleanup
        return {"message": f"PDF processed and stored in namespace '{namespace}'."}

    except Exception as e:
        if 'file_path' in locals() and os.path.exists(file_path):
            os.unlink(file_path)
        raise HTTPException(status_code=500, detail=f"Error processing PDF: {str(e)}")
