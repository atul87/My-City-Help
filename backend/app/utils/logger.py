import logging
from pythonjsonlogger import jsonlogger


def setup_logging(app):
    """Configure structured JSON logging for the Flask app."""
    level = logging.DEBUG if app.config.get("DEBUG") else logging.INFO

    logger = logging.getLogger()
    logger.setLevel(level)

    # Remove default handlers to avoid duplicate logs
    for h in list(logger.handlers):
        logger.removeHandler(h)

    log_handler = logging.StreamHandler()
    formatter = jsonlogger.JsonFormatter(
        "%(asctime)s %(levelname)s %(name)s %(message)s"
    )
    log_handler.setFormatter(formatter)
    log_handler.setLevel(level)
    logger.addHandler(log_handler)

    # Configure Flask's logger
    app.logger.handlers = logger.handlers
    app.logger.setLevel(level)

    # Optionally silence werkzeug default formatting and use app.logger
    werkzeug_logger = logging.getLogger("werkzeug")
    werkzeug_logger.handlers = logger.handlers
    werkzeug_logger.setLevel(level)
