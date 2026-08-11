import cv2 as cv
import numpy as np
from .registry import register_operation

def get_kernel(params):
    k_size = params.get("kernel_size", 3)
    k_size = max(3, min(int(k_size), 31))
    if k_size % 2 == 0:
        k_size += 1
    return np.ones((k_size, k_size), np.uint8)

@register_operation("erosion")
def apply_erosion(bgr_img, params):
    result = cv.erode(bgr_img, get_kernel(params), iterations=1)
    return result, ""

@register_operation("dilation")
def apply_dilation(bgr_img, params):
    result = cv.dilate(bgr_img, get_kernel(params), iterations=1)
    return result, ""

@register_operation("opening")
def apply_opening(bgr_img, params):
    result = cv.morphologyEx(bgr_img, cv.MORPH_OPEN, get_kernel(params))
    return result, ""

@register_operation("closing")
def apply_closing(bgr_img, params):
    result = cv.morphologyEx(bgr_img, cv.MORPH_CLOSE, get_kernel(params))
    return result, ""

@register_operation("morph_gradient")
def apply_gradient(bgr_img, params):
    result = cv.morphologyEx(bgr_img, cv.MORPH_GRADIENT, get_kernel(params))
    return result, ""

@register_operation("tophat")
def apply_tophat(bgr_img, params):
    result = cv.morphologyEx(bgr_img, cv.MORPH_TOPHAT, get_kernel(params))
    return result, ""

@register_operation("blackhat")
def apply_blackhat(bgr_img, params):
    result = cv.morphologyEx(bgr_img, cv.MORPH_BLACKHAT, get_kernel(params))
    return result, ""
