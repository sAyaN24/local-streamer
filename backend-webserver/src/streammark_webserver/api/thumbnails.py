"""Latest preview image per room, held in memory only.

These can be images of patients, so nothing is written to disk or the database:
a restart, or the room ending, discards them. Assumes a single API process
(which is how streammark-api runs uvicorn).
"""

import time

MAX_BYTES = 512 * 1024
# Publishers upload every 10s by default; anything older than this is no longer
# "what's on air" and must not be shown as if it were.
MAX_AGE_SEC = 30.0

_SIGNATURES = {b"\xff\xd8\xff": "image/jpeg", b"\x89PNG\r\n\x1a\n": "image/png"}


def sniff_content_type(data: bytes) -> str | None:
    """Trusts the bytes, not the client's Content-Type header."""
    return next((kind for magic, kind in _SIGNATURES.items() if data.startswith(magic)), None)


class ThumbnailStore:
    def __init__(self) -> None:
        self._items: dict[str, tuple[bytes, str, float]] = {}

    def put(self, room_id: str, data: bytes, content_type: str) -> None:
        self._items[room_id] = (data, content_type, time.monotonic())

    def get(self, room_id: str) -> tuple[bytes, str] | None:
        item = self._items.get(room_id)
        if item is None:
            return None
        data, content_type, stored_at = item
        if time.monotonic() - stored_at > MAX_AGE_SEC:
            del self._items[room_id]
            return None
        return data, content_type

    def delete(self, room_id: str) -> None:
        self._items.pop(room_id, None)
