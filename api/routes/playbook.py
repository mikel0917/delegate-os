"""GET /api/playbook — recon findings producers read from (CLAUDE.md §5)."""
from flask import Blueprint, jsonify, request

import db

bp = Blueprint("playbook", __name__)


@bp.get("/playbook")
def list_playbook():
    vertical = request.args.get("vertical")
    if vertical:
        rows = db.query(
            "SELECT * FROM playbook WHERE vertical = %s AND active = true "
            "ORDER BY created_at DESC",
            (vertical,),
        )
    else:
        rows = db.query(
            "SELECT * FROM playbook WHERE active = true ORDER BY created_at DESC"
        )
    return jsonify(rows)
