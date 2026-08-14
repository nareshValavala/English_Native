from datetime import datetime, timedelta

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models import PronunciationIssue, Recording
from app.services import scoring


@pytest.fixture()
def db_session():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


def _make_recording(db, days_ago: int, status: str = "completed") -> Recording:
    recording = Recording(
        created_at=datetime.utcnow() - timedelta(days=days_ago),
        audio_path=f"/tmp/rec_{days_ago}.wav",
        status=status,
        overall_score=70,
    )
    db.add(recording)
    db.commit()
    db.refresh(recording)
    return recording


def test_lowest_scoring_categories_picks_worst(db_session):
    r1 = _make_recording(db_session, days_ago=2)
    r2 = _make_recording(db_session, days_ago=1)
    r3 = _make_recording(db_session, days_ago=0)

    db_session.add_all(
        [
            PronunciationIssue(
                recording_id=r1.id, category="w_v", problem="p", severity_score=40
            ),
            PronunciationIssue(
                recording_id=r2.id, category="w_v", problem="p", severity_score=50
            ),
            PronunciationIssue(
                recording_id=r3.id, category="th", problem="p", severity_score=90
            ),
            PronunciationIssue(
                recording_id=r3.id, category="schwa", problem="p", severity_score=80
            ),
        ]
    )
    db_session.commit()

    result = scoring.lowest_scoring_categories(db_session, limit=3)

    categories = [c for c, _ in result]
    assert categories[0] == "w_v"  # avg (40+50)/2 = 45, worst
    assert set(categories) == {"w_v", "schwa", "th"}
    # sorted ascending by avg score
    scores = [s for _, s in result]
    assert scores == sorted(scores)


def test_lowest_scoring_categories_empty_when_no_completed(db_session):
    result = scoring.lowest_scoring_categories(db_session)
    assert result == []


def test_category_display_name_fallback():
    assert scoring.category_display_name("w_v") == "W vs V"
    assert scoring.category_display_name("unknown_code") == "unknown_code"
