from fastapi import APIRouter
from pydantic import BaseModel
from app.services.firmware_bridge import bridge
from app.utils.log_store import add_log
from app.utils.log_store import get_logs

router = APIRouter()
class CommandRequest(BaseModel):
    command: str

@router.get("/logs")
async def get_backend_logs():
    return {
        "success": True,
        "logs": get_logs()
    }
 
@router.post("/send-command")
async def send_command(request: CommandRequest):
    command = request.command.strip()
 
    add_log(f"[API] TX → {command}")
    print(f"[API] TX → {command}")
 
    try:
        result = bridge.send_raw_command(command)
 
        if result.get("success"):
            response = result.get("response", result.get("message", "OK"))
 
            add_log(f"[API] RX ← {response}")
            print(f"[API] RX ← {response}")
 
            return {
                "success": True,
                "response": response,
                "message": response
            }
        else:
            error = result.get("error", "Unknown error")
 
            add_log(f"[API] ERROR ← {error}")
            print(f"[API] ERROR ← {error}")
 
            return {
                "success": False,
                "error": error
            }
 
    except Exception as e:
        add_log(f"[API] EXCEPTION ← {str(e)}")
        print(f"[API] Exception: {e}")
 
        return {
            "success": False,
            "error": str(e)
        }