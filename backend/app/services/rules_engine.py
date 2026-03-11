from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.models import Invoice, Vendor

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Configuration constants  (override via env / config as needed)
# ---------------------------------------------------------------------------

AMOUNT_THRESHOLD: float         = 10_000.00   # flag invoices above this value
VELOCITY_WINDOW_HOURS: int      = 24          # rolling window for velocity check
VELOCITY_MAX_INVOICES: int      = 5           # max invoices allowed per vendor in window
ROUNDED_AMOUNT_SCALE: float     = 100.0       # amounts divisible by this are "round"
REPEATED_ROUND_LOOKBACK_DAYS: int = 30        # look-back window for repeated round amounts
REPEATED_ROUND_MIN_COUNT: int   = 3           # how many repeats trigger the rule

HIGH_RISK_COUNTRIES: frozenset[str] = frozenset({
    "AF", "BY", "CF", "CD", "CU", "ER", "IR", "IQ",
    "LY", "ML", "MM", "NI", "KP", "RU", "SO", "SS",
    "SD", "SY", "VE", "YE", "ZW",
})

# Weight assigned to each rule (0.0 – 1.0).
# Final rules_score = min(1.0, sum of triggered weights)
RULE_WEIGHTS: dict[str, float] = {
    "DUPLICATE_INVOICE":      0.90,
    "AMOUNT_ABOVE_THRESHOLD": 0.40,
    "VENDOR_BANK_MISMATCH":   0.75,
    "WEEKEND_INVOICE":        0.20,
    "REPEATED_ROUND_AMOUNT":  0.55,
    "HIGH_RISK_COUNTRY":      0.65,
    "VENDOR_VELOCITY":        0.60,
}


# ---------------------------------------------------------------------------
# Result dataclass
# ---------------------------------------------------------------------------

@dataclass
class RulesResult:
    rules_score:  float              = 0.0
    triggered:    list[str]          = field(default_factory=list)
    explanations: list[str]          = field(default_factory=list)
    flagged:      bool               = False

    def add(self, rule_key: str, explanation: str) -> None:
        self.triggered.append(rule_key)
        self.explanations.append(explanation)

    def compute_score(self) -> None:
        total = sum(RULE_WEIGHTS.get(r, 0.0) for r in self.triggered)
        self.rules_score = round(min(1.0, total), 4)
        self.flagged = self.rules_score >= 0.5


# ---------------------------------------------------------------------------
# Individual rule functions
# ---------------------------------------------------------------------------

def _check_duplicate_invoice(
    db: Session,
    invoice_number: str,
    company_id,
    exclude_id=None,
) -> Optional[str]:
    """Flag if another invoice with the same number exists for this company."""
    query = (
        select(Invoice)
        .where(Invoice.company_id == company_id)
        .where(Invoice.invoice_number == invoice_number)
    )
    if exclude_id is not None:
        query = query.where(Invoice.id != exclude_id)

    existing = db.execute(query).scalars().first()
    if existing:
        return (
            f"Duplicate invoice number '{invoice_number}' already exists "
            f"(invoice ID: {existing.id})."
        )
    return None


def _check_amount_threshold(amount: float) -> Optional[str]:
    """Flag invoices that exceed the high-value threshold."""
    if amount > AMOUNT_THRESHOLD:
        return (
            f"Invoice amount {amount:,.2f} exceeds the threshold of "
            f"{AMOUNT_THRESHOLD:,.2f}."
        )
    return None


def _check_vendor_bank_mismatch(
    db: Session,
    vendor_id,
    invoice_bank_account: Optional[str],
) -> Optional[str]:
    """Flag if the invoice carries a bank account that differs from the vendor's record."""
    if invoice_bank_account is None:
        return None

    vendor = db.get(Vendor, vendor_id)
    if vendor and vendor.bank_account and vendor.bank_account != invoice_bank_account:
        return (
            f"Bank account on invoice (****{invoice_bank_account[-4:]}) does not match "
            f"the registered vendor account (****{vendor.bank_account[-4:]})."
        )
    return None


def _check_weekend_invoice(invoice_date: datetime) -> Optional[str]:
    """Flag invoices dated on a weekend (Saturday=5, Sunday=6)."""
    weekday = invoice_date.weekday()
    if weekday >= 5:
        day_name = "Saturday" if weekday == 5 else "Sunday"
        return (
            f"Invoice is dated on a {day_name} "
            f"({invoice_date.strftime('%Y-%m-%d')}), which is outside normal business days."
        )
    return None


