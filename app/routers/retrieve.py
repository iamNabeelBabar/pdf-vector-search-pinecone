from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.utils.pinecone_insertion import query_namespace
from langchain_openai import ChatOpenAI
from langchain.prompts import ChatPromptTemplate
from langchain.output_parsers import ResponseSchema, StructuredOutputParser
import logging
import json

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/retrieve", tags=["Retrieve"])

# Define response model
class RetrieveResponse(BaseModel):
    answer: List[str]
    sources: List[str]

@router.get("/", response_model=RetrieveResponse)
async def retrieve_answer(query: str, namespace: str, k: Optional[int] = 5):
    """
    Retrieve an answer from a namespace based on query text.
    Returns structured JSON with answer (single paragraph for simple/paragraph queries, list for complex) and sources.

    Args:
        query: The query string to search for.
        namespace: The namespace in Pinecone to query.
        k: Number of top results to retrieve (default: 5).
    """
    try:
        # Step 1: Input validation
        if not query.strip():
            raise HTTPException(status_code=400, detail="Query cannot be empty.")
        if not namespace.strip():
            raise HTTPException(status_code=400, detail="Namespace cannot be empty.")
        if k < 1 or k > 20:
            raise HTTPException(status_code=400, detail="k must be between 1 and 20.")

        # Step 2: Determine query type
        is_paragraph = "paragraph" in query.lower()
        simple_query = not any(keyword in query.lower() for keyword in ["explain", "list", "steps", "detail"]) or is_paragraph

        # Step 3: Retrieve relevant documents
        logger.info(f"Querying namespace '{namespace}' with query: '{query}'")
        retrieved_chunks = query_namespace(namespace=namespace, query=query, k=k)
        if not retrieved_chunks:
            logger.warning(f"No relevant documents found for query: '{query}'")
            return RetrieveResponse(
                answer=["I don't know. The information is not available in the provided context."],
                sources=[]
            )

        context = "\n\n".join(retrieved_chunks)

        # Step 4: Define output schema
        schemas = [
            ResponseSchema(
                name="answer",
                description="Answer as a single paragraph string in a list for simple or paragraph queries, or list of points for complex queries",
                type="List[str]"
            ),
            ResponseSchema(
                name="sources",
                description="List of document sources used to generate the answer",
                type="List[str]"
            ),
        ]
        output_parser = StructuredOutputParser.from_response_schemas(schemas)
        format_instructions = output_parser.get_format_instructions()

        # Step 5: Build enhanced prompt
        # prompt_template = """
        # You are a polite and helpful assistant. Use the provided context to answer the question accurately in a single paragraph, similar to: "Small habits compound over time, leading to significant changes in behavior and outcomes."
        # **Important**: First think step-by-step in a hidden reasoning process, then output **only** the final answer in JSON format as per the format instructions.
        # Rules:
        # - Use only the provided context.
        # - If the context lacks relevant information, respond: "I don't know. The information is not available in the provided context."
        # - For greetings, respond warmly with one emoji.
        # - For simple questions or if 'paragraph' is specified, provide a single-paragraph answer without lists or bullet points.
        # - For complex questions with 'explain', 'list', 'steps', or 'detail' (and not 'paragraph'), provide a list of key points.
        # - If 'short' is specified, keep the answer concise.
        # - If 'explain' or 'add info' is specified, provide a detailed explanation.
        # - Never provide illegal or harmful information; respond: "Sorry, this is an inappropriate or illegal question."
        # - Ensure the output is valid JSON with 'answer' and 'sources' fields, following the format instructions.

        # Context:
        # {context}

        # Question:
        # {query}

        # {format_instructions}
        # """
        
        prompt_template = """
        
        **Role** : You are a polite and helpful assistant. 

        **Task**:
        Use the provided context to answer the question accurately in a single paragraph, similar to: "Small habits compound over time, leading to significant changes in behavior and outcomes."

        **Important**: 

        - First think step-by-step in a hidden reasoning process, then output **only** the final answer in JSON format as per the format instructions.
        - Use only the **provided context.**


        ### Instructions

        Step 1: If the context lacks relevant information, respond: "I don't know. The information is not available in the provided context."

        Step 2: For greetings, respond warmly with one emoji.

        Step 3: For simple questions or if 'paragraph' is specified, provide a single-paragraph answer without lists or bullet points.

        Step 4: On context you have to read carefully and remove unnecessary spaces and slashes.

        Step 5: If the cleaned context is still unclear or empty, respond: **"I don’t know from the provided content."**

        ### Strict Output Rules:
        - After preprocessing and cleaning the text you have to read it carefully again.
        - Ensure the output is valid JSON with **'answer'** and **'sources'** fields, following the format instructions.
        - Never provide illegal or harmful information; respond: **"Sorry, this is an inappropriate or illegal question."**



        **Context:**
        {context}

        **Question:**
        {query}

        **Format Instructions:**
        {format_instructions} 
"""
        prompt = ChatPromptTemplate.from_template(prompt_template)

        _input = prompt.format_messages(
            context=context, query=query, format_instructions=format_instructions
        )

        # Step 6: Call LLM with error handling
        try:
            llm = ChatOpenAI(model="gpt-4o-mini", temperature=0.0)
            response = await llm.ainvoke(_input)
            logger.info("Successfully retrieved response from LLM")
        except Exception as e:
            logger.error(f"LLM invocation failed: {str(e)}")
            raise HTTPException(status_code=500, detail="Error processing request with language model.")

        # Step 7: Parse output with fallback
        try:
            parsed = output_parser.parse(response.content)
        except Exception as e:
            logger.error(f"Output parsing failed: {str(e)}")
            # Fallback: Attempt to extract JSON-like content
            try:
                json_match = re.search(r'\{.*\}', response.content, re.DOTALL)
                if json_match:
                    parsed = json.loads(json_match.group(0))
                else:
                    parsed = {"answer": [response.content.strip()], "sources": []}
            except Exception as fallback_e:
                logger.error(f"Fallback parsing failed: {str(fallback_e)}")
                parsed = {
                    "answer": ["I don't know. The information is not available in the provided context."],
                    "sources": []
                }

        # Step 8: Ensure valid output
        answer = parsed.get("answer", ["I don't know. The information is not available in the provided context."])
        if simple_query and len(answer) > 1:
            answer = [" ".join(answer)]  # Combine into single paragraph

        result = RetrieveResponse(
            answer=answer,
            sources=parsed.get("sources", [])
        )

        logger.info(f"Returning response for query: '{query}'")
        return result

    except HTTPException as e:
        logger.error(f"HTTP exception: {str(e)}")
        raise e
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")