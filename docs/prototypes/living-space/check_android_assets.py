"""Compare a clean Vite build with an APK or Gradle's merged assets, without installing it."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile


def check(source, expected):
    def read(name, limit):
        if isinstance(source, ZipFile):
            with source.open("assets/" + name) as stream:
                return stream.read(limit)
        with (source / name).open("rb") as stream:
            return stream.read(limit)

    config = json.loads(read("capacitor.config.json", 65536))
    if config.get("appId") != "com.pixinyu.app":
        raise ValueError("Not the expected Capacitor app")
    if config.get("server", {}).get("url"):
        raise ValueError("server.url overrides local assets")
    if "index.html" not in expected:
        raise ValueError("Missing reference index.html")
    # Capacitor hosts public/, not the legacy index at the assets root.
    # Ignore bridge files (e.g. cordova.js) absent from the Vite build.
    for name, body in expected.items():
        data = body.read_bytes() if isinstance(body, Path) else body
        try:
            actual = read("public/" + name, len(data) + 1)
        except (KeyError, FileNotFoundError) as exc:
            raise ValueError("Missing public/" + name) from exc
        if actual != data:
            raise ValueError("Mismatch: public/" + name)
    return len(expected)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dist", type=Path, help="clean reference build, not a live incremental dist")
    parser.add_argument("candidate", type=Path, help="APK file or mergeDebugAssets directory")
    args = parser.parse_args()
    files = {p.relative_to(args.dist).as_posix(): p for p in args.dist.rglob("*") if p.is_file()}
    if args.candidate.is_dir():
        count = check(args.candidate, files)
    else:
        with ZipFile(args.candidate) as archive:
            count = check(archive, files)
    print(f"Capacitor public/: {count} reference files match")
