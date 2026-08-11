import cv2 as cv
import numpy as np
from .registry import register_operation

@register_operation("blur")
def apply_blur(bgr_img, params):
    strength = params.get("blur_strength", 5)
    strength = max(1, min(int(strength), 25))
    if strength % 2 == 0:
        strength += 1
    result = cv.GaussianBlur(bgr_img, (strength, strength), sigmaX=0)
    return result, ""

@register_operation("median_blur")
def apply_median_blur(bgr_img, params):
    kernel_size = params.get("kernel_size", 5)
    kernel_size = max(1, min(int(kernel_size), 31))
    if kernel_size % 2 == 0:
        kernel_size += 1
    result = cv.medianBlur(bgr_img, kernel_size)
    return result, ""

@register_operation("bilateral")
def apply_bilateral(bgr_img, params):
    d = params.get("d", 9)
    d = max(1, min(int(d), 30))
    result = cv.bilateralFilter(bgr_img, d, 75, 75)
    return result, ""

@register_operation("sharpening")
def apply_sharpening(bgr_img, params):
    amount = params.get("sharpen_amount", 1.5)
    amount = max(0.5, min(float(amount), 5.0))
    blurred = cv.GaussianBlur(bgr_img, (5, 5), sigmaX=0)
    high_freq = bgr_img.astype(np.float32) - blurred.astype(np.float32)
    unsharp = bgr_img.astype(np.float32) + amount * high_freq
    result = np.clip(unsharp, 0, 255).astype(np.uint8)
    return result, ""
