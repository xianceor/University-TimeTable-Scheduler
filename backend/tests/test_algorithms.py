import pytest
from app.database import SessionLocal, engine, Base
from app.services.seed_data import seed_initial_data
from app.services.graph_service import build_conflict_graph
from app.services.csp_service import CSPFeasibilityEngine
from app.services.ga_service import AdaptiveGeneticAlgorithm

@pytest.fixture
def db_session():
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    seed_initial_data(session)
    yield session
    session.close()

def test_layer1_conflict_graph(db_session):
    res = build_conflict_graph(db_session)
    assert "nodes" in res
    assert "edges" in res
    assert res["total_courses"] > 0
    assert res["total_conflicts"] >= 0

def test_layer2_csp_solver(db_session):
    csp = CSPFeasibilityEngine(db_session, semester_id=1)
    solution = csp.solve()
    assert solution is not None, "CSP Solver should find a feasible timetable for seed data"
    assert len(solution) == len(csp.variables)

def test_layer3_adaptive_ga(db_session):
    csp = CSPFeasibilityEngine(db_session, semester_id=1)
    feasible_sol = csp.solve()
    assert feasible_sol is not None

    ga = AdaptiveGeneticAlgorithm(db=db_session, base_assignments=[feasible_sol], csp_engine=csp, pop_size=10, generations=5)
    best, history = ga.optimize()
    assert best.fitness > 0.0
    assert len(history) == 5
