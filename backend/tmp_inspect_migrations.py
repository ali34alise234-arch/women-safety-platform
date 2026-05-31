import sqlite3
from pathlib import Path
path = Path(__file__).resolve().parent / 'db.sqlite3'
print('DB exists', path.exists(), path)
conn = sqlite3.connect(path)
cur = conn.cursor()
cur.execute('select app, name from django_migrations order by app, name')
for row in cur.fetchall():
    print(row)
conn.close()
