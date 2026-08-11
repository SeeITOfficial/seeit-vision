import cv2 as cv
import numpy as np
from .registry import register_operation

@register_operation("binary")
def apply_binary(bgr_img, params):
    gray = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    thresh_val = params.get("thresh_val", 127)
    inverse = params.get("inverse", False)
    if isinstance(inverse, str):
        inverse = inverse.lower() == "true"
    
    thresh_type = cv.THRESH_BINARY_INV if inverse else cv.THRESH_BINARY
    _, result = cv.threshold(gray, thresh_val, 255, thresh_type)
    return cv.cvtColor(result, cv.COLOR_GRAY2BGR), ""

@register_operation("otsu")
def apply_otsu(bgr_img, params):
    gray = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    ret, result = cv.threshold(gray, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU)
    return cv.cvtColor(result, cv.COLOR_GRAY2BGR), f"Otsu Threshold Value: {ret}"

@register_operation("adaptive_threshold")
def apply_adaptive(bgr_img, params):
    gray = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    block_size = params.get("block_size", 11)
    c_val = params.get("c_val", 2)
    
    block_size = max(3, min(int(block_size), 99))
    if block_size % 2 == 0:
        block_size += 1
        
    result = cv.adaptiveThreshold(
        gray, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, block_size, c_val
    )
    return cv.cvtColor(result, cv.COLOR_GRAY2BGR), ""

# Stub for apply_backprojection, which requires an ROI.
def apply_backprojection(bgr_img, roi_bgr):
    hsv_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2HSV)
    roi_hsv = cv.cvtColor(roi_bgr, cv.COLOR_BGR2HSV)
    roi_h_hist = cv.calcHist([roi_hsv], [0], None, [180], [0, 180])
    cv.normalize(roi_h_hist, roi_h_hist, 0, 255, cv.NORM_MINMAX)
    backproj = cv.calcBackProject([hsv_img], [0], roi_h_hist, [0, 180], scale=1)
    backproj = cv.GaussianBlur(backproj, (11, 11), sigmaX=0)
    _, thresh_mask = cv.threshold(backproj, 50, 255, cv.THRESH_BINARY)
    return cv.bitwise_and(bgr_img, bgr_img, mask=thresh_mask)
