from sqlalchemy.orm import Session

from .catalog import seed
from .db import engine

if __name__ == "__main__":
    with Session(engine) as db:
        seed(db)
