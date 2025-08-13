from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func

try:
    from .database import Base  # type: ignore
except ImportError:  # running as a script from backend dir
    from database import Base


class RepairRequest(Base):
    __tablename__ = "repair_requests"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String, nullable=False)
    customer_name = Column(String, nullable=False)
    serial_number = Column(String, nullable=False)
    address = Column(String, nullable=False)
    phone_number = Column(String, nullable=False)
    receipt_date = Column(DateTime(timezone=True), server_default=func.now())
    fault_description = Column(String, nullable=False)
    status = Column(String, nullable=False, default="접수")