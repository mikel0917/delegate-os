"""Postgres access for the Delegate.OS API.

Thin wrapper over a psycopg3 connection pool. `query()` for reads,
`transaction()` for atomic writes. Connection string comes from
DATABASE_URL (see .env.example) — host is `localhost` for local
`flask run`, `postgres` when running inside docker-compose.
"""
import os
from contextlib import contextmanager

from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

load_dotenv()  # picks up the repo-root .env when running locally; no-op in Docker

DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is not set — copy .env.example to .env and fill it in"
    )

# open=True fills the pool in the background; it does NOT block import if
# Postgres is down — pool.connection() raises later instead.
#   timeout=10        -- max wait to borrow a connection from the pool
#   connect_timeout=5 -- max wait for a single TCP/auth attempt to Postgres
# Together these make the API fail fast (not hang ~30s) when the DB is down.
pool = ConnectionPool(
    DATABASE_URL,
    min_size=1,
    max_size=10,
    open=True,
    timeout=10,
    kwargs={"row_factory": dict_row, "connect_timeout": 5},
)


def query(sql, params=None):
    """Run a read and return all rows as a list of dicts."""
    with pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or ())
            return cur.fetchall()


def healthcheck():
    """Fast DB ping for /api/health — short timeout so the endpoint never hangs."""
    with pool.connection(timeout=3) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1")
            cur.fetchone()


@contextmanager
def transaction():
    """Yield a cursor inside a single transaction (commits on clean exit)."""
    with pool.connection() as conn:
        with conn.cursor() as cur:
            yield cur
