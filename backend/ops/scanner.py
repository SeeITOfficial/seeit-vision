import cv2 as cv
import numpy as np

def detect_document_corners(img):
    gray = cv.cvtColor(img, cv.COLOR_BGR2GRAY)
    blurred = cv.GaussianBlur(gray, (5, 5), 0)
    
    # Dilate & erode edges slightly to help find document bounds
    edged = cv.Canny(blurred, 75, 200)
    
    contours, _ = cv.findContours(edged.copy(), cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv.contourArea, reverse=True)[:5]
    
    screen_cnt = None
    for c in contours:
        peri = cv.arcLength(c, True)
        approx = cv.approxPolyDP(c, 0.02 * peri, True)
        if len(approx) == 4:
            screen_cnt = approx
            break
            
    h, w = img.shape[:2]
    if screen_cnt is None:
        # Fallback corners: a centered rectangle with 10% margins
        return [
            {"x": int(w * 0.15), "y": int(h * 0.15)},
            {"x": int(w * 0.85), "y": int(h * 0.15)},
            {"x": int(w * 0.85), "y": int(h * 0.85)},
            {"x": int(w * 0.15), "y": int(h * 0.85)}
        ]
        
    pts = screen_cnt.reshape(4, 2)
    
    # Re-order corners: tl, tr, br, bl
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    
    return [
        {"x": int(rect[0][0]), "y": int(rect[0][1])},
        {"x": int(rect[1][0]), "y": int(rect[1][1])},
        {"x": int(rect[2][0]), "y": int(rect[2][1])},
        {"x": int(rect[3][0]), "y": int(rect[3][1])}
    ]

def warp_document(img, corners):
    # corners is list of 4 dicts: [{"x": x, "y": y}, ...] ordered tl, tr, br, bl
    pts = np.array([[c["x"], c["y"]] for c in corners], dtype="float32")
    (tl, tr, br, bl) = pts
    
    # Width of the new image
    width_a = np.sqrt(((br[0] - bl[0]) ** 2) + ((br[1] - bl[1]) ** 2))
    width_b = np.sqrt(((tr[0] - tl[0]) ** 2) + ((tr[1] - tl[1]) ** 2))
    max_width = max(int(width_a), int(width_b))
    
    # Height of the new image
    height_a = np.sqrt(((tr[0] - br[0]) ** 2) + ((tr[1] - br[1]) ** 2))
    height_b = np.sqrt(((tl[0] - bl[0]) ** 2) + ((tl[1] - bl[1]) ** 2))
    max_height = max(int(height_a), int(height_b))
    
    dst = np.array([
        [0, 0],
        [max_width - 1, 0],
        [max_width - 1, max_height - 1],
        [0, max_height - 1]
    ], dtype="float32")
    
    M = cv.getPerspectiveTransform(pts, dst)
    warped = cv.warpPerspective(img, M, (max_width, max_height))
    return warped
