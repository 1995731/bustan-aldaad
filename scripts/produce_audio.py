"""Estimate or generate reviewed ElevenLabs scripts; keep drafts outside the site."""

import argparse
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
MODEL = "eleven_multilingual_v2"
URL = "https://api.elevenlabs.io/v1/"
VOICES = {
    "rafiq": "0pDT8WvJXiBq0hxYB2Cp",
    "teacher": "qi4PkV9c01kb869Vh7Su",
    "narrator": "F2jHHIMyJTh1pdwoLzNQ",
}


def plan():
    legacy = json.loads((ROOT / "content/voice.json").read_text())
    extra = json.loads((ROOT / "content/new-voice.json").read_text())
    skip = {"map", "achievements", "certificate", "listening-story",
            "comprehension", "comprehension-correct", "comprehension-mastery", "comprehension-retry"}
    clips = {}
    for name, text in legacy.items():
        if name in skip:
            continue
        role = "rafiq" if name.endswith(("-correct", "-retry", "-mastery", "-encourage")) else "teacher"
        clips[name] = {"role": role, "text": text}
    clips.update(extra)
    return clips


def request(key, path, data=None):
    req = Request(URL + path, headers={"xi-api-key":key,"Content-Type":"application/json"},
                  data=json.dumps(data, ensure_ascii=False).encode() if data is not None else None)
    try:
        return urlopen(req, timeout=60)
    except HTTPError as error:
        raise SystemExit(f"ElevenLabs returned HTTP {error.code}: {path.split('?')[0]}") from None
    except URLError as error:
        raise SystemExit(f"ElevenLabs connection unavailable: {error.reason}") from None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["plan","quota","generate"])
    parser.add_argument("--output", type=Path)
    parser.add_argument("--max-credits", type=int)
    parser.add_argument("--include-listening", action="store_true",
                        help="Include the selected listening script in the production batch.")
    args = parser.parse_args()
    clips = plan()
    if args.include_listening:
        clips["listening-story"] = {
            "role": "narrator",
            "text": (ROOT / "content/listening.txt").read_text(encoding="utf-8").strip(),
        }
    if args.mode == "generate":
        if args.output is None or args.max_credits is None:
            parser.error("generate needs --output and --max-credits")
        if args.output.resolve().is_relative_to(ROOT):
            parser.error("use a staging directory outside the website")
        clips = {name:clip for name,clip in clips.items() if not (args.output / (name + ".mp3")).exists()}
    estimate = sum(len(clip["text"]) for clip in clips.values())
    print(f"{len(clips)} clips · {estimate} Unicode characters · {MODEL}",flush=True)
    if args.mode == "plan" or not clips:
        return
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        raise SystemExit("ELEVENLABS_API_KEY unavailable")
    with request(key,"user/subscription") as response:
        subscription = json.load(response)
    available = subscription["character_limit"] - subscription["character_count"]
    print(f"Available subscription credits: {available}",flush=True)
    if args.mode != "generate":
        return
    # Multilingual v2 uses a one-credit-per-character planning estimate.
    if estimate > min(available,args.max_credits):
        raise SystemExit("Estimate exceeds remaining or approved credits. No files generated.")
    args.output.mkdir(parents=True, exist_ok=True)
    for name,clip in clips.items():
        route = "text-to-speech/" + VOICES[clip["role"]] + "?output_format=mp3_44100_64"
        with request(key,route,{"text":clip["text"],"model_id":MODEL}) as response:
            audio = response.read()
            if not audio or not response.headers.get("Content-Type","").startswith("audio/"):
                raise SystemExit(f"Non-audio response for {name}; earlier clips are staged.")
        output = args.output / (name + ".mp3")
        temporary = output.with_suffix(".tmp")
        temporary.write_bytes(audio)
        temporary.replace(output)
        print(name,flush=True)


if __name__ == "__main__":
    main()
