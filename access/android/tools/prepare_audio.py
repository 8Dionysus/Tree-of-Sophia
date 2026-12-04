#!/usr/bin/env python3
"""Bind every admitted German reading phrase to the bundled voice's phoneme IDs."""
import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

from piper import PiperVoice
from piper.config import PiperConfig

MODEL = "de_DE-thorsten-high.onnx"
CHECKSUMS = {
    MODEL: "9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1",
    MODEL + ".json": "6de734444e4c3f9e33b7ebe2746dbc19b71e85f613e79c65acf623200b99a76a",
}
CARD_SHA256 = "a49334fc36286c9d67f007605969a33f416cc4e35eb770c9c7f716d44711fc3a"
SOURCE = "https://huggingface.co/rhasspy/piper-voices/blob/9642c3d66c983be64ac78d7c95eaa30aee17f638/de/de_DE/thorsten/high/MODEL_CARD"


def verify(directory, name, digest):
    with (directory / name).open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
            raise ValueError(f"Voice material has a different digest: {name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path, help="Verified Thorsten voice directory")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    for name, digest in CHECKSUMS.items():
        verify(args.model, name, digest)
    verify(args.model, "MODEL_CARD", CARD_SHA256)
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
