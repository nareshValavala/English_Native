"""Evaluates pass/fail for Lessons-flow drill recordings and updates
LessonMastery. Called from analysis_pipeline.py only when a recording was
submitted through the Lessons flow (`Recording.lesson_category` set) - never
for ordinary Record/Practice recordings, which don't affect lesson gating.
"""
from __future__ import annotations

from datetime import datetime

from sqlalchemy.orm import Session

from app.models import LessonMastery
from app.schemas.analysis import AnalysisIssue

MASTERY_STREAK = 3
PASS_SEVERITY_THRESHOLD = 75.0


def record_attempt(db: Session, category: str, issues: list[AnalysisIssue]) -> LessonMastery:
    """A clean pass is either: `category` wasn't flagged as an issue at all
    in this recording, or it was flagged but scored >= PASS_SEVERITY_THRESHOLD.
    Mastery requires MASTERY_STREAK consecutive passes; once achieved it's
    kept even if a later attempt fails (a single slip during general
    practice shouldn't re-lock something already demonstrated 3x in a row) -
    a fail only resets the streak, not `mastered_at`."""
    matching = [i for i in issues if i.category == category]
    if matching:
        score = min(i.severity_score for i in matching)
        passed = score >= PASS_SEVERITY_THRESHOLD
    else:
        score = 100.0
        passed = True

    mastery = db.get(LessonMastery, category)
    if mastery is None:
        mastery = LessonMastery(category=category, attempts_count=0, consecutive_pass_count=0)
        db.add(mastery)

    mastery.attempts_count += 1
    mastery.last_attempt_score = score
    if passed:
        mastery.consecutive_pass_count += 1
        if mastery.consecutive_pass_count >= MASTERY_STREAK and mastery.mastered_at is None:
            mastery.mastered_at = datetime.utcnow()
    else:
        mastery.consecutive_pass_count = 0

    return mastery
