"""One Sarvam chat call, to check that the SDK and API key work."""
import os
import sys
from pathlib import Path

from sarvamai import SarvamAI

# Load .env without an extra package. A real environment variable wins.
env_file = Path(__file__).with_name(".env")
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8-sig").splitlines():
        name, sep, value = line.partition("=")
        if sep and not name.strip().startswith("#"):
            os.environ.setdefault(name.strip(), value.strip().strip("\"'"))

key = os.environ.get("SARVAM_API_KEY")
if not key:
    sys.exit("SARVAM_API_KEY is empty. Paste your key into .env, save it, and run this again.")

client = SarvamAI(api_subscription_key=key)
response = client.chat.completions_v2(
    model="sarvam-105b-conversations",
    messages=[{"role": "user", "content": "Say hello in Hindi and Tamil, in one short line."}],
)

sys.stdout.reconfigure(encoding="utf-8")  # so Indian scripts print on Windows
print(response.choices[0].message.content)
