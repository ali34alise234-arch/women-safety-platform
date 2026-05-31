import socket

s = socket.socket()
try:
    s.settimeout(3)
    s.connect(('127.0.0.1', 8000))
    print('reachable')
except Exception as exc:
    print('not reachable', exc)
finally:
    s.close()
