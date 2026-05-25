# app/utils/log_store.py
 
from collections import deque
 
log_buffer = deque(maxlen=100)  # keep last 100 logs
 
def add_log(message: str):
    log_buffer.append(message)
 
def get_logs():
    return list(log_buffer)