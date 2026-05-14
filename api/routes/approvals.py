"""Approval queue — the human-in-the-loop gate (CLAUDE.md §2/§10).

GET  /api/approvals?status=pending   list items
POST /api/approvals/<id>/approve     mark approved
POST /api/approvals/<id>/reject      mark rejected (body: {"reason": "..."})

Each decision also appends an `events` row, atomically, so the dashboard
ticker reflects it. n8n's Telegram `approval_handler` (CLAUDE.md §7) writes
the same `approval_queue` row by a different path.
"""
from flask import Blueprint, jsonify, request

import db

bp = Blueprint("approvals", __name__)


@bp.get("/approvals")
def list_approvals():
    status = request.args.get("status", "pending")
    rows = db.query(
        "SELECT * FROM approval_queue WHERE status = %s ORDER BY created_at DESC",
        (status,),
    )
    return jsonify(rows)


@bp.post("/approvals/<int:approval_id>/approve")
def approve(approval_id):
    with db.transaction() as cur:
        cur.execute(
            "UPDATE approval_queue SET status='approved', decided_at=NOW() "
            "WHERE id=%s AND status='pending' RETURNING *",
            (approval_id,),
        )
        row = cur.fetchone()
        if row:
            cur.execute(
                "INSERT INTO events (agent_id, task_id, type, message) "
                "VALUES (%s, %s, 'approval_granted', %s)",
                (row["agent_id"], row["task_id"],
                 f"Approval #{approval_id} approved"),
            )
    if not row:
        return jsonify(error="approval not found or already decided"), 404
    return jsonify(row)


@bp.post("/approvals/<int:approval_id>/reject")
def reject(approval_id):
    reason = (request.get_json(silent=True) or {}).get("reason", "")
    with db.transaction() as cur:
        cur.execute(
            "UPDATE approval_queue "
            "SET status='rejected', decided_at=NOW(), rejected_reason=%s "
            "WHERE id=%s AND status='pending' RETURNING *",
            (reason, approval_id),
        )
        row = cur.fetchone()
        if row:
            cur.execute(
                "INSERT INTO events (agent_id, task_id, type, message) "
                "VALUES (%s, %s, 'approval_rejected', %s)",
                (row["agent_id"], row["task_id"],
                 f"Approval #{approval_id} rejected: {reason}".rstrip(": ")),
            )
    if not row:
        return jsonify(error="approval not found or already decided"), 404
    return jsonify(row)
