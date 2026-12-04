#!/usr/bin/env python3
"""Package the admitted IIIF images as full-resolution, local Deep Zoom pyramids."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from PIL import Image, ImageCms

TILE = 1024
BLOCK = 4 * TILE
PREVIEW_SIZES = json.loads((Path(__file__).resolve().parents[2] / "shared/iiif-preview-sizes.json").read_text())
PUBLIC_DOMAIN = "https://creativecommons.org/publicdomain/mark/1.0/"
RETRYABLE = {408, 429, 500, 502, 503, 504}


def service_path(url, hosts):
    service = urlsplit(url)
    if (service.scheme != "https" or service.netloc not in hosts
            or not re.fullmatch(r"(?:/[A-Za-z0-9_-]+)+", service.path)
            or service.query or service.fragment):
        raise ValueError(f"Unsupported IIIF service: {url}")
    return service.netloc + service.path


def read_remote(url, hosts, limit):
    class SameProvider(HTTPRedirectHandler):
        def redirect_request(self, request, response, code, message, headers, redirect):
            original, target = urlsplit(request.full_url), urlsplit(redirect)
            if target.scheme != "https" or target.netloc != original.netloc:
                raise ValueError(f"Unexpected IIIF redirect: {redirect}")
            return super().redirect_request(request, response, code, message, headers, redirect)

    if urlsplit(url).netloc not in hosts:
        raise ValueError(url)
    for attempt in range(3):
        try:
            request = Request(url, headers={"User-Agent": "Tree-of-Sophia-Android-packager/1.0"})
            with build_opener(SameProvider()).open(request, timeout=45) as response:
                data = response.read(limit + 1)
            if len(data) > limit:
                raise ValueError(f"IIIF response exceeds its size budget: {url}")
            return data
        except (HTTPError, URLError, TimeoutError) as error:
            if attempt == 2 or isinstance(error, HTTPError) and error.code not in RETRYABLE:
                raise
            time.sleep(2 ** attempt)


def tile_path(root, x, y):
    return root / f"{x}_{y}.webp"


def webp(image, path):
    image.convert("RGB").save(path, "WEBP", quality=92, method=2)


def ceil_div(value, divisor):
    return (value + divisor - 1) // divisor


def pack_image(entry, hosts, store):
    service, image_api, width, height = entry
    relative = service_path(service, hosts)
    destination = store / relative
    receipt_path = destination / "receipt.json"
    if receipt_path.is_file():
        receipt = json.loads(receipt_path.read_text())
        if (receipt["service"], receipt["api"], *receipt["dimensions"]) == entry and all(
            (destination / file).is_file() and (destination / file).stat().st_size == size
            for file, size in receipt["members"].items()
        ):
            return receipt
        raise ValueError(f"Existing media cache differs: {destination}")

    print(f"{relative} {width} × {height}", flush=True)
    info = read_remote(service + "/info.json", hosts, 1024 * 1024)
    description = json.loads(info)
    if (description["width"], description["height"]) != (width, height):
        raise ValueError(f"IIIF dimensions changed: {service}")
    max_area = description.get("maxArea", BLOCK**2)
    block = min(BLOCK, max(TILE, int(max_area**0.5) // TILE * TILE))
    block = min(block, description.get("maxWidth", block) // TILE * TILE,
                description.get("maxHeight", block) // TILE * TILE)
    if block < TILE:
        raise ValueError(f"IIIF service cannot supply a full-detail tile: {service}")

    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".pack-", dir=destination.parent) as temporary:
        directory = Path(temporary) / "image"
        directory.mkdir()
        level = (max(width, height) - 1).bit_length()
        levels = directory / "image_files"
        top = levels / str(level)
        top.mkdir(parents=True)
        sources = {}
        for y in range(0, height, block):
            for x in range(0, width, block):
                w, h = min(block, width - x), min(block, height - y)
                url = f"{service}/{x},{y},{w},{h}/{w},/0/default.jpg"
                data = read_remote(url, hosts, 48 * 1024 * 1024)
                sources[url] = hashlib.sha256(data).hexdigest()
                with Image.open(BytesIO(data)) as image:
                    if image.size != (w, h):
                        raise ValueError(f"IIIF did not return full detail: {url}: {image.size}")
                    if profile := image.info.get("icc_profile"):
                        image = ImageCms.profileToProfile(image, BytesIO(profile), ImageCms.createProfile("sRGB"), outputMode="RGB")
                    for dy in range(0, h, TILE):
                        for dx in range(0, w, TILE):
                            piece = image.crop((dx, dy, min(dx + TILE, w), min(dy + TILE, h)))
                            webp(piece, tile_path(top, (x + dx) // TILE, (y + dy) // TILE))

        for number in range(level - 1, -1, -1):
            previous, current = levels / str(number + 1), levels / str(number)
            current.mkdir()
            w, h = ceil_div(width, 1 << (level - number - 1)), ceil_div(height, 1 << (level - number - 1))
            for y in range(ceil_div(h, 2 * TILE)):
                for x in range(ceil_div(w, 2 * TILE)):
                    size = (min(2 * TILE, w - 2 * TILE * x), min(2 * TILE, h - 2 * TILE * y))
                    patch = Image.new("RGB", size)
                    for dy in range(ceil_div(size[1], TILE)):
                        for dx in range(ceil_div(size[0], TILE)):
                            with Image.open(tile_path(previous, 2 * x + dx, 2 * y + dy)) as tile:
                                patch.paste(tile, (dx * TILE, dy * TILE))
                    reduced = patch.resize(tuple(ceil_div(v, 2) for v in size), Image.Resampling.LANCZOS)
                    webp(reduced, tile_path(current, x, y))
        preview_level = min(level, TILE.bit_length() - 1)
        with Image.open(tile_path(levels / str(preview_level), 0, 0)) as preview:
            for box in PREVIEW_SIZES:
                picture = preview.copy()
                picture.thumbnail((box, box), Image.Resampling.LANCZOS)
                picture.save(directory / f"preview-{box}.webp", "WEBP", quality=92)

        (directory / "image.dzi").write_text(
            f'<Image xmlns="http://schemas.microsoft.com/deepzoom/2008" '
            f'TileSize="{TILE}" Overlap="0" Format="webp"><Size Width="{width}" Height="{height}"/></Image>\n',
            encoding="utf-8",
        )
        members = {str(file.relative_to(directory)): file.stat().st_size
                   for file in sorted(directory.rglob("*")) if file.is_file()}
        receipt = {"service": service, "api": image_api, "dimensions": [width, height],
                   "infoSha256": hashlib.sha256(info).hexdigest(), "sources": sources, "members": members}
        (directory / "receipt.json").write_text(json.dumps(receipt, ensure_ascii=False, sort_keys=True),
                                                 encoding="utf-8")
        directory.rename(destination)
    return receipt


def media_entries(repo, hosts):
    entries = {}
    for file in sorted((repo / "bonsai").glob("*/media.json")):
        for item in json.loads(file.read_text())["images"].values():
            if item["api"] == "file":
                continue
            rights = item["rights"]
            service = item["service"]
            service_path(service, hosts)
            if not (rights.get("statement") == PUBLIC_DOMAIN or (
                urlsplit(service).netloc == "api.nga.gov" and rights.get("field") == "openaccess"
                and rights.get("value") == "1"
            )):
                raise ValueError(f"No redistribution basis in the public media entry: {service}")
            entry = (service, item["api"], item["width"], item["height"])
            if service in entries and entries[service] != entry:
                raise ValueError(f"Conflicting declarations of IIIF service: {service}")
            entries[service] = entry
    return list(entries.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--jobs", type=int, default=4)
    args = parser.parse_args()
    repo = Path(__file__).resolve().parents[3]
    hosts = re.findall(r"^  '([^']+)'", (repo / "bonsai/lib/media-hosts.mjs").read_text(), re.M)
    entries = media_entries(repo, hosts)
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        receipts = list(pool.map(lambda entry: pack_image(entry, hosts, args.output), entries))
    files = sum(len(receipt["members"]) for receipt in receipts)
    total = sum(sum(receipt["members"].values()) for receipt in receipts)
    print(f"{len(receipts)} IIIF images, {files} files, {total:,} bytes")


if __name__ == "__main__":
    main()
