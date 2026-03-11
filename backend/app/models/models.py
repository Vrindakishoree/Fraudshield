from __future__ import annotations

import uuid
from datetime import datetime
from enum import Enum as PyEnum

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


# ---------------------------------------------------------------------------
# Enumerations
# ---------------------------------------------------------------------------

class UserRole(str, PyEnum):
    SUBMITTER = "submitter"
    REVIEWER  = "reviewer"
    ADMIN     = "admin"


class InvoiceStatus(str, PyEnum):
    PENDING   = "pending"
    FLAGGED   = "flagged"
    APPROVED  = "approved"
    REJECTED  = "rejected"
    ESCALATED = "escalated"


class RiskLevel(str, PyEnum):
    LOW      = "low"
    MEDIUM   = "medium"
    HIGH     = "high"
    CRITICAL = "critical"


class ReviewerDecision(str, PyEnum):
    APPROVED         = "approved"
    REJECTED         = "rejected"
    ESCALATED        = "escalated"
    REQUESTED_INFO   = "requested_info"


class FeedbackOutcome(str, PyEnum):
    TRUE_POSITIVE  = "true_positive"
    FALSE_POSITIVE = "false_positive"
    TRUE_NEGATIVE  = "true_negative"
    FALSE_NEGATIVE = "false_negative"


# ---------------------------------------------------------------------------
# Mixins
# ---------------------------------------------------------------------------

class TimestampMixin:
    """Adds created_at / updated_at to any model."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class User(TimestampMixin, Base):
    """System users: submitters, reviewers, and admins."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str]    = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role"), nullable=False, default=UserRole.SUBMITTER
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # relationships
    submitted_invoices: Mapped[list["Invoice"]]    = relationship("Invoice", back_populates="submitter", foreign_keys="Invoice.submitter_id")
    reviewer_actions:   Mapped[list["ReviewerAction"]] = relationship("ReviewerAction", back_populates="reviewer")
    audit_logs:         Mapped[list["AuditLog"]]   = relationship("AuditLog", back_populates="actor")

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email} role={self.role}>"


class Company(TimestampMixin, Base):
    """Internal company / business unit that raises purchase orders."""

    __tablename__ = "companies"

    id: Mapped[uuid.UUID]   = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str]        = mapped_column(String(255), nullable=False, unique=True)
    tax_id: Mapped[str | None] = mapped_column(String(50), unique=True)
    country: Mapped[str | None] = mapped_column(String(100))
    is_active: Mapped[bool]  = mapped_column(Boolean, default=True, nullable=False)

    # relationships
    vendors:  Mapped[list["Vendor"]]  = relationship("Vendor",  back_populates="company")
    invoices: Mapped[list["Invoice"]] = relationship("Invoice", back_populates="company")

    def __repr__(self) -> str:
        return f"<Company id={self.id} name={self.name}>"


class Vendor(TimestampMixin, Base):
    """External vendors / suppliers submitting invoices."""

    __tablename__ = "vendors"

    id: Mapped[uuid.UUID]       = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    company_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("companies.id"), nullable=False, index=True)
    name: Mapped[str]            = mapped_column(String(255), nullable=False)
    tax_id: Mapped[str | None]   = mapped_column(String(50))
    email: Mapped[str | None]    = mapped_column(String(255))
    bank_account: Mapped[str | None] = mapped_column(String(100))   # masked / encrypted in practice
    bank_routing: Mapped[str | None] = mapped_column(String(50))
    country: Mapped[str | None]  = mapped_column(String(100))
    is_active: Mapped[bool]      = mapped_column(Boolean, default=True, nullable=False)
    risk_flag: Mapped[bool]      = mapped_column(Boolean, default=False, nullable=False)

    __table_args__ = (UniqueConstraint("company_id", "tax_id", name="uq_vendor_company_tax"),)

    # relationships
    company:  Mapped["Company"]       = relationship("Company",  back_populates="vendors")
    invoices: Mapped[list["Invoice"]] = relationship("Invoice",  back_populates="vendor")

    def __repr__(self) -> str:
        return f"<Vendor id={self.id} name={self.name}>"