def _check_repeated_round_amount(
    db: Session,
    vendor_id,
    company_id,
    amount: float,
    exclude_id=None,
) -> Optional[str]:
    """Flag if the same rounded amount appears multiple times from the same vendor."""
    if amount % ROUNDED_AMOUNT_SCALE != 0:
        return None   # amount is not round, skip

    cutoff = datetime.now(tz=timezone.utc) - timedelta(days=REPEATED_ROUND_LOOKBACK_DAYS)
    query = (
        select(func.count())
        .select_from(Invoice)
        .where(Invoice.vendor_id  == vendor_id)
        .where(Invoice.company_id == company_id)
        .where(Invoice.amount     == amount)
        .where(Invoice.invoice_date >= cutoff)
    )
    if exclude_id is not None:
        query = query.where(Invoice.id != exclude_id)

    count: int = db.execute(query).scalar_one()
    if count >= REPEATED_ROUND_MIN_COUNT:
        return (
            f"Rounded amount of {amount:,.2f} has appeared {count} time(s) "
            f"from this vendor in the last {REPEATED_ROUND_LOOKBACK_DAYS} days."
        )
    return None


def _check_high_risk_country(db: Session, vendor_id) -> Optional[str]:
    """Flag if the vendor's country is on the high-risk list."""
    vendor = db.get(Vendor, vendor_id)
    if vendor and vendor.country:
        code = vendor.country.upper().strip()
        if code in HIGH_RISK_COUNTRIES:
            return (
                f"Vendor is registered in a high-risk country: '{vendor.country}'."
            )
    return None


def _check_vendor_velocity(
    db: Session,
    vendor_id,
    company_id,
    exclude_id=None,
) -> Optional[str]:
    """Flag if the vendor has submitted too many invoices in a short rolling window."""
    cutoff = datetime.now(tz=timezone.utc) - timedelta(hours=VELOCITY_WINDOW_HOURS)
    query = (
        select(func.count())
        .select_from(Invoice)
        .where(Invoice.vendor_id  == vendor_id)
        .where(Invoice.company_id == company_id)
        .where(Invoice.created_at >= cutoff)
    )
    if exclude_id is not None:
        query = query.where(Invoice.id != exclude_id)

    count: int = db.execute(query).scalar_one()
    if count >= VELOCITY_MAX_INVOICES:
        return (
            f"Vendor has submitted {count} invoice(s) in the last "
            f"{VELOCITY_WINDOW_HOURS} hours (limit: {VELOCITY_MAX_INVOICES})."
        )
    return None


# ---------------------------------------------------------------------------
# Public interface
# ---------------------------------------------------------------------------

def evaluate_invoice(
    db: Session,
    *,
    invoice_number:      str,
    company_id,
    vendor_id,
    amount:              float,
    invoice_date:        datetime,
    invoice_bank_account: Optional[str] = None,
    exclude_id=None,
) -> RulesResult:
    """
    Run all rule checks against a candidate invoice and return a RulesResult
    containing a composite rules_score and human-readable explanations.

    Parameters
    ----------
    db                   : Active SQLAlchemy session.
    invoice_number       : The invoice identifier string.
    company_id           : UUID of the company receiving the invoice.
    vendor_id            : UUID of the submitting vendor.
    amount               : Numeric invoice amount.
    invoice_date         : Date/time on the face of the invoice.
    invoice_bank_account : Optional bank account number carried on the invoice.
    exclude_id           : Invoice UUID to exclude from DB lookups (use when
                           re-evaluating an existing invoice to avoid self-matches).
    """
    result = RulesResult()

    checks: list[tuple[str, Optional[str]]] = [
        (
            "DUPLICATE_INVOICE",
            _check_duplicate_invoice(db, invoice_number, company_id, exclude_id),
        ),
        (
            "AMOUNT_ABOVE_THRESHOLD",
            _check_amount_threshold(amount),
        ),
        (
            "VENDOR_BANK_MISMATCH",
            _check_vendor_bank_mismatch(db, vendor_id, invoice_bank_account),
        ),
        (
            "WEEKEND_INVOICE",
            _check_weekend_invoice(invoice_date),
        ),
        (
            "REPEATED_ROUND_AMOUNT",
            _check_repeated_round_amount(db, vendor_id, company_id, amount, exclude_id),
        ),
        (
            "HIGH_RISK_COUNTRY",
            _check_high_risk_country(db, vendor_id),
        ),
        (
            "VENDOR_VELOCITY",
            _check_vendor_velocity(db, vendor_id, company_id, exclude_id),
        ),
    ]

    for rule_key, explanation in checks:
        if explanation:
            result.add(rule_key, explanation)
            logger.info("Rule triggered [%s]: %s", rule_key, explanation)

    result.compute_score()

    logger.info(
        "Rules evaluation complete | score=%.4f | flagged=%s | triggered=%s",
        result.rules_score,
        result.flagged,
        result.triggered,
    )

    return result