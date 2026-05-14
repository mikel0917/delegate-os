"""Delegate.OS API — thin read/write layer over Postgres for the dashboard.

No orchestration logic lives here (CLAUDE.md §2/§10). Run locally with
`flask --app app run`; served by gunicorn (`app:app`) in Docker.
"""
import os
from decimal import Decimal

from flask import Flask, jsonify
from flask.json.provider import DefaultJSONProvider
from flask_cors import CORS
from psycopg import Error as PsycopgError

import db


class _JSONProvider(DefaultJSONProvider):
    """DefaultJSONProvider handles datetime/date/UUID; add Decimal (NUMERIC)."""

    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)


def create_app():
    app = Flask(__name__)
    app.json = _JSONProvider(app)

    origins = os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")
    CORS(app, resources={r"/api/*": {"origins": origins}})

    from routes.agents import bp as agents_bp
    from routes.events import bp as events_bp
    from routes.approvals import bp as approvals_bp
    from routes.playbook import bp as playbook_bp
    from routes.prompts import bp as prompts_bp

    for bp in (agents_bp, events_bp, approvals_bp, playbook_bp, prompts_bp):
        app.register_blueprint(bp, url_prefix="/api")

    @app.get("/api/health")
    def health():
        try:
            db.healthcheck()
            return jsonify(status="ok", db="up")
        except Exception as exc:  # noqa: BLE001 - report any DB failure
            return jsonify(status="degraded", db="down", error=str(exc)), 503

    @app.errorhandler(PsycopgError)
    def handle_db_error(exc):
        return jsonify(error="database error", detail=str(exc)), 500

    @app.errorhandler(404)
    def not_found(_exc):
        return jsonify(error="not found"), 404

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
