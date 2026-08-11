import cv2 as cv
import numpy as np
from .registry import register_operation

# Note: this is a stub for correct_perspective which requires coordinates
# This will be mapped properly when we implement interactive cropping/perspective
def correct_perspective(bgr_img, points):
    src = np.float32(points)
    TL, TR, BR, BL = src
    top_width = np.linalg.norm(TR - TL)
    bottom_width = np.linalg.norm(BR - BL)
    max_width = int(max(top_width, bottom_width))
    left_height = np.linalg.norm(BL - TL)
    right_height = np.linalg.norm(BR - TR)
    max_height = int(max(left_height, right_height))
    destination = np.float32([[0, 0], [max_width - 1, 0], [max_width - 1, max_height - 1], [0, max_height - 1]])
    matrix = cv.getPerspectiveTransform(src, destination)
    return cv.warpPerspective(bgr_img, matrix, (max_width, max_height)), ""

@register_operation("resize")
def apply_resize(bgr_img, params):
    scale_percent = params.get("scale_percent", 100)
    scale_percent = max(10, min(int(scale_percent), 400))
    width = int(bgr_img.shape[1] * scale_percent / 100)
    height = int(bgr_img.shape[0] * scale_percent / 100)
    dim = (width, height)
    result = cv.resize(bgr_img, dim, interpolation=cv.INTER_AREA)
    return result, f"Resized to {width} x {height} ({scale_percent}%)"

@register_operation("crop")
def apply_crop(bgr_img, params):
    crop_x = params.get("crop_x", 0)
    crop_y = params.get("crop_y", 0)
    crop_w = params.get("crop_w", 100)
    crop_h = params.get("crop_h", 100)
    
    crop_x = max(0, min(int(crop_x), 100))
    crop_y = max(0, min(int(crop_y), 100))
    crop_w = max(1, min(int(crop_w), 100))
    crop_h = max(1, min(int(crop_h), 100))
    
    # ensure it doesn't exceed 100%
    if crop_x + crop_w > 100:
        crop_w = 100 - crop_x
    if crop_y + crop_h > 100:
        crop_h = 100 - crop_y
        
    h, w = bgr_img.shape[:2]
    x_start = int(w * crop_x / 100)
    y_start = int(h * crop_y / 100)
    w_px = int(w * crop_w / 100)
    h_px = int(h * crop_h / 100)
    
    result = bgr_img[y_start:y_start+h_px, x_start:x_start+w_px]
    return result, f"Cropped to {w_px} x {h_px}"

@register_operation("rotate")
def apply_rotate(bgr_img, params):
    angle = params.get("angle", 0)
    angle = max(-180, min(int(angle), 180))
    
    h, w = bgr_img.shape[:2]
    center = (w // 2, h // 2)
    matrix = cv.getRotationMatrix2D(center, angle, 1.0)
    
    # Calculate new bounding box
    abs_cos = abs(matrix[0, 0])
    abs_sin = abs(matrix[0, 1])
    bound_w = int(h * abs_sin + w * abs_cos)
    bound_h = int(h * abs_cos + w * abs_sin)
    
    matrix[0, 2] += bound_w / 2 - center[0]
    matrix[1, 2] += bound_h / 2 - center[1]
    
    result = cv.warpAffine(bgr_img, matrix, (bound_w, bound_h))
    return result, f"Rotated by {angle} degrees"

@register_operation("flip")
def apply_flip(bgr_img, params):
    flip_mode = params.get("flip_mode", 1)
    flip_mode = max(-1, min(int(flip_mode), 1))
    
    result = cv.flip(bgr_img, flip_mode)
    if flip_mode == 0:
        mode_str = "Vertically"
    elif flip_mode == 1:
        mode_str = "Horizontally"
    else:
        mode_str = "Both axes"
        
    return result, f"Flipped {mode_str}"
