"""Shared integrity checks for the public corpus rebuild and snapshot retention."""
import hashlib
from pathlib import Path, PurePosixPath


HEX = set("0123456789abcdef")


def sha256(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def safe_relative(value: str) -> Path:
    if not isinstance(value, str) or not value or "\\" in value:
        raise ValueError(f"invalid relative path: {value!r}")
    if any(part in ("", ".", "..") for part in value.split("/")):
        raise ValueError(f"unsafe relative path: {value!r}")
    path = PurePosixPath(value)
    if path.is_absolute() or not path.parts:
        raise ValueError(f"unsafe relative path: {value!r}")
    return Path(*path.parts)


def read_regular(root: Path, relative: str | Path) -> bytes:
    rel = safe_relative(relative) if isinstance(relative, str) else relative
    path = root / rel
    cursor = root
    for part in rel.parts:
        cursor = cursor / part
        if cursor.is_symlink():
            raise ValueError(f"symlink refused: {rel.as_posix()}")
    resolved = path.resolve(strict=True)
    if not resolved.is_relative_to(root) or not resolved.is_file():
        raise ValueError(f"non-regular or escaping input: {rel.as_posix()}")
    return resolved.read_bytes()


def require_digest(raw: bytes, expected: str, label: str, size: int | None = None) -> None:
    if not isinstance(expected, str) or len(expected) != 64 or any(c not in HEX for c in expected):
        raise ValueError(f"invalid SHA-256 for {label}")
    if sha256(raw) != expected or (size is not None and len(raw) != size):
        raise ValueError(f"digest or byte count mismatch for {label}")


def output_path(path: Path, inputs: tuple[Path, ...], label: str) -> Path:
    candidate = path.absolute()
    parent = candidate.parent.resolve(strict=True)
    candidate = parent / candidate.name
    if candidate.exists() or candidate.is_symlink():
        raise ValueError(f"{label} must be fresh: {candidate}")
    for input_root in inputs:
        if candidate.is_relative_to(input_root) or input_root.is_relative_to(candidate):
            raise ValueError(f"{label} must be outside input snapshots: {candidate}")
    return candidate
