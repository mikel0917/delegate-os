"""GET /api/prompts — versioned prompts for the meta-loop review UI (§6, §11)."""
from flask import Blueprint, jsonify, request

import db

bp = Blueprint("prompts", __name__)


@bp.get("/prompts")
def list_prompts():
    agent_id = request.args.get("agent_id")
    if agent_id:
        rows = db.query(
            "SELECT * FROM prompt_versions WHERE agent_id = %s ORDER BY id DESC",
            (agent_id,),
        )
    else:
        rows = db.query("SELECT * FROM prompt_versions ORDER BY id DESC")
    return jsonify(rows)
