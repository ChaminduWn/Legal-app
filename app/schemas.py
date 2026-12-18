from typing import Literal
from datetime import date

from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    query: str = Field(min_length=3, max_length=2000)
    limit: int = Field(default=6, ge=1, le=20)
    as_of: date | None = None


class LegalSource(BaseModel):
    source_id: str
    law: str
    section: str
    heading: str | None = None
    text: str
    source_file: str
    page_start: int
    page_end: int
    edition_year: int | None = None
    instrument_id: str | None = None
    valid_from: str | None = None
    valid_to: str | None = None
    publication_date: str | None = None
    effective_date: str | None = None
    document_title: str | None = None
    book_author: str | None = None
    book_publisher: str | None = None
    official_source_url: str | None = None
    document_type: str | None = None
    score: float


class SearchResponse(BaseModel):
    query: str
    sources: list[LegalSource]
    retrieval_mode: str = "keyword"


class ChatRequest(BaseModel):
    message: str = Field(min_length=3, max_length=4000)
    as_of: date | None = None
    language: Literal["en", "si"] | None = None
    use_ai: bool = False


class LegalReference(BaseModel):
    edition_year: int | None = None
    valid_from: str | None = None
    valid_to: str | None = None
    source_id: str
    law: str
    section: str
    explanation: str
    document_title: str | None = None
    book_author: str | None = None
    book_publisher: str | None = None
    publication_date: str | None = None
    official_source_url: str | None = None


class ChatResponse(BaseModel):
    summary: str
    legal_references: list[LegalReference]
    recommended_actions: list[str]
    uncertainties: list[str]
    disclaimer: str = "General legal information only, not legal advice."
    grounded: bool
    confidence_state: Literal["supported", "limited", "insufficient"] = "limited"
    confidence_reason: str = "The available sources require further review."


class PrepareRequest(BaseModel):
    message: str = Field(min_length=3, max_length=4000)
    as_of: date | None = None
    language: Literal["en", "si"] | None = None


class FollowUpQuestion(BaseModel):
    question_id: str
    question: str
    reason: str
    options: list[str]


class PrepareResponse(BaseModel):
    confidence_state: Literal["supported", "limited", "insufficient"]
    confidence_reason: str
    detected_domain: str
    detected_language: Literal["en", "si"]
    follow_up_questions: list[FollowUpQuestion]
    retrieval_mode: str


class EvaluationCaseResult(BaseModel):
    case_id: str
    question: str
    expected_sections: list[str]
    retrieved_sections: list[str]
    passed: bool
    reciprocal_rank: float


class EvaluationSummary(BaseModel):
    total: int
    passed: int
    recall_at_k: float
    mean_reciprocal_rank: float
    retrieval_mode: str
    cases: list[EvaluationCaseResult]


class DocumentVersionUpdate(BaseModel):
    instrument_id: str = Field(pattern="^[a-z0-9][a-z0-9-]{1,119}$")
    instrument_title: str = Field(min_length=3, max_length=300)
    edition_year: int = Field(ge=1500, le=9999)
    version_kind: Literal["original", "consolidated", "amendment", "reference"]
    valid_from: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    valid_to: str | None = None
    supersedes_source: str | None = None
    target_instrument_id: str | None = None
    relation_type: Literal["amends", "repeals", "references"] = "references"
    relationship_evidence: str | None = Field(default=None, max_length=4000)


class DocumentSummary(BaseModel):
    source_file: str
    law: str
    section_count: int
    verified_sections: int
    status: str
    official_source_url: str | None = None
    publication_date: str | None = None
    effective_date: str | None = None
    notes: str | None = None
    document_title: str | None = None
    book_author: str | None = None
    book_publisher: str | None = None
    document_type: str = "other"
    extraction_method: str = "text"
    extraction_confidence: float | None = None
    extraction_warnings: list[str] = Field(default_factory=list)
    relationship_count: int = 0
    instrument_id: str | None = None
    instrument_title: str | None = None
    edition_year: int | None = None
    version_kind: str | None = None
    valid_from: str | None = None
    valid_to: str | None = None
    supersedes_source: str | None = None
    target_instrument_id: str | None = None
    relation_type: str | None = None
    relationship_evidence: str | None = None
    topic_ids: list[str] = Field(default_factory=list)


