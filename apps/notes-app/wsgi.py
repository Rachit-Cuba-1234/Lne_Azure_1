# Gunicorn entrypoint. SCRIPT_NAME=/to-do (set in Dockerfile) lets the app live under the /to-do ingress path.
from app import app, db

db.create_all()
