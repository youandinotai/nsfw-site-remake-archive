# civitai-download.py
import argparse, json, os, sys, urllib.request

LORA_ROOT = r"D:\Comfy-Desktop\ComfyUI-Shared\models\loras"
CARDS_PATH = r"C:\Users\joshl\remakes\selira-ai\site\data\grindroid-display-cards.json"

def fetch_model(mid):
    url = "https://civitai.red/api/v1/models/" + str(mid)
    req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())

def download(url, dest):
    req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=300) as r, open(dest, "wb") as f:
        total = int(r.headers.get("Content-Length", 0))
        done = 0
        while True:
            chunk = r.read(1024*1024)
            if not chunk: break
            f.write(chunk); done += len(chunk)
            if total: sys.stdout.write(f"\r  {done/1048576:.1f}/{total/1048576:.1f} MB"); sys.stdout.flush()
    print()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model-id", type=int, required=True)
    ap.add_argument("--version-index", type=int, default=0)
    ap.add_argument("--file-index", type=int, default=0)
    ap.add_argument("--trigger", default="")
    args = ap.parse_args()

    m = fetch_model(args.model_id)
    v = m["modelVersions"][args.version_index]
    f = v["files"][args.file_index]
    fname = f["name"]
    dest = os.path.join(LORA_ROOT, fname)
    print("Model:", repr(m["name"]))
    print("Version:", v["name"], v["id"])
    print("File:", fname, f.get("sizeKB"), "KB")
    if os.path.exists(dest):
        print("Already downloaded:", dest)
    else:
        print("Downloading to", dest)
        download(f["downloadUrl"], dest)
    print("SAVED:", dest)

    # Register as character card
    try:
        cards = json.load(open(CARDS_PATH, encoding="utf-8"))
    except Exception:
        cards = {"cards": []}
    if "cards" not in cards: cards["cards"] = []
    card = {
        "id": "lora_" + str(m["id"]) + "_" + str(v["id"]),
        "name": m["name"],
        "type": "lora",
        "baseModel": m.get("baseModel") or "SDXL",
        "loraFile": fname,
        "triggerWords": (v.get("trainedWords") or []),
        "nsfw": True,
        "source": "civitai",
        "modelId": m["id"],
        "versionId": v["id"],
        "downloadUrl": f["downloadUrl"],
    }
    # avoid dup
    cards["cards"] = [c for c in cards["cards"] if c.get("id") != card["id"]]
    cards["cards"].append(card)
    os.makedirs(os.path.dirname(CARDS_PATH), exist_ok=True)
    with open(CARDS_PATH, "w", encoding="utf-8") as fh:
        json.dump(cards, fh, indent=2, ensure_ascii=False)
    print("REGISTERED CARD:", card["id"])
    print("TRIGGER WORDS:", card["triggerWords"])

if __name__ == "__main__":
    main()
