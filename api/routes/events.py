"""GET /api/events — recent events for the dashboard ticker (newest first)."""
from flask import Blueprint, jsonify, request

import db

bp = Blueprint("events", __name__)


@bp.get("/events")
def list_events():
    limit = min(max(request.args.get("limit", 50, type=int), 1), 200)
    agent_id = request.args.get("agent_id")
    if agent_id:
        rows = db.query(
            "SELECT * FROM events WHERE agent_id = %s "
            "ORDER BY created_at DESC LIMIT %s",
            (agent_id, limit),
        )
    else:
        rows = db.query(
            "SELECT * FROM events ORDER BY created_at DESC LIMIT %s", (limit,)
        )
    return jsonify(rows)