class DocumentMetadataUpdate(BaseModel):
    version: DocumentVersionUpdate | None = None
    topic_ids: list[str] | None = None
    official_source_url: str | None = Field(default=None, max_length=2000)
    publication_date: str | None = Field(default=None, max_length=50)
    effective_date: str | None = Field(default=None, max_length=50)
    book_author: str | None = Field(default=None, max_length=300)
    book_publisher: str | None = Field(default=None, max_length=300)
    status: str = Field(pattern="^(unreviewed|in_review|verified|superseded)$")
    notes: str | None = Field(default=None, max_length=4000)
    document_type: str = Field(default="other", pattern="^(act|amendment|regulation|gazette|judgment|book|other)$")


class PublicationApproval(BaseModel):
    extraction_complete: bool = False
    authority_checked: bool = False


class LegalRelationship(BaseModel):
    id: int
    source_file: str
    relation_type: str
    target_law: str
    target_section: str | None = None
    evidence: str
    status: str


class AuditEvent(BaseModel):
    id: int
    action: str
    actor: str
    details: str | None
    created_at: str


class SectionReviewUpdate(BaseModel):
    heading: str | None = Field(default=None, max_length=500)
    text: str = Field(min_length=20, max_length=50000)
    status: str = Field(pattern="^(unreviewed|in_review|verified|needs_correction)$")
    notes: str | None = Field(default=None, max_length=2000)


class AdminSection(BaseModel):
    source_id: str
    section: str
    heading: str | None
    text: str
    page_start: int
    page_end: int
    status: str
    notes: str | None = None
    semantic_indexed: bool


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=200)
    confirm_password: str = Field(min_length=8, max_length=200)


class AccountRegistrationRequest(BaseModel):
    display_name: str | None = Field(default=None, max_length=100)
    username: str = Field(min_length=3, max_length=10, pattern=r"^[A-Za-z0-9_.-]+$")
    email: str = Field(min_length=3, max_length=20)
    password: str = Field(min_length=8, max_length=20)


class AccountLoginRequest(BaseModel):
    identifier: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=200)


class AccountAdminUpdate(BaseModel):
    role: str | None = Field(default=None, pattern="^(user|admin)$")
    status: str | None = Field(default=None, pattern="^(active|suspended)$")


class AiAnswerSettingUpdate(BaseModel):
    enabled: bool


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=100)
    username: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_.-]+$")
    profile_picture: str | None = Field(default=None, max_length=2000)
    birthday: date | None = None
    bio: str = Field(default="", max_length=300)
    preferred_language: Literal["en", "si", "ta"] = "en"
    district: str = Field(default="", max_length=80)
    phone: str = Field(default="", max_length=30)
    interests: str = Field(default="", max_length=500)
    linkedin_url: str | None = Field(default=None, max_length=500)
    website_url: str | None = Field(default=None, max_length=500)
    public_author: bool = False
    notification_preferences: dict[str, bool] = Field(default_factory=dict)


class ContactMessageRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=3, max_length=254)
    message: str = Field(min_length=5, max_length=5000)


class ContentPostCreate(BaseModel):
    kind: Literal["blog", "news", "advertisement"]
    category: str = Field(min_length=2, max_length=80)
    heading: str = Field(min_length=3, max_length=180)
    subheading: str | None = Field(default=None, max_length=240)
    excerpt: str = Field(default="", max_length=500)
    body: str = Field(min_length=20, max_length=50000)
    video_url: str | None = Field(default=None, max_length=2000)
    external_url: str | None = Field(default=None, max_length=2000)
    status: Literal["pending", "published", "scheduled"] | None = None
    scheduled_at: str | None = None


class ContentPostUpdate(BaseModel):
    category: str = Field(min_length=2, max_length=80)
    heading: str = Field(min_length=3, max_length=180)
    subheading: str | None = Field(default=None, max_length=240)
    excerpt: str = Field(default="", max_length=500)
    body: str = Field(min_length=20, max_length=50000)
    video_url: str | None = Field(default=None, max_length=2000)
    external_url: str | None = Field(default=None, max_length=2000)
    status: Literal["pending", "published", "rejected", "scheduled"] | None = None
    rejection_reason: str | None = Field(default=None, max_length=2000)
    scheduled_at: str | None = None


class PostCommentCreate(BaseModel):
    body: str = Field(min_length=2, max_length=2000)


class SupportPageUpdate(BaseModel):
    en: dict[str, str]
    si: dict[str, str]
