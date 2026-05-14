"""GET /api/agents — the 5 rooms, with a revenue rollup for the dashboard."""
from flask import Blueprint, jsonify

import db

bp = Blueprint("agents", __name__)


@bp.get("/agents")
def list_agents():
    rows = db.query(
        """
        SELECT a.id, a.name, a.role, a.vertical, a.status, a.current_task,
               a.cadence_ms, a.paused, a.prompt_version_id, a.created_at,
               COALESCE(SUM(e.delta_usd), 0) AS revenue_usd
        FROM agents a
        LEFT JOIN events e ON e.agent_id = a.id
        GROUP BY a.id
        ORDER BY a.id
        """
    )
    return jsonify(rows)
