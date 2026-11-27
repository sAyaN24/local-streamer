"""Uploads a room's preview image to the API (PUT /rooms/{room}/thumbnail).

Authenticated with the publisher's own LiveKit token: the API holds the same
LiveKit secret, so publishers need no extra credentials. Standard library only,
so any publisher script can use it.
"""

import urllib.request
from urllib.parse import quote

from streammark_shared.config import Settings
from streammark_shared.tokens import mint_publisher_token


def upload_thumbnail(
    settings: Settings, room: str, image: bytes, content_type: str, *, identity: str = "ingest"
) -> None:
    """Blocking. Raises OSError (including urllib's HTTPError/URLError) on failure."""
    url = f"{settings.thumbnail_api_url.rstrip('/')}/rooms/{quote(room, safe='')}/thumbnail"
    request = urllib.request.Request(
        url,
        data=image,
        method="PUT",
        headers={
            "Authorization": f"Bearer {mint_publisher_token(settings, room, identity)}",
            "Content-Type": content_type,
        },
    )
    with urllib.request.urlopen(request, timeout=5):
        pass
