import sqlite3
from pathlib import Path
p=Path(__file__).parent / 'db.sqlite3'
if not p.exists():
    print('NO_DB')
    raise SystemExit(0)
conn=sqlite3.connect(str(p))
cur=conn.cursor()
try:
    rows=list(cur.execute('select app,name,applied from django_migrations'))
except Exception as e:
    print('ERROR',e)
    raise SystemExit(0)
for r in rows:
    print(r[0], '/', r[1], '/', r[2])
conn.close()
