from fastapi import FastAPI, UploadFile, File, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse

import cv2 as cv
import numpy as np

# Import the ops package, which registers all operations
from ops import get_operation
from ops.scanner import detect_document_corners, warp_document
import json

def downscale_image(img, max_dim=1920):
    h, w = img.shape[:2]
    if max(h, w) > max_dim:
        scale = max_dim / max(h, w)
        new_w, new_h = int(w * scale), int(h * scale)
        return cv.resize(img, (new_w, new_h), interpolation=cv.INTER_AREA)
    return img

app = FastAPI(
    title="SeeIT Vision API",
    description="Computer vision image processing API by SeeIT.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://seeit-iota.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "name": "SeeIT Vision API",
        "status": "running",
    }

@app.get("/api/health")
def health():
    return {
        "status": "healthy",
    }

@app.get("/api/operations")
def get_operations():
    # We could dynamically return registered operations here
    from ops.registry import operations_registry
    return {
        "operations": list(operations_registry.keys())
    }

@app.post("/api/process")
async def process_image(request: Request):
    form_data = await request.form()
    
    image = form_data.get("image")
    operation = form_data.get("operation")
    
    if not image or not operation:
        return Response(content=b"Missing image or operation.", status_code=400)
    
    # Extract params dynamically
    params = {}
    for key, value in form_data.items():
        if key not in ["image", "operation"]:
            try:
                if '.' in value:
                    params[key] = float(value)
                else:
                    params[key] = int(value)
            except (ValueError, TypeError):
                params[key] = value

    data = await image.read()

    if not data:
        return Response(content=b"Empty image.", status_code=400)

    image_array = np.frombuffer(data, dtype=np.uint8)
    bgr_img = cv.imdecode(image_array, cv.IMREAD_COLOR)

    if bgr_img is None:
        return Response(content=b"Invalid image.", status_code=400)
        
    bgr_img = downscale_image(bgr_img)

    op_func = get_operation(operation)
    if not op_func:
        return Response(content=f"Unknown operation: {operation}".encode(), status_code=400)
    
    try:
        result, info = op_func(bgr_img, params)
    except Exception as e:
        return Response(content=f"Error executing operation: {str(e)}".encode(), status_code=500)

    success, encoded = cv.imencode(".jpg", result, [cv.IMWRITE_JPEG_QUALITY, 90])

    if not success:
        return Response(content=b"Failed to encode result.", status_code=500)

    headers = {}
    if info:
        headers["X-CV-Info"] = info

    return Response(
        content=encoded.tobytes(),
        media_type="image/jpeg",
        headers=headers,
    )

@app.post("/api/info")
async def image_info(request: Request):
    form_data = await request.form()
    image = form_data.get("image")
    if not image:
        return JSONResponse({"error": "Missing image"}, status_code=400)

    data = await image.read()
    arr = np.frombuffer(data, dtype=np.uint8)
    img = cv.imdecode(arr, cv.IMREAD_COLOR)
    if img is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)

    h, w = img.shape[:2]
    channels = img.shape[2] if img.ndim == 3 else 1
    dtype = str(img.dtype)

    gray = cv.cvtColor(img, cv.COLOR_BGR2GRAY) if channels > 1 else img
    mean_val, std_val = cv.meanStdDev(gray)
    brightness = round(float(mean_val[0][0]), 1)
    contrast   = round(float(std_val[0][0]), 1)

    means = cv.mean(img)
    mean_b = round(float(means[0]), 1)
    mean_g = round(float(means[1]), 1)
    mean_r = round(float(means[2]), 1)

    return JSONResponse({
        "width":       w,
        "height":      h,
        "channels":    channels,
        "color_space": "BGR",
        "dtype":       dtype,
        "brightness":  brightness,
        "contrast":    contrast,
        "mean_r":      mean_r,
        "mean_g":      mean_g,
        "mean_b":      mean_b,
    })

