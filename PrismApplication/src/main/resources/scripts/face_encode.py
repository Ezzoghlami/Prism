import sys, json, base64, os, tempfile
from deepface import DeepFace
import numpy as np

def main():
    path = None
    try:
        data = json.loads(sys.stdin.read())
        b64 = data.get("image", "")
        if "," in b64:
            b64 = b64.split(",")[1]
        b64 = b64.strip()
        missing = len(b64) % 4
        if missing:
            b64 += "=" * (4 - missing)

        img_data = base64.b64decode(b64)
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
        tmp.write(img_data)
        tmp.close()
        path = tmp.name

        print(f"path={path}, size={os.path.getsize(path)}", file=sys.stderr)
        sys.stderr.flush()

        embedding_obj = DeepFace.represent(
            img_path=path,
            model_name="Facenet",
            enforce_detection=False,
            align=True
        )
        embedding = embedding_obj[0]["embedding"]

        print(json.dumps({"embedding": embedding, "success": True}))

    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
    finally:
        if path:
            try: os.unlink(path)
            except: pass
    sys.stdout.flush()

if __name__ == "__main__":
    main()