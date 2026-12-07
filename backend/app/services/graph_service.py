import networkx as nx
from sqlalchemy.orm import Session
from app.models import Course, StudentGroup, Enrollment

def build_conflict_graph(db: Session):
    """
    Layer 1: Data & Constraint Analysis - Enrollment-based Conflict Graph Generator.
    Constructs an undirected graph G = (V, E) where:
    - V (Nodes): Courses
    - E (Edges): Conflicts due to shared student enrollments
    """
    courses = db.query(Course).all()
    enrollments = db.query(Enrollment).all()

    G = nx.Graph()

    # Add nodes
    course_map = {}
    for c in courses:
        dept_name = c.department.code if c.department else "GEN"
        course_map[c.id] = c
        G.add_node(
            c.id,
            code=c.code,
            name=c.name,
            department=dept_name,
            sessions=c.sessions_per_week,
            students=c.max_students
        )

    # Map course_id -> set of student_group_ids enrolled
    course_groups = {}
    for e in enrollments:
        if e.course_id not in course_groups:
            course_groups[e.course_id] = set()
        course_groups[e.course_id].add(e.student_group_id)

    # Add edges between courses that share student groups
    course_ids = list(course_map.keys())
    for i in range(len(course_ids)):
        for j in range(i + 1, len(course_ids)):
            c1_id = course_ids[i]
            c2_id = course_ids[j]

            groups1 = course_groups.get(c1_id, set())
            groups2 = course_groups.get(c2_id, set())

            shared = groups1.intersection(groups2)
            if shared:
                # Get names of shared groups
                shared_group_names = [
                    e.student_group.name for e in enrollments
                    if e.student_group_id in shared and e.course_id in (c1_id, c2_id)
                ]
                shared_group_names = list(set(shared_group_names))

                G.add_edge(c1_id, c2_id, weight=len(shared), shared_groups=shared_group_names)

    # Prepare node and edge payloads for visualization
    nodes_data = []
    degrees = dict(G.degree())
    max_degree = max(degrees.values()) if degrees else 0

    for n_id, attrs in G.nodes(data=True):
        nodes_data.append({
            "id": str(n_id),
            "label": attrs["code"],
            "course_code": attrs["code"],
            "course_name": attrs["name"],
            "department": attrs["department"],
            "degree": degrees.get(n_id, 0),
            "enrolled_students": attrs["students"]
        })

    edges_data = []
    for u, v, attrs in G.edges(data=True):
        edges_data.append({
            "source": str(u),
            "target": str(v),
            "weight": attrs.get("weight", 1),
            "shared_groups": attrs.get("shared_groups", [])
        })

    # Lower bound for chromatic number (Max degree + 1 heuristic or clique size)
    cliques = list(nx.find_cliques(G)) if len(G.nodes) > 0 else []
    max_clique_len = max([len(c) for c in cliques]) if cliques else 1

    return {
        "nodes": nodes_data,
        "edges": edges_data,
        "total_courses": len(courses),
        "total_conflicts": len(edges_data),
        "max_degree": max_degree,
        "chromatic_number_lower_bound": max_clique_len
    }
