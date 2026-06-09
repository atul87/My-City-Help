from flask import Flask, jsonify, request, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_marshmallow import Marshmallow
from dotenv import load_dotenv
import os
from pathlib import Path
from sqlalchemy import text
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from app.utils.logger import setup_logging

# Load environment variables
load_dotenv()

# Initialize extensions
db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
ma = Marshmallow()
# Rate limiter (initialized per-app in create_app)
limiter = Limiter(key_func=get_remote_address)


def create_app(config_name="default"):
    """Application factory pattern"""
    app = Flask(__name__)

    # Load configuration
    from app.config import config

    app.config.from_object(config[config_name])

    # Setup structured logging
    try:
        setup_logging(app)
    except Exception:
        # If logging setup fails, continue with default logging
        pass

    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    ma.init_app(app)
    # Initialize rate limiter with default limits from config
    limiter.init_app(app)
    # Apply default limits if provided
    try:
        limiter._default_limits = [app.config.get("RATELIMIT_DEFAULT")]
    except Exception:
        pass
    if app.config.get("TESTING"):
        limiter.enabled = False

    # Configure CORS
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": app.config["CORS_ORIGINS"],
                "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
                "supports_credentials": True,
            }
        },
    )

    # Create upload folder if it doesn't exist
    upload_folder = app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_folder, exist_ok=True)

    # Register blueprints
    from app.routes.auth import auth_bp
    from app.routes.reports import reports_bp
    from app.routes.users import users_bp
    from app.routes.admin import admin_bp
    from app.routes.gamification import gamification_bp
    from app.routes.analytics import analytics_bp
    from app.routes.categories import categories_bp
    from app.routes.chat import chat_bp
    from app.routes.comments import comments_bp
    from app.routes.export import export_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(reports_bp, url_prefix="/api/reports")
    app.register_blueprint(users_bp, url_prefix="/api/user")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(gamification_bp, url_prefix="/api")
    app.register_blueprint(analytics_bp, url_prefix="/api/analytics")
    app.register_blueprint(categories_bp, url_prefix="/api")
    app.register_blueprint(chat_bp, url_prefix="/api")
    app.register_blueprint(comments_bp, url_prefix="/api")
    app.register_blueprint(export_bp, url_prefix="/api")

    project_root = Path(app.root_path).parents[1]

    @app.after_request
    def log_api_request(response):
        if request.path.startswith("/api/"):
            app.logger.info(
                "api_request",
                extra={
                    "route": request.path,
                    "method": request.method,
                    "status": response.status_code,
                },
            )
        return response

    @app.route("/")
    @app.route("/index.html")
    def frontend_index():
        return send_from_directory(project_root, "index.html")

    @app.route("/manifest.json")
    @app.route("/sw.js")
    @app.route("/404.html")
    @app.route("/500.html")
    @app.route("/offline.html")
    def frontend_root_file():
        return send_from_directory(project_root, request.path.lstrip("/"))

    @app.route("/css/<path:filename>")
    @app.route("/js/<path:filename>")
    @app.route("/assets/<path:filename>")
    @app.route("/vendor/<path:filename>")
    def frontend_asset(filename):
        section = request.path.strip("/").split("/", 1)[0]
        return send_from_directory(project_root / section, filename)

    # Health check endpoint
    @app.route("/api/health")
    def health():
        db.session.execute(text("SELECT 1"))
        return {"status": "ok", "app": app.config["APP_NAME"], "database": "ok"}, 200

    @jwt.invalid_token_loader
    def invalid_token(reason):
        return jsonify({"error": f"Invalid token: {reason}"}), 422

    @jwt.unauthorized_loader
    def missing_token(reason):
        return jsonify({"error": "Authentication required"}), 401

    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Resource not found"}), 404
        try:
            return send_from_directory(project_root, "404.html"), 404
        except Exception:
            return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        if request.path.startswith("/api/"):
            return jsonify({"error": "Internal server error"}), 500
        try:
            return send_from_directory(project_root, "500.html"), 500
        except Exception:
            return jsonify({"error": "Internal server error"}), 500

    return app
