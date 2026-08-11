import cv2 as cv
import numpy as np
import matplotlib.pyplot as plt
from .registry import register_operation

@register_operation("grayscale")
def to_grayscale(bgr_img, params):
    gray_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2GRAY)
    return cv.cvtColor(gray_img, cv.COLOR_GRAY2BGR), ""

@register_operation("clahe")
def apply_clahe(bgr_img, params):
    gridsize = params.get("clahe_gridsize", 8)
    gridsize = max(1, min(int(gridsize), 16))

    lab_image = cv.cvtColor(bgr_img, cv.COLOR_BGR2LAB)
    l, a, b = cv.split(lab_image)

    clahe = cv.createCLAHE(clipLimit=2.0, tileGridSize=(gridsize, gridsize))
    l_clahe = clahe.apply(l)

    merged_lab = cv.merge([l_clahe, a, b])
    return cv.cvtColor(merged_lab, cv.COLOR_LAB2BGR), ""

@register_operation("colorspaces")
def show_colorspaces(bgr_img, params):
    hsv_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2HSV)
    lab_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2LAB)
    hsv_as_bgr = cv.cvtColor(hsv_img, cv.COLOR_HSV2BGR)
    # The previous code returned two images but the backend only used one in the result. 
    # Let's stack them horizontally for a better visualization.
    lab_as_bgr = cv.cvtColor(lab_img, cv.COLOR_LAB2BGR)
    stacked = np.hstack((hsv_as_bgr, lab_as_bgr))
    return stacked, "HSV (Left) and LAB (Right) representations."

@register_operation("histogram")
def plot_histogram(bgr_img, params):
    b, g, r = cv.split(bgr_img)
    b_hist = cv.calcHist([b], [0], None, [256], [0, 256])
    g_hist = cv.calcHist([g], [0], None, [256], [0, 256])
    r_hist = cv.calcHist([r], [0], None, [256], [0, 256])

    fig, axes = plt.subplots(1, 3, figsize=(15, 5))
    channel_data = [(b_hist, "Blue Channel"), (g_hist, "Green Channel"), (r_hist, "Red Channel")]
    for ax, (hist, title) in zip(axes, channel_data):
        ax.plot(hist.flatten())
        ax.set_title(title)
        ax.set_xlabel("Pixel Intensity (0–255)")
        ax.set_ylabel("Pixel Count")
        ax.set_xlim([0, 256])

    plt.tight_layout()
    fig.canvas.draw()
    buf = np.array(fig.canvas.renderer.buffer_rgba())
    buf = cv.cvtColor(buf, cv.COLOR_RGBA2RGB)
    plt.close(fig)
    return cv.cvtColor(buf, cv.COLOR_RGB2BGR), ""

@register_operation("hsv")
def to_hsv(bgr_img, params):
    hsv_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2HSV)
    return cv.cvtColor(hsv_img, cv.COLOR_HSV2BGR), ""

@register_operation("lab")
def to_lab(bgr_img, params):
    lab_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2LAB)
    return cv.cvtColor(lab_img, cv.COLOR_LAB2BGR), ""

@register_operation("ycrcb")
def to_ycrcb(bgr_img, params):
    ycrcb_img = cv.cvtColor(bgr_img, cv.COLOR_BGR2YCrCb)
    return cv.cvtColor(ycrcb_img, cv.COLOR_YCrCb2BGR), ""

@register_operation("split_channels")
def split_channels(bgr_img, params):
    b, g, r = cv.split(bgr_img)
    zeros = np.zeros_like(b)
    b_img = cv.merge([b, zeros, zeros])
    g_img = cv.merge([zeros, g, zeros])
    r_img = cv.merge([zeros, zeros, r])
    
    # Stack horizontally
    stacked = np.hstack((b_img, g_img, r_img))
    
    # Optional resize to fit view if it gets too wide
    h, w = stacked.shape[:2]
    if w > 1920:
        scale = 1920 / w
        stacked = cv.resize(stacked, (int(w * scale), int(h * scale)))
        
    return stacked, "Blue, Green, and Red channels."

@register_operation("color_masking")
def color_masking(bgr_img, params):
    hue_min = params.get("hue_min", 0)
    hue_max = params.get("hue_max", 180)
    
    hue_min = max(0, min(int(hue_min), 180))
    hue_max = max(0, min(int(hue_max), 180))
    
    hsv = cv.cvtColor(bgr_img, cv.COLOR_BGR2HSV)
    
    if hue_min > hue_max:
        # Wrap around red (e.g. 170 to 10)
        lower1 = np.array([hue_min, 50, 50])
        upper1 = np.array([180, 255, 255])
        lower2 = np.array([0, 50, 50])
        upper2 = np.array([hue_max, 255, 255])
        mask1 = cv.inRange(hsv, lower1, upper1)
        mask2 = cv.inRange(hsv, lower2, upper2)
        mask = cv.bitwise_or(mask1, mask2)
    else:
        lower = np.array([hue_min, 50, 50])
        upper = np.array([hue_max, 255, 255])
        mask = cv.inRange(hsv, lower, upper)
        
    result = cv.bitwise_and(bgr_img, bgr_img, mask=mask)
    return result, f"Masking Hue range: [{hue_min}, {hue_max}]"

@register_operation("color_picker")
def color_picker(bgr_img, params):
    # Stub for color picker interactive tool
    return bgr_img, "Color Picker requires an interactive canvas."
