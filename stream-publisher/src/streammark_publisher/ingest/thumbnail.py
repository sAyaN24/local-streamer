"""Periodically sends a small JPEG of the live picture to the API for the Rooms page."""

import logging
import threading
import time

import cv2
import numpy as np

from streammark_shared.config import Settings
from streammark_shared.thumbnail import upload_thumbnail

logger = logging.getLogger(__name__)

_WIDTH = 640
_JPEG_QUALITY = 70


class ThumbnailUploader:
    """offer() is called from the capture thread for every frame, so it only
    does a time check there; encoding and the HTTP upload happen on a short-lived
    thread. A failed or slow upload never affects capture or publishing."""

    def __init__(self, settings: Settings, room: str, identity: str):
        self._settings = settings
        self._room = room
        self._identity = identity
        self._next_at = 0.0
        self._busy = threading.Event()
        self._failing = False

    def offer(self, bgr: np.ndarray, crop_box: tuple[int, int, int, int] | None = None) -> None:
        if not self._settings.thumbnail_api_url or self._busy.is_set():
            return
        now = time.monotonic()
        if now < self._next_at:
            return
        self._next_at = now + self._settings.thumbnail_interval_sec

        if crop_box is not None:
            x0, y0, x1, y1 = crop_box
            bgr = bgr[y0:y1, x0:x1]
        self._busy.set()
        threading.Thread(
            target=self._send, args=(bgr.copy(),), daemon=True, name="thumbnail"
        ).start()

    def _send(self, bgr: np.ndarray) -> None:
        try:
            height, width = bgr.shape[:2]
            size = (_WIDTH, max(1, round(height * _WIDTH / width)))
            small = cv2.resize(bgr, size, interpolation=cv2.INTER_AREA)
            ok, jpeg = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, _JPEG_QUALITY])
            if not ok:
                raise ValueError("JPEG encoding failed")
            upload_thumbnail(
                self._settings, self._room, jpeg.tobytes(), "image/jpeg", identity=self._identity
            )
            self._failing = False
        except Exception as exc:
            # Warn once per outage rather than every interval.
            if not self._failing:
                logger.warning("thumbnail upload failed", extra={"error": str(exc)})
            self._failing = True
        finally:
            self._busy.clear()
