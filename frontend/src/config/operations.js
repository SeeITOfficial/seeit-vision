export const operationCategories = [
  {
    id: "color",
    label: "Color & Analysis",
    operations: [
      {
        id: "grayscale",
        title: "Grayscale",
        description: "Convert image to grayscale.",
        details: "Converts the image from BGR color space to a single-channel grayscale representation using the luminosity formula: Y = 0.299R + 0.587G + 0.114B. This weights green the most since human vision is most sensitive to it. Useful as a preprocessing step for most edge and threshold algorithms."
      },
      {
        id: "clahe",
        title: "CLAHE",
        description: "Improve local contrast.",
        details: "Contrast Limited Adaptive Histogram Equalization (CLAHE) enhances contrast locally by dividing the image into small tiles and equalizing each region's histogram independently. The 'clip limit' prevents over-amplifying noise. Unlike global histogram equalization, CLAHE preserves local detail and avoids washed-out regions.",
        params: [{ id: "clahe_gridsize", label: "Grid Size", min: 2, max: 16, step: 1, default: 8 }]
      },
      {
        id: "histogram",
        title: "Histogram",
        description: "Visualize pixel intensity distribution.",
        details: "Plots the frequency distribution of pixel intensity values (0–255) across all channels (B, G, R). Peaks indicate dominant tones: a left-heavy histogram means an underexposed image; right-heavy means overexposed. Useful for diagnosing contrast issues before applying corrections."
      },
    ]
  },
  {
    id: "filters",
    label: "Filters & Blur",
    operations: [
      {
        id: "blur",
        title: "Gaussian Blur",
        description: "Smooth image using a Gaussian kernel.",
        details: "Convolves the image with a Gaussian kernel to produce a smooth, natural-looking blur. Each pixel becomes a weighted average of its neighbors, with closer pixels contributing more. Commonly used to reduce high-frequency noise before edge detection. Higher kernel size = stronger blur.",
        params: [{ id: "blur_strength", label: "Strength", min: 1, max: 31, step: 2, default: 5 }]
      },
      {
        id: "median_blur",
        title: "Median Blur",
        description: "Remove salt-and-pepper noise.",
        details: "Replaces each pixel with the median value of all pixels in its neighborhood window. Unlike Gaussian blur, the median filter is non-linear and is highly effective at removing impulse noise (salt-and-pepper) while preserving edges. Larger kernel sizes remove more noise but lose fine detail.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 1, max: 31, step: 2, default: 5 }]
      },
      {
        id: "bilateral",
        title: "Bilateral Filter",
        description: "Edge-preserving blur.",
        details: "A non-linear filter that smooths an image while preserving sharp edges. It considers both spatial proximity and pixel intensity similarity — pixels that differ greatly in color (i.e., across an edge) are given low weight. Ideal for noise reduction in portrait photography or medical imaging where edges must remain crisp.",
        params: [{ id: "d", label: "Diameter", min: 1, max: 30, step: 1, default: 9 }]
      },
      {
        id: "sharpening",
        title: "Sharpening",
        description: "Enhance fine details.",
        details: "Applies an unsharp mask by subtracting a blurred version of the image from the original, then adding it back with amplification. This increases local contrast at edges, making fine details pop. Amount controls how aggressively edges are enhanced — too high can introduce haloing artifacts.",
        params: [{ id: "sharpen_amount", label: "Amount", min: 0, max: 5, step: 0.1, default: 1.5 }]
      },
    ]
  },
  {
    id: "adjustments",
    label: "Adjustments",
    operations: [
      {
        id: "contrast",
        title: "Contrast",
        description: "Adjust image contrast.",
        details: "Expands or compresses the tonal range of the image. Uses the perceptually-correct formula f = 131(c+127) / (127(131-c)) to map the contrast slider to a scaling factor. Positive values make darks darker and lights lighter (stretching the histogram); negative values compress the range towards gray.",
        params: [
          { id: "contrast", label: "Contrast", min: -100, max: 100, step: 1, default: 0 }
        ]
      },
      {
        id: "gamma",
        title: "Gamma Correction",
        description: "Adjust image gamma.",
        details: "Applies a power-law transformation: output = input^(1/gamma). A gamma < 1.0 brightens the image (common for displays), while gamma > 1.0 darkens it. Originally used to compensate for non-linear display characteristics in CRT monitors. Now widely used to adjust perceived brightness without clipping highlights.",
        params: [{ id: "gamma_value", label: "Gamma", min: 0.1, max: 3.0, step: 0.1, default: 1.0 }]
      },
    ]
  },
  {
    id: "edges",
    label: "Edge Detection",
    operations: [
      {
        id: "canny",
        title: "Canny",
        description: "Detect strong edges.",
        details: "A multi-stage edge detector developed by John Canny in 1986. Steps: (1) Gaussian blur to reduce noise, (2) Sobel gradient to find intensity changes, (3) non-maximum suppression to thin edges, (4) double threshold hysteresis to keep only strong, connected edges. Threshold 1 & 2 define the weak/strong edge cutoffs.",
        params: [
          { id: "canny1", label: "Threshold 1", min: 0, max: 255, step: 1, default: 50 },
          { id: "canny2", label: "Threshold 2", min: 0, max: 255, step: 1, default: 150 }
        ]
      },
      {
        id: "sobel",
        title: "Sobel",
        description: "Compute image gradient.",
        details: "Computes the first derivative of pixel intensity in both X (horizontal) and Y (vertical) directions using 3×3 kernels. The result visualizes gradient magnitude, highlighting regions of rapid intensity change. X detects vertical edges; Y detects horizontal edges. Both are combined here using equal weighting."
      },
      {
        id: "laplacian",
        title: "Laplacian",
        description: "Compute 2nd derivative edges.",
        details: "Calculates the second spatial derivative of the image intensity. Unlike Sobel (first derivative), the Laplacian is isotropic — it responds equally to edges in all directions. Zero-crossings in the Laplacian indicate edge locations. Sensitive to noise, so best applied after Gaussian smoothing."
      },
      {
        id: "scharr",
        title: "Scharr",
        description: "High-precision edge detection.",
        details: "An improved alternative to Sobel designed to minimize rotational asymmetry error. Uses optimized kernel coefficients [−3, 0, 3; −10, 0, 10; −3, 0, 3] that more accurately approximate the true image gradient. Particularly useful when precise angular accuracy of edge direction matters."
      },
      {
        id: "contours",
        title: "Contours",
        description: "Extract object boundaries.",
        details: "Finds and draws the outlines of distinct objects by detecting connected components of edge pixels. First applies Gaussian blur to reduce noise, then Canny edge detection, then uses OpenCV's findContours to trace boundaries. Min Area filters out small spurious contours below a pixel area threshold.",
        params: [
          { id: "blur_strength", label: "Blur Strength", min: 1, max: 31, step: 2, default: 5 },
          { id: "canny1", label: "Canny 1", min: 0, max: 255, step: 1, default: 50 },
          { id: "canny2", label: "Canny 2", min: 0, max: 255, step: 1, default: 150 },
          { id: "contour_area", label: "Min Area", min: 1, max: 10000, step: 1, default: 1 }
        ]
      },
    ]
  },
  {
    id: "features",
    label: "Feature Detection",
    operations: [
      {
        id: "harris",
        title: "Harris Corners",
        description: "Detect corner features using Harris detector.",
        details: "The Harris Corner Detector finds regions where intensity changes sharply in multiple directions — true corners. It computes the eigenvalues of the gradient matrix (structure tensor) and marks pixels where both eigenvalues are large (corners). Block Size controls the neighborhood; k is the Harris sensitivity parameter (typically 0.04–0.06).",
        params: [
          { id: "block_size", label: "Block Size", min: 2, max: 10, step: 1, default: 2 },
          { id: "ksize", label: "Sobel K", min: 3, max: 7, step: 2, default: 3 },
          { id: "k", label: "Harris k (x100)", min: 1, max: 10, step: 1, default: 4 }
        ]
      },
      {
        id: "shi_tomasi",
        title: "Shi-Tomasi",
        description: "Improved corner detection (Good Features to Track).",
        details: "An improvement over Harris that uses the minimum eigenvalue of the gradient matrix instead of the Harris score. Points with a large minimum eigenvalue are strong, trackable features. Widely used as a preprocessing step for optical flow (Lucas-Kanade). Quality Level sets the minimum corner quality relative to the strongest corner.",
        params: [
          { id: "max_corners", label: "Max Corners", min: 10, max: 1000, step: 10, default: 200 },
          { id: "quality", label: "Quality (x100)", min: 1, max: 10, step: 1, default: 1 },
          { id: "min_dist", label: "Min Distance", min: 1, max: 50, step: 1, default: 10 }
        ]
      },
      {
        id: "fast",
        title: "FAST",
        description: "High-speed corner detection.",
        details: "Features from Accelerated Segment Test (FAST) detects corners by comparing a pixel's intensity to a ring of 16 surrounding pixels. If N consecutive pixels in the ring are all brighter or all darker by more than a threshold, it is a corner. Extremely fast — designed for real-time applications. Non-maximum suppression removes duplicate detections.",
        params: [
          { id: "threshold", label: "Threshold", min: 1, max: 100, step: 1, default: 10 }
        ]
      },
      {
        id: "orb",
        title: "ORB",
        description: "Oriented FAST + Rotated BRIEF descriptor.",
        details: "ORB (Oriented FAST and Rotated BRIEF) is a fast, patent-free alternative to SIFT/SURF. It uses FAST for keypoint detection with orientation estimation, then computes a rotation-invariant binary descriptor (BRIEF). Scale-invariant through image pyramids. Ideal for real-time matching applications. Rich keypoints show scale and orientation.",
        params: [
          { id: "n_features", label: "Max Features", min: 50, max: 2000, step: 50, default: 500 }
        ]
      },
      {
        id: "sift",
        title: "SIFT",
        description: "Scale-Invariant Feature Transform.",
        details: "SIFT detects and describes local features that are invariant to scale, rotation, and affine distortion. It builds a Difference-of-Gaussians (DoG) pyramid to find scale-space extrema, then computes 128-dimensional gradient orientation histograms as descriptors. Highly robust but slower than ORB. 0 features = detect all automatically.",
        params: [
          { id: "n_features", label: "Max Features (0=auto)", min: 0, max: 2000, step: 50, default: 0 }
        ]
      },
    ]
  },
  {
    id: "thresholding",
    label: "Thresholding",
    operations: [
      {
        id: "binary",
        title: "Binary Threshold",
        description: "Basic global thresholding.",
        details: "Converts a grayscale image to pure black and white using a fixed cutoff. Every pixel above the threshold becomes white (255); below becomes black (0). Inverse mode flips this. Simple and fast, but assumes uniform lighting across the image. Works best when foreground and background have clearly different intensities.",
        params: [
          { id: "thresh_val", label: "Threshold", min: 0, max: 255, step: 1, default: 127 },
          { id: "inverse", label: "Inverse", type: "checkbox", default: false }
        ]
      },
      {
        id: "otsu",
        title: "Otsu Threshold",
        description: "Automatic threshold determination.",
        details: "Automatically determines the optimal threshold value by minimizing intra-class pixel intensity variance (or equivalently, maximizing inter-class variance). Works best on bimodal histograms (images with two distinct peaks). No manual parameter tuning needed — Otsu's algorithm finds the best separation between foreground and background."
      },
      {
        id: "adaptive_threshold",
        title: "Adaptive Threshold",
        description: "Local adaptive thresholding.",
        details: "Computes a different threshold for each pixel based on the mean (or weighted Gaussian mean) of a local neighborhood. This makes it robust to uneven lighting conditions where a global threshold would fail. Block Size controls the neighborhood size; C is subtracted from the computed mean to fine-tune sensitivity.",
        params: [
          { id: "block_size", label: "Block Size", min: 3, max: 99, step: 2, default: 11 },
          { id: "c_val", label: "C", min: -20, max: 20, step: 1, default: 2 }
        ]
      },
    ]
  },
  {
    id: "morphology",
    label: "Morphology",
    operations: [
      {
        id: "erosion",
        title: "Erosion",
        description: "Shrink bright regions.",
        details: "Slides a structuring element (kernel) over the image and sets each pixel to the minimum value in the covered region. This shrinks bright foreground objects, removes small white noise specks, and separates objects that are just touching. Larger kernels produce stronger erosion.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 3, max: 31, step: 2, default: 3 }]
      },
      {
        id: "dilation",
        title: "Dilation",
        description: "Expand bright regions.",
        details: "The opposite of erosion — sets each pixel to the maximum value in the kernel neighborhood. This expands bright foreground objects, fills small holes, and connects objects that are nearly touching. Often paired with erosion in opening/closing operations.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 3, max: 31, step: 2, default: 3 }]
      },
      {
        id: "opening",
        title: "Opening",
        description: "Remove small bright noise.",
        details: "Erosion followed by Dilation with the same kernel. Removes small bright objects (noise) outside larger structures without significantly altering the shape of large objects. Useful for cleaning up binary masks produced by thresholding before further analysis.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 3, max: 31, step: 2, default: 3 }]
      },
      {
        id: "closing",
        title: "Closing",
        description: "Fill small dark holes.",
        details: "Dilation followed by Erosion. Fills small dark holes and gaps inside larger bright objects without significantly changing their outer boundary. Useful for closing up broken contours or filling pores in segmented regions before measurement.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 3, max: 31, step: 2, default: 3 }]
      },
      {
        id: "morph_gradient",
        title: "Gradient",
        description: "Highlight object boundaries.",
        details: "Computes the difference between Dilation and Erosion results. This effectively extracts the outer boundary of bright objects, producing a thin outline. Unlike Canny, morphological gradient works directly on grayscale or binary images without needing edge thresholds.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 3, max: 31, step: 2, default: 3 }]
      },
      {
        id: "tophat",
        title: "Top-hat",
        description: "Extract bright features on dark background.",
        details: "Computes the difference between the original image and the Opening result. Highlights small bright structures that were removed by Opening — such as fine bright details or spots on a darker background. Commonly used in microscopy to detect bright particles.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 3, max: 31, step: 2, default: 9 }]
      },
      {
        id: "blackhat",
        title: "Black-hat",
        description: "Extract dark features on bright background.",
        details: "Computes the difference between the Closing result and the original image. Highlights small dark structures that were filled by Closing — such as dark spots or text on a bright background. The inverse counterpart to Top-hat.",
        params: [{ id: "kernel_size", label: "Kernel Size", min: 3, max: 31, step: 2, default: 9 }]
      },
    ]
  },
  {
    id: "geometry",
    label: "Geometry",
    operations: [
      {
        id: "resize",
        title: "Resize",
        description: "Scale the image.",
        details: "Rescales the image by a percentage of its original dimensions using the INTER_AREA interpolation method, which is optimal for downscaling as it averages pixel areas to prevent aliasing. For upscaling, consider using INTER_CUBIC instead. Scale 100% = original size.",
        params: [
          { id: "scale_percent", label: "Scale %", min: 10, max: 400, step: 10, default: 100 }
        ]
      },
      {
        id: "crop",
        title: "Crop",
        description: "Crop a region of the image.",
        details: "Extracts a rectangular sub-region of the image using percentage-based coordinates, making it resolution-independent. X and Y define the top-left corner of the crop box; Width and Height define its extent. All values are relative to the full image dimensions (0–100%).",
        params: [
          { id: "crop_x", label: "X %", min: 0, max: 100, step: 1, default: 0 },
          { id: "crop_y", label: "Y %", min: 0, max: 100, step: 1, default: 0 },
          { id: "crop_w", label: "Width %", min: 1, max: 100, step: 1, default: 100 },
          { id: "crop_h", label: "Height %", min: 1, max: 100, step: 1, default: 100 }
        ]
      },
      {
        id: "rotate",
        title: "Rotate",
        description: "Rotate the image by any angle.",
        details: "Rotates the image around its center by the specified angle (in degrees). The output canvas is automatically expanded to fit the entire rotated image without cropping corners. Uses affine transformation with bilinear interpolation. Positive angles rotate counter-clockwise.",
        params: [
          { id: "angle", label: "Angle", min: -180, max: 180, step: 1, default: 0 }
        ]
      },
      {
        id: "flip",
        title: "Flip",
        description: "Mirror the image.",
        details: "Flips the image along a specified axis. Mode 1 = horizontal flip (left-right mirror, most common for data augmentation). Mode 0 = vertical flip (upside-down). Mode -1 = flip on both axes simultaneously (equivalent to a 180° rotation). The operation is lossless.",
        params: [
          { id: "flip_mode", label: "Mode (0=V, 1=H, -1=Both)", min: -1, max: 1, step: 1, default: 1 }
        ]
      },
    ]
  }
];

// Helper to get operation details quickly
export const getOperationConfig = (opId) => {
  for (const cat of operationCategories) {
    for (const op of cat.operations) {
      if (op.id === opId) return op;
    }
  }
  return null;
};
