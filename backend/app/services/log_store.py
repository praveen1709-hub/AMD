from collections import deque
from threading import Lock
 
_log_buffer = deque(maxlen=500)
_log_lock = Lock()
 
def add_log(message: str):
    if message is None:
        return
    msg = str(message).rstrip()
    if not msg:
        return
    with _log_lock:
        _log_buffer.append(msg)
 
def get_logs():
    with _log_lock:
        return list(_log_buffer)
 
def clear_logs():
    with _log_lock:
        _log_buffer.clear()