from sqlalchemy import Column, String, Integer
from sqlalchemy.orm import relationship
from app.database.db import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False, unique=True)
    password = Column(String(255), nullable=False)

    time_tables = relationship("TimeTable", back_populates="user",
                               cascade="all, delete-orphan", passive_deletes=True)