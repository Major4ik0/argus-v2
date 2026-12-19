"""Game-specific supervision, independent of ARGUS administration."""

from fastapi import Depends, HTTPException

from .core.security import get_current_user, AuthenticatedUser

GAME_SUPERVISOR = "23-kiryushatov.o.a"


def game_role(role: str, username: str) -> str:
    if role == "root":
        return "root"
    if username.strip().lower() == GAME_SUPERVISOR:
        return "game_supervisor"
    return role


def can_manage_games(role: str) -> bool:
    return role in ("root", "game_supervisor")


def require_game_supervisor(user: AuthenticatedUser = Depends(get_current_user)):
    if not user.is_active or not can_manage_games(game_role(user.role, user.username)):
        raise HTTPException(403, "Недостаточно прав для управления играми")
    return user
