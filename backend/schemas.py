from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class RepairRequestBase(BaseModel):
    model_name: str
    customer_name: str
    serial_number: str
    address: str
    phone_number: str
    fault_description: str
    status: str = "접수"

class RepairRequestCreate(RepairRequestBase):
    receipt_date: Optional[datetime] = None


class RepairRequestUpdate(BaseModel):
    model_name: Optional[str] = None
    customer_name: Optional[str] = None
    serial_number: Optional[str] = None
    address: Optional[str] = None
    phone_number: Optional[str] = None
    receipt_date: Optional[datetime] = None
    fault_description: Optional[str] = None
    status: Optional[str] = None

class RepairRequestRead(RepairRequestBase):
    id: int
    receipt_date: datetime

    class Config:
        from_attributes = True