import cv2 as cv
import numpy as np
from .registry import register_operation


@register_operation("harris")
def apply_harris(bgr_img, params):
    gray = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    block_size = int(params.get("block_size", 2))
    ksize      = int(params.get("ksize", 3))
    k          = float(params.get("k", 0.04))
    dst = cv.cornerHarris(np.float32(gray), block_size, ksize, k)
    dst = cv.dilate(dst, None)
    result = bgr_img.copy()
    result[dst > 0.01 * dst.max()] = [0, 0, 255]
    n = int((dst > 0.01 * dst.max()).sum())
    return result, f"Harris: {n} corners"


@register_operation("shi_tomasi")
def apply_shi_tomasi(bgr_img, params):
    gray        = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    max_corners = int(params.get("max_corners", 200))
    quality     = float(params.get("quality", 0.01))
    min_dist    = float(params.get("min_dist", 10))
    corners = cv.goodFeaturesToTrack(gray, max_corners, quality, min_dist)
    result = bgr_img.copy()
    n = 0
    if corners is not None:
        corners = np.intp(corners)
        n = len(corners)
        for c in corners:
            x, y = c.ravel()
            cv.circle(result, (x, y), 4, (0, 255, 0), -1)
    return result, f"Shi-Tomasi: {n} corners"


@register_operation("fast")
def apply_fast(bgr_img, params):
    gray      = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    threshold = int(params.get("threshold", 10))
    nonmax    = bool(params.get("nonmax_suppression", True))
    detector  = cv.FastFeatureDetector_create(threshold=threshold, nonmaxSuppression=nonmax)
    kp = detector.detect(gray, None)
    result = cv.drawKeypoints(bgr_img, kp, None, color=(0, 200, 255))
    return result, f"FAST: {len(kp)} keypoints"


@register_operation("orb")
def apply_orb(bgr_img, params):
    gray       = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    n_features = int(params.get("n_features", 500))
    orb = cv.ORB_create(nfeatures=n_features)
    kp, _ = orb.detectAndCompute(gray, None)
    result = cv.drawKeypoints(
        bgr_img, kp, None,
        color=(255, 140, 0),
        flags=cv.DRAW_MATCHES_FLAGS_DRAW_RICH_KEYPOINTS,
    )
    return result, f"ORB: {len(kp)} keypoints"


@register_operation("sift")
def apply_sift(bgr_img, params):
    gray       = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    n_features = int(params.get("n_features", 0))
    sift = cv.SIFT_create(nfeatures=n_features)
    kp, _ = sift.detectAndCompute(gray, None)
    result = cv.drawKeypoints(
        bgr_img, kp, None,
        color=(0, 255, 180),
        flags=cv.DRAW_MATCHES_FLAGS_DRAW_RICH_KEYPOINTS,
    )
    return result, f"SIFT: {len(kp)} keypoints"
