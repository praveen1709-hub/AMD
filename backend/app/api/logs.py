from fastapi import APIRouter
from app.services.log_store import get_logs, clear_logs
 
router = APIRouter()
 
@router.get("/logs")
async def read_logs():
    return {"logs": get_logs()}
 
@router.delete("/logs")
async def clear_all_logs():
    clear_logs()
    return {"success": True}