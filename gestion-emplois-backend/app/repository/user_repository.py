import logging

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth.password import hash_password
from app.database.user_db import create_user_database, drop_user_database
from app.models.user import User
from app.schemas.user import UserCreate, UserApi, UserUpdate

log = logging.getLogger(__name__)


class UserRepository:
    def create(self, data: UserCreate, db: Session) -> UserApi:
        existing_user = db.query(User).filter(User.email == data.email).first()
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")

        new_user = User(
            first_name=data.first_name,
            last_name=data.last_name,
            email=data.email,
            password=hash_password(data.password),
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        # Every user gets their own PostgreSQL database with the timetablegen schema.
        try:
            create_user_database(new_user.id)
        except Exception as e:
            log.exception("could not create timetable database for user %s", new_user.id)
            db.delete(new_user)
            db.commit()
            raise HTTPException(
                status_code=500,
                detail=f"Could not create the user's timetable database: {e}")

        return UserApi(id=new_user.id, first_name=new_user.first_name,
                       last_name=new_user.last_name, email=new_user.email)

    def updateUser(self, user_update: UserUpdate, db: Session, current_user: User) -> UserApi:
        if user_update.first_name is not None:
            current_user.first_name = user_update.first_name
        if user_update.last_name is not None:
            current_user.last_name = user_update.last_name
        if user_update.email is not None:
            current_user.email = user_update.email
        db.commit()
        db.refresh(current_user)
        return UserApi(id=current_user.id, first_name=current_user.first_name,
                       last_name=current_user.last_name, email=current_user.email)

    def delete(self, db: Session, current_user: User) -> None:
        drop_user_database(current_user.id)
        db.delete(current_user)
        db.commit()