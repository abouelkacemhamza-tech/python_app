import os

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.time_table import TimeTable
from app.models.user import User
from app.repository.user_repository import UserRepository
from app.schemas.user import UserUpdate, UserApi

router = APIRouter(prefix='/user', tags=["Users"])


@router.get("", response_model=UserApi)
def getUser(current_user: User = Depends(get_current_user)):
    return UserApi(
        id=current_user.id,
        first_name=current_user.first_name,
        last_name=current_user.last_name,
        email=current_user.email,
    )


@router.put("", response_model=UserApi)
def update(user_update: UserUpdate, db: Session = Depends(get_db),
           current_user: User = Depends(get_current_user)):
    return UserRepository().updateUser(user_update, db, current_user)


@router.delete("")
def deleteUser(db: Session = Depends(get_db),
               current_user: User = Depends(get_current_user)):
    # remove the user's PDF files, then their database and account
    static_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "timetables")
    for tt in db.query(TimeTable).filter(TimeTable.user_id == current_user.id).all():
        if tt.url:
            path = os.path.join(static_dir, os.path.basename(tt.url))
            if os.path.isfile(path):
                try:
                    os.remove(path)
                except OSError:
                    pass
    UserRepository().delete(db, current_user)
    return {"detail": "User deleted successfully"}