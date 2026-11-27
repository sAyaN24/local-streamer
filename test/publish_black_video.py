#!/usr/bin/env python3
"""Publish a color-bar or solid-color video track into a LiveKit room, for testing without a capture card.

Setup (from the repo root):
    python3 -m venv .venv && source .venv/bin/activate
    pip install -e shared livekit==1.1.13

Usage:
    python test/publish_black_video.py --room demo-room            # color bars
    python test/publish_black_video.py --color "#ff8800"           # solid color (quote the #)
    python test/publish_black_video.py --color 000000              # solid black
    python test/publish_black_video.py --url ws://localhost:7880 --duration 30

LiveKit URL and credentials come from infra/.env (environment variables override it).
Stop with Ctrl+C.
"""

import argparse
import asyncio
import signal
import string
import struct
import zlib
from pathlib import Path

from livekit import rtc

from streammark_shared.config import Settings
from streammark_shared.thumbnail import upload_thumbnail
from streammark_shared.tokens import mint_publisher_token

ENV_FILE = Path(__file__).resolve().parent.parent / "infra" / ".env"

# Vertical bands, left to right (RGB).
BAR_COLORS = [
    (255, 255, 255),  # white
    (255, 255, 0),  # yellow
    (0, 255, 255),  # cyan
    (0, 255, 0),  # green
    (255, 0, 255),  # magenta
    (255, 0, 0),  # red
    (0, 0, 255),  # blue
    (0, 0, 0),  # black
]


def hex_color(value: str) -> tuple[int, int, int]:
    """Parse RRGGBB or RGB, with or without a leading '#'."""
    digits = value.removeprefix("#")
    if len(digits) == 3:
        digits = "".join(c * 2 for c in digits)
    if len(digits) != 6 or any(c not in string.hexdigits for c in digits):
        raise argparse.ArgumentTypeError(f"invalid hex color: {value!r} (expected e.g. ff8800)")
    return tuple(bytes.fromhex(digits))


def solid_color(width: int, height: int, rgb: tuple[int, int, int]) -> bytearray:
    """RGBA pixels of a single color with opaque alpha."""
    return bytearray(bytes((*rgb, 255)) * (width * height))


def color_bars(width: int, height: int) -> bytearray:
    """RGBA pixels for equal-width vertical bands with opaque alpha."""
    row = b"".join(bytes((*BAR_COLORS[x * len(BAR_COLORS) // width], 255)) for x in range(width))
    return bytearray(row * height)


def png_thumbnail(rgba: bytes, width: int, height: int, out_width: int = 640) -> bytes:
    """Nearest-neighbour downscale encoded as PNG, using only the standard library."""
    out_width = min(out_width, width)
    out_height = max(1, height * out_width // width)
    rows = bytearray()
    for y in range(out_height):
        row_start = (y * height // out_height) * width * 4
        rows.append(0)  # PNG filter type: none
        for x in range(out_width):
            i = row_start + (x * width // out_width) * 4
            rows += rgba[i : i + 3]

    def chunk(kind: bytes, data: bytes) -> bytes:
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))

    header = struct.pack(">IIBBBBB", out_width, out_height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(bytes(rows)))
        + chunk(b"IEND", b"")
    )


async def send_thumbnails(settings: Settings, room: str, identity: str, image: bytes) -> None:
    """Keeps the room's preview on the Rooms page fresh while publishing."""
    reported = False
    while settings.thumbnail_api_url:
        try:
            await asyncio.to_thread(
                upload_thumbnail, settings, room, image, "image/png", identity=identity
            )
            reported = False
        except OSError as exc:
            if not reported:
                print(f"Thumbnail upload failed (video is unaffected): {exc}", flush=True)
            reported = True
        await asyncio.sleep(settings.thumbnail_interval_sec)


def parse_args(settings: Settings) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Publish test video to a LiveKit room.")
    parser.add_argument("--url", default=settings.livekit_url, help="default: %(default)s")
    parser.add_argument("--room", default=settings.default_room_name, help="default: %(default)s")
    parser.add_argument("--identity", default="ingest", help="default: %(default)s")
    parser.add_argument(
        "--color",
        type=hex_color,
        help="solid color as hex, e.g. ff8800 or '#f80' (default: color bars)",
    )
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--duration", type=float, help="seconds to publish (default: until Ctrl+C)")
    return parser.parse_args()


async def main() -> None:
    settings = Settings(_env_file=ENV_FILE)
    args = parse_args(settings)

    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, stop.set)
    if args.duration:
        loop.call_later(args.duration, stop.set)

    room = rtc.Room()
    room.on("disconnected", lambda *_: stop.set())
    token = mint_publisher_token(settings, args.room, args.identity)
    await room.connect(args.url, token, options=rtc.RoomOptions(auto_subscribe=False))

    source = rtc.VideoSource(args.width, args.height)
    thumbnail_task = None
    try:
        track = rtc.LocalVideoTrack.create_video_track("test-video", source)
        await room.local_participant.publish_track(
            track,
            rtc.TrackPublishOptions(source=rtc.TrackSource.SOURCE_CAMERA, simulcast=False),
        )
        content = "#" + bytes(args.color).hex() if args.color else "color bars"
        print(
            f"Publishing {args.width}x{args.height}@{args.fps} {content} "
            f"to room '{args.room}' at {args.url}",
            flush=True,
        )

        # The same frame is re-sent every tick.
        pixels = (
            solid_color(args.width, args.height, args.color)
            if args.color
            else color_bars(args.width, args.height)
        )
        frame = rtc.VideoFrame(args.width, args.height, rtc.VideoBufferType.RGBA, pixels)
        thumbnail = png_thumbnail(bytes(pixels), args.width, args.height)
        thumbnail_task = asyncio.create_task(
            send_thumbnails(settings, args.room, args.identity, thumbnail)
        )
        while not stop.is_set():
            source.capture_frame(frame)
            await asyncio.sleep(1 / args.fps)
    finally:
        if thumbnail_task:
            thumbnail_task.cancel()
        # Release the native source before the interpreter exits.
        await room.disconnect()
        await source.aclose()
        print("Disconnected")


if __name__ == "__main__":
    asyncio.run(main())
