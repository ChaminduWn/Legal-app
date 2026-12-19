"""Downloadable PostgreSQL backups with the immutable source files they reference."""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
import shutil
import zipfile
from pathlib import Path, PurePosixPath
from urllib.parse import parse_qs, unquote, urlparse

from app.config import Settings

ARCHIVE_VERSION = 1


def _postgres_utility(name: str) -> str:
    """Prefer a PostgreSQL 17 client when the server is PostgreSQL 17."""
    configured = os.environ.get(f"NEETHI_{name.upper()}_PATH")
    candidates = [configured] if configured else []
    if os.name == "nt":
        candidates += [fr"C:\Program Files\PostgreSQL\17\bin\{name}.exe", fr"C:\Program Files\PostgreSQL\16\bin\{name}.exe"]
    found = shutil.which(name)
    if found:
        candidates.append(found)
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return candidate
    return name


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _postgres_env(settings: Settings) -> dict[str, str]:
    if not settings.database_url:
        raise RuntimeError("Backups require PostgreSQL DATABASE_URL.")
    url = urlparse(settings.database_url)
    if url.scheme not in {"postgres", "postgresql"}:
        raise RuntimeError("Backups require PostgreSQL DATABASE_URL.")
    query = parse_qs(url.query)
    env = os.environ.copy()
    values = {
        "PGHOST": unquote(url.hostname or ""),
        "PGPORT": str(url.port or 5432),
        "PGUSER": unquote(url.username or ""),
        "PGPASSWORD": unquote(url.password or ""),
        "PGDATABASE": unquote(url.path.lstrip("/")),
    }
    for key in ("sslmode", "sslrootcert", "sslcert", "sslkey", "gssencmode", "connect_timeout"):
        if query.get(key):
            values[{"sslmode":"PGSSLMODE", "sslrootcert":"PGSSLROOTCERT", "sslcert":"PGSSLCERT", "sslkey":"PGSSLKEY", "gssencmode":"PGGSSENCMODE", "connect_timeout":"PGCONNECT_TIMEOUT"}[key]] = query[key][0]
    env.update(values)
    return env


def _run(command: list[str], env: dict[str, str]) -> None:
    try:
        result = subprocess.run(command, env=env, capture_output=True, text=True, timeout=3600)
    except FileNotFoundError as exc:
        raise RuntimeError(f"PostgreSQL utility {command[0]} is not installed on this server.") from exc
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(f"{command[0]} timed out.") from exc
    if result.returncode:
        detail = (result.stderr or result.stdout or "PostgreSQL operation failed.")[-2000:]
        raise RuntimeError(detail)


def create_backup(settings: Settings, output: Path) -> None:
    env = _postgres_env(settings)
    storage = settings.legal_ai_storage_root.resolve()
    if not storage.is_dir():
        raise RuntimeError(f"Source file storage directory does not exist: {storage}")
    with tempfile.TemporaryDirectory(prefix="legal-app-backup-") as temp:
        dump = Path(temp) / "database.dump"
        _run([_postgres_utility("pg_dump"), "--format=custom", "--no-owner", "--no-privileges", "--file", str(dump)], env)
        files: list[dict[str, object]] = []
        with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_STORED, allowZip64=True) as archive:
            archive.write(dump, "database.dump")
            for source in storage.rglob("*"):
                if source.is_symlink():
                    raise RuntimeError("Source storage contains a symbolic link; refusing an incomplete backup.")
                if not source.is_file():
                    continue
                resolved = source.resolve()
                if not resolved.is_relative_to(storage):
                    raise RuntimeError("Source storage contains a file outside the configured storage directory.")
                relative = source.relative_to(storage).as_posix()
                digest = hashlib.sha256()
                with source.open("rb") as stream:
                    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                        digest.update(chunk)
                archive.write(source, f"storage/{relative}")
                files.append({"path": relative, "sha256": digest.hexdigest(), "size": source.stat().st_size})
            manifest = {"format": "neethi-postgresql-backup", "version": ARCHIVE_VERSION, "storage_files": files}
            archive.writestr("manifest.json", json.dumps(manifest, separators=(",", ":")))


