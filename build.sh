#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
cd backend
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python manage.py collectstatic --noinput
