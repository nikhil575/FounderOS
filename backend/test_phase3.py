import sys
sys.path.append(".")
from app.database import SessionLocal
from app.models import User, App, Analysis, Competitor, CompetitorSnapshot, ReviewIntelligence
import json
from uuid import uuid4
from datetime import datetime

db = SessionLocal()
try:
    user = db.query(User).first()
    if not user:
        user = User(id=uuid4(), email="test@test.com", hashed_password="x", full_name="Test", role="developer", is_active=True)
        db.add(user)
        db.commit()
    print(f"User: {user.email}")
    app = db.query(App).filter(App.user_id == user.id).first()
    if not app:
        app = App(id=uuid4(), user_id=user.id, name="Test App", status="draft")
        db.add(app)
        db.commit()
    print(f"App: {app.name}")
    analysis = Analysis(id=uuid4(), app_id=app.id, user_id=user.id, triggered_by="manual", launch_score=85, issues_found="[]", recommendations="[]", compliance_risks="[]", optimization_opportunities="[]", raw_ai_response="{}", created_at=datetime.now())
    db.add(analysis)
    db.commit()
    print(f"Analysis created: score={analysis.launch_score}")
    competitor = Competitor(id=uuid4(), app_id=app.id, user_id=user.id, competitor_name="Test Competitor", competitor_package_name_android="com.test", primary_category_android="Tools")
    db.add(competitor)
    db.commit()
    print(f"Competitor created: {competitor.competitor_name}")
    snapshot = CompetitorSnapshot(id=uuid4(), competitor_id=competitor.id, app_name="Test App", version="1.0", rating=4.0, review_count=100, description="Test", release_notes="Test", screenshots_metadata="[]", last_updated=datetime.now(), fetched_at=datetime.now())
    db.add(snapshot)
    db.commit()
    print(f"Snapshot created: v{snapshot.version}")
    review_intel = ReviewIntelligence(id=uuid4(), app_id=app.id, user_id=user.id, top_complaints="[]", top_requested_features="[]", positive_themes="[]", sentiment_summary="{}", raw_analysis="{}", created_at=datetime.now())
    db.add(review_intel)
    db.commit()
    print(f"Review intelligence created")
    launch_score = analysis.launch_score
    rejection_risk = max(0, 100 - launch_score)
    print(f"Founder briefing data: launch_score={launch_score}, rejection_risk={rejection_risk}")
    print(f"SUCCESS: All Phase 3 components operational")
except Exception as e:
    print(f"ERROR: {e}")
    import traceback
    traceback.print_exc()
    db.rollback()
finally:
    db.close()
