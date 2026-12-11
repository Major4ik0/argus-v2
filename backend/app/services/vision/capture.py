import cv2

from ...core.config import settings


def open_ffmpeg_capture(source: str) -> cv2.VideoCapture:
    """Limit decoder buffers by reducing FFmpeg's thread count in low-memory mode."""
    thread_property = getattr(cv2, "CAP_PROP_N_THREADS", None)
    if settings.VISION_LOW_MEMORY and thread_property is not None:
        try:
            capture = cv2.VideoCapture(source, cv2.CAP_FFMPEG, [thread_property, 2])
            if capture.isOpened():
                return capture
            capture.release()
        except cv2.error:
            pass

    return cv2.VideoCapture(source, cv2.CAP_FFMPEG)