def _validate_archive(archive: zipfile.ZipFile, stage: Path) -> list[Path]:
    try:
        manifest = json.loads(archive.read("manifest.json"))
    except (KeyError, json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise RuntimeError("This file is not a valid application backup.") from exc
    if manifest.get("format") != "neethi-postgresql-backup" or manifest.get("version") != ARCHIVE_VERSION:
        raise RuntimeError("This backup was created by an unsupported format version.")
    listed_names = archive.namelist()
    names = set(listed_names)
    if len(names) != len(listed_names):
        raise RuntimeError("The backup contains duplicate ZIP entries.")
    if "database.dump" not in names:
        raise RuntimeError("The backup does not include its PostgreSQL database dump.")
    dump_info = archive.getinfo("database.dump")
    if dump_info.file_size > shutil.disk_usage(stage).free:
        raise RuntimeError("There is not enough disk space to stage the database backup.")
    storage_files = manifest.get("storage_files")
    if not isinstance(storage_files, list):
        raise RuntimeError("The backup manifest is invalid.")
    verified: list[Path] = []
    total = dump_info.file_size
    seen: set[str] = set()
    for item in storage_files:
        rel = item.get("path") if isinstance(item, dict) else None
        if not isinstance(rel, str):
            raise RuntimeError("The backup manifest contains an invalid storage path.")
        posix = PurePosixPath(rel)
        if (posix.is_absolute() or ".." in posix.parts or len(posix.parts) != 2
                or "\\" in rel or rel in seen
                or not re.fullmatch(r"[0-9a-f]{2}/[0-9a-f]{64}\.(?:pdf|jpg|jpeg|png|webp)", rel)):
            raise RuntimeError("The backup contains an unsafe or duplicate storage path.")
        seen.add(rel)
        name = f"storage/{rel}"
        if name not in names:
            raise RuntimeError("A source file listed in the backup is missing.")
        info = archive.getinfo(name)
        total += info.file_size
        if total > shutil.disk_usage(stage).free:
            raise RuntimeError("There is not enough disk space to stage this backup.")
        target = stage.joinpath(*posix.parts).resolve()
        if not target.is_relative_to(stage.resolve()):
            raise RuntimeError("The backup contains an unsafe storage path.")
        target.parent.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256()
        with archive.open(name) as source, target.open("wb") as destination:
            for chunk in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(chunk)
                destination.write(chunk)
        if digest.hexdigest() != item.get("sha256") or target.stat().st_size != item.get("size"):
            raise RuntimeError("A source file in the backup failed its integrity check.")
        verified.append(target)
    dump_path = stage / "database.dump"
    with archive.open("database.dump") as source, dump_path.open("wb") as destination:
        shutil.copyfileobj(source, destination)
    if set(names) != {"manifest.json", "database.dump", *(f"storage/{x}" for x in seen)}:
        raise RuntimeError("The backup contains unexpected files.")
    return verified


def restore_backup(settings: Settings, uploaded: Path) -> int:
    env = _postgres_env(settings)
    storage = settings.legal_ai_storage_root.resolve()
    storage.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="legal-app-restore-") as temp:
        stage = Path(temp)
        try:
            with zipfile.ZipFile(uploaded) as archive:
                files = _validate_archive(archive, stage)
        except zipfile.BadZipFile as exc:
            raise RuntimeError("The uploaded file is not a valid ZIP backup.") from exc
        # Restore original files first. A failed database restore can leave only harmless,
        # content-addressed orphan files; the database itself is restored atomically.
        for source in files:
            relative = source.relative_to(stage)
            target = storage / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.resolve().is_relative_to(storage):
                raise RuntimeError("The configured storage directory contains an unsafe symbolic link.")
            expected = _sha256(source)
            if target.is_file() and _sha256(target) == expected:
                continue
            handle, temporary_name = tempfile.mkstemp(dir=target.parent, prefix=".restore-")
            os.close(handle)
            temporary = Path(temporary_name)
            try:
                shutil.copy2(source, temporary)
                os.replace(temporary, target)
            finally:
                temporary.unlink(missing_ok=True)
        _run([_postgres_utility("pg_restore"), "--clean", "--if-exists", "--no-owner", "--no-privileges", "--exit-on-error", "--single-transaction", "--dbname", env["PGDATABASE"], str(stage / "database.dump")], env)
        return len(files)
