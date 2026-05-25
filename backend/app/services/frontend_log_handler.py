import logging
from app.services.log_store import add_log
 
class FrontendLogHandler(logging.Handler):
    def emit(self, record):
        try:
            msg = self.format(record)
 
            # Optional: skip /api/logs polling spam in frontend
            # Remove these 2 lines if you want every GET /api/logs line too
            if "/api/logs" in msg:
                return
 
            add_log(msg)
        except Exception:
            pass