#!/usr/bin/env python3
"""Bind every admitted German reading phrase to the bundled voice's phoneme IDs."""
import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

from piper import PiperVoice
from piper.config import PiperConfig

MODEL = "de_DE-thorsten-high.onnx"
CHECKSUMS = {
    MODEL: "9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1",
    MODEL + ".json": "6de734444e4c3f9e33b7ebe2746dbc19b71e85f613e79c65acf623200b99a76a",
}
CARD_SHA256 = "a49334fc36286c9d67f007605969a33f416cc4e35eb770c9c7f716d44711fc3a"
VOICE_REVISION = "9642c3d66c983be64ac78d7c95eaa30aee17f638"
VOICE_REPO = "https://huggingface.co/rhasspy/piper-voices"
VOICE_PATH = "de/de_DE/thorsten/high"
SOURCE = f"{VOICE_REPO}/blob/{VOICE_REVISION}/{VOICE_PATH}/MODEL_CARD"


def verify(directory, name, digest):
    with (directory / name).open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
            raise ValueError(f"Voice material has a different digest: {name}")


def prepare_model(directory, download):
    for name, digest in {**CHECKSUMS, "MODEL_CARD": CARD_SHA256}.items():
        target = directory / name
        if download and not target.exists():
            directory.mkdir(parents=True, exist_ok=True)
            url = f"{VOICE_REPO}/resolve/{VOICE_REVISION}/{VOICE_PATH}/{name}"
            with TemporaryDirectory(dir=directory) as temporary:
                file = Path(temporary) / name
                subprocess.run([
                    "curl", "--fail", "--location", "--silent", "--show-error", "--retry", "3",
                    "--connect-timeout", "15", "--max-time", "180", "--max-filesize", str(128 * 1024 * 1024),
                    "--output", str(file), url,
                ], check=True)
                verify(file.parent, name, digest)
                file.replace(target)
        verify(directory, name, digest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path, help="Verified Thorsten voice directory")
    parser.add_argument("output", type=Path)
    parser.add_argument("--download-voice", action="store_true", help="Fetch missing files from the pinned public voice revision")
    args = parser.parse_args()
    prepare_model(args.model, args.download_voice)
    config = PiperConfig.from_dict(json.loads((args.model / (MODEL + ".json")).read_text()))
    # Only the phonemizer is used at build time. Android opens the signed model for inference.
    voice = PiperVoice(session=None, config=config)
    phrases = json.loads(subprocess.check_output(
        ["node", str(Path(__file__).resolve().with_name("chapter-phrases.mjs"))]
    ))
    shards = defaultdict(dict)
    for key, text in phrases.items():
        ids = [voice.phonemes_to_ids(part) for part in voice.phonemize(text) if part]
        shards[key[:2]][key] = ids
    directory = args.output / "keys"
    directory.mkdir(parents=True, exist_ok=True)
    for prefix, members in sorted(shards.items()):
        (directory / f"{prefix}.json").write_text(json.dumps(members, separators=(",", ":")), encoding="utf-8")
    shutil.copyfile(args.model / MODEL, args.output / "thorsten.onnx")
    shutil.copyfile(args.model / "MODEL_CARD", args.output / "MODEL_CARD.txt")
    receipt = {"voice": "Thorsten (high)", "language": "de-DE", "synthetic": True,
               "modelSha256": CHECKSUMS[MODEL], "source": SOURCE, "keys": len(phrases),
               "sampleRate": config.sample_rate, "scales": [config.noise_scale, config.length_scale, config.noise_w_scale]}
    (args.output / "receipt.json").write_text(json.dumps(receipt, sort_keys=True), encoding="utf-8")
    print(f"{len(phrases)} German phrases; {len(shards)} on-device phoneme shards")


if __name__ == "__main__":
    main()
