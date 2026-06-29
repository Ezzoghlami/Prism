import sys, json
import numpy as np

def cosine_similarity(a, b):
    a, b = np.array(a), np.array(b)
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))

def main():
    try:
        data = json.loads(sys.stdin.read())
        emb1 = data.get("embedding1")
        emb2 = data.get("embedding2")

        if not emb1 or not emb2:
            raise ValueError("Embeddings manquants")

        sim = cosine_similarity(emb1, emb2)
        similarity_pct = round(sim * 100, 2)
        verified = similarity_pct >= 70.0  # seuil Facenet embeddings

        print(json.dumps({
            "verified": verified,
            "similarity": similarity_pct
        }))
    except Exception as e:
        print(json.dumps({"verified": False, "similarity": 0.0, "error": str(e)}))
    sys.stdout.flush()

if __name__ == "__main__":
    main()