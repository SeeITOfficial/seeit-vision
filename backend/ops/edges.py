import cv2 as cv
import numpy as np
from .registry import register_operation

@register_operation("canny")
def apply_canny(bgr_img, params):
    gray_image = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    thresh1 = params.get("canny1", 50)
    thresh2 = params.get("canny2", 150)
    thresh1 = max(0, int(thresh1))
    thresh2 = max(thresh1, int(thresh2))

    canny_image = cv.Canny(gray_image, threshold1=thresh1, threshold2=thresh2)
    return cv.cvtColor(canny_image, cv.COLOR_GRAY2BGR), ""

@register_operation("sobel")
def apply_sobel(bgr_img, params):
    gray = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    sobel_x = cv.Sobel(gray, cv.CV_64F, 1, 0, ksize=3)
    sobel_y = cv.Sobel(gray, cv.CV_64F, 0, 1, ksize=3)
    abs_x = cv.convertScaleAbs(sobel_x)
    abs_y = cv.convertScaleAbs(sobel_y)
    result = cv.addWeighted(abs_x, 0.5, abs_y, 0.5, 0)
    return cv.cvtColor(result, cv.COLOR_GRAY2BGR), ""

@register_operation("laplacian")
def apply_laplacian(bgr_img, params):
    gray = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    laplacian = cv.Laplacian(gray, cv.CV_64F)
    result = cv.convertScaleAbs(laplacian)
    return cv.cvtColor(result, cv.COLOR_GRAY2BGR), ""

@register_operation("scharr")
def apply_scharr(bgr_img, params):
    gray = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    scharr_x = cv.Scharr(gray, cv.CV_64F, 1, 0)
    scharr_y = cv.Scharr(gray, cv.CV_64F, 0, 1)
    abs_x = cv.convertScaleAbs(scharr_x)
    abs_y = cv.convertScaleAbs(scharr_y)
    result = cv.addWeighted(abs_x, 0.5, abs_y, 0.5, 0)
    return cv.cvtColor(result, cv.COLOR_GRAY2BGR), ""

@register_operation("contours")
def detect_contours(bgr_img, params):
    thresh1 = params.get("canny1", 50)
    thresh2 = params.get("canny2", 150)
    kernel = params.get("blur_strength", 5)
    cont_area = params.get("contour_area", 1)

    gray_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    kernel = max(1, min(int(kernel), 25))
    if kernel % 2 == 0:
        kernel += 1

    thresh1 = max(0, int(thresh1))
    thresh2 = max(thresh1, int(thresh2))

    blurred_img = cv.GaussianBlur(gray_img, (kernel, kernel), sigmaX=0)
    canny_img = cv.Canny(blurred_img, threshold1=thresh1, threshold2=thresh2)

    contours, _ = cv.findContours(canny_img, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)
    filtered_contours = [c for c in contours if cv.contourArea(c) > cont_area]

    result = bgr_img.copy()
    cv.drawContours(result, filtered_contours, -1, (0, 255, 0), 2)
    return result, f"Contours detected: {len(filtered_contours)}"
