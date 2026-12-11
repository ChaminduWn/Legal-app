from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from app.config import get_settings
from app.services.evaluation import load_cases, run_evaluation
from app.schemas import (
    AdminSection,
    PublicationApproval,
    ChatRequest,
    ChatResponse,
    DocumentMetadataUpdate,
    DocumentSummary,
    EvaluationSummary,
    PrepareRequest,
    PrepareResponse,
    SearchRequest,
    SearchResponse,
    SectionReviewUpdate,
    LegalRelationship,
    AuditEvent,
    ChangePasswordRequest,
    AccountRegistrationRequest,
    AccountLoginRequest,
    AccountAdminUpdate,
)
from app.rag.store import (
    initialize,
    connect,
    replace_document_chunks,
    retrieval_mode,
    search,
)
from app.services.legal_answer import answer_question
from app.services.language import detect_language
from app.services.query_analysis import assess_query
from app.services.admin_dashboard import get_ai_answers_enabled

router = APIRouter()


@router.post("/api/search", response_model=SearchResponse)
def legal_search(request: SearchRequest) -> SearchResponse:
    settings = get_settings()
    sources = search(settings.legal_ai_database, request.query, request.limit, request.as_of.isoformat() if request.as_of else None)
    return SearchResponse(
        query=request.query,
        sources=sources,
        retrieval_mode=retrieval_mode(settings.legal_ai_database),
    )

@router.get("/api/evaluations/cases")
def evaluation_cases() -> list[dict]:
    return load_cases()

@router.post("/api/evaluations/run", response_model=EvaluationSummary)
def evaluate_retrieval() -> EvaluationSummary:
    return run_evaluation(get_settings().legal_ai_database)

@router.post("/api/chat", response_model=ChatResponse)
def legal_chat(request: ChatRequest) -> ChatResponse:
    settings = get_settings()
    sources = search(settings.legal_ai_database, request.message, settings.legal_ai_top_k, request.as_of.isoformat() if request.as_of else None)
    try:
        return answer_question(request.message, sources, settings, request.as_of.isoformat() if request.as_of else None, request.language, ai_enabled=request.use_ai and get_ai_answers_enabled(settings.legal_ai_database))
    except Exception as exc:
        raise HTTPException(
            status_code=502, detail="The grounded answer service is temporarily unavailable."
        ) from exc

@router.post("/api/prepare", response_model=PrepareResponse)
def prepare_legal_question(request: PrepareRequest) -> PrepareResponse:
    settings = get_settings()
    sources = search(
        settings.legal_ai_database,
        request.message,
        settings.legal_ai_top_k,
        request.as_of.isoformat() if request.as_of else None,
    )
    assessment = assess_query(request.message, sources, request.language)
    return PrepareResponse(
        confidence_state=assessment.confidence_state,
        confidence_reason=assessment.confidence_reason,
        detected_domain=assessment.detected_domain,
        detected_language=request.language or detect_language(request.message),
        follow_up_questions=assessment.follow_up_questions,
        retrieval_mode=retrieval_mode(settings.legal_ai_database),
    )
