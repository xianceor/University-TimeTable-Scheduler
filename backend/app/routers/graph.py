from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ConflictGraphOut
from app.services.graph_service import build_conflict_graph

router = APIRouter(prefix="/api/graph", tags=["Conflict Graph Layer 1"])

@router.get("/conflict-graph", response_model=ConflictGraphOut)
def get_conflict_graph(db: Session = Depends(get_db)):
    """Layer 1: Returns graph topology, edge weights, course node degrees, and chromatic bound."""
    return build_conflict_graph(db)
