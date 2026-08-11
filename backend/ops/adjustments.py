import cv2 as cv
import numpy as np
from .registry import register_operation

@register_operation("brightness_contrast")
def apply_brightness_contrast(bgr_img, params):
    brightness = params.get("brightness", 0)
    contrast = params.get("contrast", 0)
    c = contrast
    if c != 0:
        f = 131 * (c + 127) / (127 * (131 - c))
        bgr_img = cv.addWeighted(bgr_img, f, bgr_img, 0, 127 * (1 - f))
    if brightness != 0:
        bgr_img = cv.add(bgr_img, np.array([float(brightness)]))
    return bgr_img, ""

@register_operation("contrast")
def apply_contrast(bgr_img, params):
    c = params.get("contrast", 0)
    if c == 0:
        return bgr_img, ""
    f = 131 * (c + 127) / (127 * (131 - c))
    result = cv.addWeighted(bgr_img, f, bgr_img, 0, 127 * (1 - f))
    return result, ""

@register_operation("gamma")
def apply_gamma(bgr_img, params):
    gamma = params.get("gamma_value", 1.0)
    invGamma = 1.0 / (gamma + 1e-6)
    table = np.array([((i / 255.0) ** invGamma) * 255 for i in np.arange(0, 256)]).astype("uint8")
    result = cv.LUT(bgr_img, table)
    return result, ""
