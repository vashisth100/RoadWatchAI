"""
RoadWatch AI — Detection Microservice
Runs on http://localhost:8000
POST /detect  → Returns bounding boxes, labels, severity, confidence
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random, os, time

app = FastAPI(title="RoadWatch Detection Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── SCHEMAS ──────────────────────────────────────────────────────────────────
class DetectRequest(BaseModel):
    image_path: str

class Detection(BaseModel):
    label:      str   # "pothole" | "crack"
    confidence: float
    bbox:       list  # [x1, y1, x2, y2]
    severity:   str   # "low" | "medium" | "high"

class DetectResponse(BaseModel):
    detections: list
    severity:   str
    confidence: float
    risk_score: int
    model:      str
    latency_ms: int

# ─── RISK SCORING ─────────────────────────────────────────────────────────────
def compute_risk(severity: str, n_detections: int) -> int:
    base = {"low": 20, "medium": 55, "high": 88}.get(severity, 50)
    freq_bonus = min(n_detections * 5, 12)
    return min(100, max(0, base + freq_bonus + random.randint(-3, 3)))

# ─── REAL YOLO (optional) ─────────────────────────────────────────────────────
def try_real_detection(image_path: str):
    """
    Uncomment to use real YOLOv8:
    
    from ultralytics import YOLO
    model = YOLO("yolov8n.pt")   # or your fine-tuned model weights
    results = model(image_path)
    detections = []
    for box in results[0].boxes:
        x1, y1, x2, y2 = box.xyxy[0].tolist()
        conf = float(box.conf)
        cls  = int(box.cls)
        label = "pothole" if cls == 0 else "crack"
        sev = "high" if conf > 0.85 else "medium" if conf > 0.65 else "low"
        detections.append({"label":label,"confidence":round(conf,3),
                            "bbox":[int(x1),int(y1),int(x2),int(y2)],"severity":sev})
    return detections
    """
    return None  # returns None → falls through to mock

# ─── MOCK DETECTION ───────────────────────────────────────────────────────────
def mock_detection(image_path: str) -> list:
    """Realistic mock for demo/hackathon use."""
    detections = []
    n = random.choices([1, 2, 3], weights=[0.5, 0.35, 0.15])[0]
    for i in range(n):
        label  = random.choices(["pothole", "crack"], weights=[0.6, 0.4])[0]
        conf   = round(random.uniform(0.68, 0.97), 3)
        sev    = "high" if conf > 0.85 else "medium" if conf > 0.72 else "low"
        w      = random.randint(80, 200)
        h      = random.randint(50, 140)
        x1     = random.randint(10, 300)
        y1     = random.randint(10, 200)
        detections.append({
            "label":      label,
            "confidence": conf,
            "bbox":       [x1, y1, x1+w, y1+h],
            "severity":   sev,
        })
    return detections

# ─── ENDPOINTS ────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "model": "YOLOv8-mock"}

@app.post("/detect", response_model=DetectResponse)
def detect(req: DetectRequest):
    t0 = time.time()

    if not os.path.exists(req.image_path):
        raise HTTPException(status_code=404, detail=f"Image not found: {req.image_path}")

    # Try real YOLO first, fall back to mock
    detections = try_real_detection(req.image_path) or mock_detection(req.image_path)

    if not detections:
        detections = mock_detection(req.image_path)

    # Overall severity = worst detection
    sev_order = {"low": 0, "medium": 1, "high": 2}
    overall_sev = max(detections, key=lambda d: sev_order.get(d["severity"], 0))["severity"]
    avg_conf    = round(sum(d["confidence"] for d in detections) / len(detections), 3)
    risk        = compute_risk(overall_sev, len(detections))
    latency_ms  = int((time.time() - t0) * 1000)

    return DetectResponse(
        detections=detections,
        severity=overall_sev,
        confidence=avg_conf,
        risk_score=risk,
        model="YOLOv8n-mock",
        latency_ms=latency_ms,
    )

# ─── RUN ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