class Invoice(TimestampMixin, Base):
    """Core invoice submitted for payment."""

    __tablename__ = "invoices"

    id: Mapped[uuid.UUID]         = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_number: Mapped[str]   = mapped_column(String(100), nullable=False, index=True)
    company_id: Mapped[uuid.UUID]  = mapped_column(ForeignKey("companies.id"), nullable=False, index=True)
    vendor_id: Mapped[uuid.UUID]   = mapped_column(ForeignKey("vendors.id"),  nullable=False, index=True)
    submitter_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"),   nullable=False)

    amount: Mapped[float]         = mapped_column(Numeric(18, 2), nullable=False)
    currency: Mapped[str]         = mapped_column(String(3), default="USD", nullable=False)
    invoice_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    due_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    description: Mapped[str | None]   = mapped_column(Text)
    po_number: Mapped[str | None]     = mapped_column(String(100))         # purchase order reference
    document_url: Mapped[str | None]  = mapped_column(String(500))        # S3 / blob storage path

    status: Mapped[InvoiceStatus] = mapped_column(
        Enum(InvoiceStatus, name="invoice_status"),
        default=InvoiceStatus.PENDING,
        nullable=False,
        index=True,
    )

    is_duplicate: Mapped[bool]    = mapped_column(Boolean, default=False, nullable=False)
    duplicate_of: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("invoices.id"))

    __table_args__ = (UniqueConstraint("company_id", "invoice_number", name="uq_invoice_company_number"),)

    # relationships
    company:   Mapped["Company"]              = relationship("Company",  back_populates="invoices")
    vendor:    Mapped["Vendor"]               = relationship("Vendor",   back_populates="invoices")
    submitter: Mapped["User"]                 = relationship("User",     back_populates="submitted_invoices", foreign_keys=[submitter_id])
    fraud_scores:     Mapped[list["FraudScore"]]    = relationship("FraudScore",    back_populates="invoice", cascade="all, delete-orphan")
    reviewer_actions: Mapped[list["ReviewerAction"]] = relationship("ReviewerAction", back_populates="invoice", cascade="all, delete-orphan")
    feedback_labels:  Mapped[list["FeedbackLabel"]]  = relationship("FeedbackLabel",  back_populates="invoice", cascade="all, delete-orphan")
    audit_logs:       Mapped[list["AuditLog"]]       = relationship("AuditLog",       back_populates="invoice")

    def __repr__(self) -> str:
        return f"<Invoice id={self.id} number={self.invoice_number} status={self.status}>"


class FraudScore(TimestampMixin, Base):
    """ML model output for a given invoice."""

    __tablename__ = "fraud_scores"

    id: Mapped[uuid.UUID]        = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("invoices.id"), nullable=False, index=True)
    model_version_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("model_versions.id"), nullable=False)

    score: Mapped[float]         = mapped_column(Float, nullable=False)          # 0.0 – 1.0
    risk_level: Mapped[RiskLevel] = mapped_column(
        Enum(RiskLevel, name="risk_level"), nullable=False, index=True
    )
    feature_vector: Mapped[str | None] = mapped_column(Text)                     # JSON blob of input features
    explanation: Mapped[str | None]    = mapped_column(Text)                     # SHAP / LIME explanation JSON
    threshold_used: Mapped[float]      = mapped_column(Float, nullable=False, default=0.5)
    flagged: Mapped[bool]              = mapped_column(Boolean, default=False, nullable=False)

    # relationships
    invoice:       Mapped["Invoice"]      = relationship("Invoice",      back_populates="fraud_scores")
    model_version: Mapped["ModelVersion"] = relationship("ModelVersion", back_populates="fraud_scores")

    def __repr__(self) -> str:
        return f"<FraudScore id={self.id} invoice={self.invoice_id} score={self.score:.3f} risk={self.risk_level}>"


class ReviewerAction(TimestampMixin, Base):
    """Decision taken by a human reviewer on a flagged invoice."""

    __tablename__ = "reviewer_actions"

    id: Mapped[uuid.UUID]          = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_id: Mapped[uuid.UUID]   = mapped_column(ForeignKey("invoices.id"), nullable=False, index=True)
    reviewer_id: Mapped[uuid.UUID]  = mapped_column(ForeignKey("users.id"),    nullable=False, index=True)

    decision: Mapped[ReviewerDecision] = mapped_column(
        Enum(ReviewerDecision, name="reviewer_decision"), nullable=False
    )
    notes: Mapped[str | None]      = mapped_column(Text)
    time_spent_seconds: Mapped[int | None] = mapped_column(Integer)            # reviewer productivity metric
    escalated_to: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))

    # relationships
    invoice:  Mapped["Invoice"] = relationship("Invoice", back_populates="reviewer_actions")
    reviewer: Mapped["User"]    = relationship("User",    back_populates="reviewer_actions", foreign_keys=[reviewer_id])

    def __repr__(self) -> str:
        return f"<ReviewerAction id={self.id} invoice={self.invoice_id} decision={self.decision}>"