@app.post("/api/match")
async def match_features(request: Request):
    form_data  = await request.form()
    image_a    = form_data.get("image_a")
    image_b    = form_data.get("image_b")
    detector_name = str(form_data.get("detector", "SIFT")).upper()
    matcher_name  = str(form_data.get("matcher",  "FLANN")).upper()
    ratio      = float(form_data.get("ratio", 0.75))

    if not image_a or not image_b:
        return JSONResponse({"error": "Both image_a and image_b required"}, status_code=400)

    data_a = await image_a.read()
    data_b = await image_b.read()
    img_a = cv.imdecode(np.frombuffer(data_a, np.uint8), cv.IMREAD_COLOR)
    img_b = cv.imdecode(np.frombuffer(data_b, np.uint8), cv.IMREAD_COLOR)

    if img_a is None or img_b is None:
        return JSONResponse({"error": "Invalid image(s)"}, status_code=400)

    img_a = downscale_image(img_a)
    img_b = downscale_image(img_b)

    gray_a = cv.cvtColor(img_a, cv.COLOR_BGR2GRAY)
    gray_b = cv.cvtColor(img_b, cv.COLOR_BGR2GRAY)

    # Build detector
    use_binary = detector_name == "ORB"
    if detector_name == "SIFT":
        detector = cv.SIFT_create()
    elif detector_name == "ORB":
        detector = cv.ORB_create(nfeatures=1000)
    else:
        detector = cv.SIFT_create()

    kp_a, des_a = detector.detectAndCompute(gray_a, None)
    kp_b, des_b = detector.detectAndCompute(gray_b, None)

    if des_a is None or des_b is None or len(kp_a) == 0 or len(kp_b) == 0:
        return JSONResponse({"error": "No features detected in one or both images"}, status_code=422)

    # Build matcher
    if matcher_name == "FLANN" and not use_binary:
        index_params  = dict(algorithm=1, trees=5)
        search_params = dict(checks=50)
        matcher = cv.FlannBasedMatcher(index_params, search_params)
        des_a = des_a.astype(np.float32)
        des_b = des_b.astype(np.float32)
    else:
        norm    = cv.NORM_HAMMING if use_binary else cv.NORM_L2
        matcher = cv.BFMatcher(norm)

    matches = matcher.knnMatch(des_a, des_b, k=2)
    good = [m for m, n in matches if len([m, n]) == 2 and m.distance < ratio * n.distance]

    mean_dist = round(float(np.mean([m.distance for m in good])), 2) if good else 0.0

    result_img = cv.drawMatches(
        img_a, kp_a, img_b, kp_b, good, None,
        matchColor=(0, 230, 120),
        singlePointColor=(80, 80, 100),
        flags=cv.DrawMatchesFlags_NOT_DRAW_SINGLE_POINTS,
    )

    success, encoded = cv.imencode(".jpg", result_img, [cv.IMWRITE_JPEG_QUALITY, 90])
    if not success:
        return JSONResponse({"error": "Encoding failed"}, status_code=500)

    return Response(
        content=encoded.tobytes(),
        media_type="image/jpeg",
        headers={
            "X-Match-Count": str(len(good)),
            "X-KP-A":        str(len(kp_a)),
            "X-KP-B":        str(len(kp_b)),
            "X-Mean-Dist":   str(mean_dist),
            "Access-Control-Expose-Headers": "X-Match-Count, X-KP-A, X-KP-B, X-Mean-Dist",
        },
    )

@app.post("/api/scan/detect")
async def scan_detect(image: UploadFile = File(...)):
    data = await image.read()
    img = cv.imdecode(np.frombuffer(data, np.uint8), cv.IMREAD_COLOR)
    if img is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)
    img = downscale_image(img)
    corners = detect_document_corners(img)
    return JSONResponse({"corners": corners})

@app.post("/api/scan/transform")
async def scan_transform(image: UploadFile = File(...), corners: str = Form(...)):
    data = await image.read()
    img = cv.imdecode(np.frombuffer(data, np.uint8), cv.IMREAD_COLOR)
    if img is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)
    img = downscale_image(img)
    
    try:
        corners_list = json.loads(corners)
        if len(corners_list) != 4:
            raise ValueError("Must provide exactly 4 corners")
    except Exception as e:
        return JSONResponse({"error": f"Invalid corners format: {str(e)}"}, status_code=400)
        
    warped = warp_document(img, corners_list)
    success, encoded = cv.imencode(".jpg", warped, [cv.IMWRITE_JPEG_QUALITY, 90])
    if not success:
        return JSONResponse({"error": "Encoding failed"}, status_code=500)
        
    return Response(
        content=encoded.tobytes(),
        media_type="image/jpeg"
    )