from flask_jwt_extended import get_jwt_identity


def current_user_id():
    """Return the JWT identity as an integer database id."""
    identity = get_jwt_identity()
    return int(identity) if identity is not None else None