class AuditLog(TimestampMixin, Base):
    """Immutable audit trail for every state-changing event in the system."""

    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID]          = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("invoices.id"), index=True)
    actor_id: Mapped[uuid.UUID | None]   = mapped_column(ForeignKey("users.id"),    index=True)

    action: Mapped[str]            = mapped_column(String(100), nullable=False, index=True)  # e.g. "invoice.submitted"
    entity_type: Mapped[str]       = mapped_column(String(100), nullable=False)              # e.g. "Invoice"
    entity_id: Mapped[str]         = mapped_column(String(100), nullable=False)
    previous_state: Mapped[str | None] = mapped_column(Text)                                # JSON snapshot
    new_state: Mapped[str | None]      = mapped_column(Text)                                # JSON snapshot
    ip_address: Mapped[str | None]     = mapped_column(String(45))
    user_agent: Mapped[str | None]     = mapped_column(String(500))

    # relationships
    invoice: Mapped["Invoice | None"] = relationship("Invoice", back_populates="audit_logs")
    actor:   Mapped["User | None"]    = relationship("User",    back_populates="audit_logs")

    def __repr__(self) -> str:
        return f"<AuditLog id={self.id} action={self.action} entity={self.entity_type}:{self.entity_id}>"


class FeedbackLabel(TimestampMixin, Base):
    """Ground-truth labels provided by reviewers to retrain the ML model."""

    __tablename__ = "feedback_labels"

    id: Mapped[uuid.UUID]          = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_id: Mapped[uuid.UUID]   = mapped_column(ForeignKey("invoices.id"), nullable=False, index=True)
    labeled_by: Mapped[uuid.UUID]   = mapped_column(ForeignKey("users.id"),    nullable=False)
    model_version_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("model_versions.id"))

    is_fraud: Mapped[bool]         = mapped_column(Boolean, nullable=False)
    outcome: Mapped[FeedbackOutcome] = mapped_column(
        Enum(FeedbackOutcome, name="feedback_outcome"), nullable=False
    )
    confidence: Mapped[float | None] = mapped_column(Float)                   # reviewer's stated confidence 0-1
    notes: Mapped[str | None]        = mapped_column(Text)
    used_for_training: Mapped[bool]  = mapped_column(Boolean, default=False, nullable=False)

    # relationships
    invoice:       Mapped["Invoice"]             = relationship("Invoice",      back_populates="feedback_labels")
    model_version: Mapped["ModelVersion | None"] = relationship("ModelVersion", back_populates="feedback_labels")

    def __repr__(self) -> str:
        return f"<FeedbackLabel id={self.id} invoice={self.invoice_id} is_fraud={self.is_fraud}>"


class ModelVersion(TimestampMixin, Base):
    """Registry of trained ML model artifacts."""

    __tablename__ = "model_versions"

    id: Mapped[uuid.UUID]       = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    version_tag: Mapped[str]    = mapped_column(String(50), nullable=False, unique=True)  # e.g. "v1.3.0"
    model_path: Mapped[str]     = mapped_column(String(500), nullable=False)              # joblib file path
    algorithm: Mapped[str]      = mapped_column(String(100), nullable=False)             # e.g. "XGBoostClassifier"
    is_active: Mapped[bool]     = mapped_column(Boolean, default=False, nullable=False, index=True)

    # Training metadata
    training_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    training_samples: Mapped[int | None]   = mapped_column(Integer)
    feature_names: Mapped[str | None]      = mapped_column(Text)    # JSON list of feature names
    hyperparameters: Mapped[str | None]    = mapped_column(Text)    # JSON dict

    # Evaluation metrics
    precision: Mapped[float | None]  = mapped_column(Float)
    recall: Mapped[float | None]     = mapped_column(Float)
    f1_score: Mapped[float | None]   = mapped_column(Float)
    auc_roc: Mapped[float | None]    = mapped_column(Float)
    threshold: Mapped[float]         = mapped_column(Float, default=0.5, nullable=False)

    notes: Mapped[str | None] = mapped_column(Text)

    # relationships
    fraud_scores:    Mapped[list["FraudScore"]]   = relationship("FraudScore",   back_populates="model_version")
    feedback_labels: Mapped[list["FeedbackLabel"]] = relationship("FeedbackLabel", back_populates="model_version")

    def __repr__(self) -> str:
        return f"<ModelVersion id={self.id} tag={self.version_tag} active={self.is_active}>"