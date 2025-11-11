declare const cv: any;

export interface Point {
  x: number;
  y: number;
}

export interface DetectedShape {
  type: "circle" | "triangle" | "rectangle" | "square" | "pentagon" | "star";
  confidence: number;
  boundingBox: { x: number; y: number; width: number; height: number };
  center: Point;
  area: number;
}

export interface DetectionResult {
  shapes: DetectedShape[];
  processingTime: number;
  imageWidth: number;
  imageHeight: number;
}

type ShapeType = "circle" | "triangle" | "rectangle" | "square" | "pentagon" | "star";

function waitForOpenCV(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof cv !== "undefined" && cv.Mat) {
      console.log("OpenCV.js already loaded");
      resolve();
    } else {
      console.log("Waiting for OpenCV.js to load...");
      let attempts = 0;
      const maxAttempts = 300; // 30 seconds
      const checkInterval = setInterval(() => {
        attempts++;
        if (typeof cv !== "undefined" && cv.Mat) {
          clearInterval(checkInterval);
          console.log("OpenCV.js loaded successfully");
          resolve();
        } else if (attempts >= maxAttempts) {
          clearInterval(checkInterval);
          reject(new Error("OpenCV.js failed to load after 30 seconds. Please check if opencv.js is accessible."));
        }
      }, 100);
    }
  });
}

function coeffVar(arr: number[]): number {
  if (!arr.length) return 1;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const std = Math.sqrt(arr.reduce((s, v) => s + (v - mean) * (v - mean), 0) / arr.length);
  return mean > 0 ? std / mean : 1;
}

function classifyShape(
  contour: any,
  approx: any,
  area: number,
  perimeter: number,
  hull: any
): { type: ShapeType; confidence: number } | null {
  const nv = approx.rows;

  // Calculate convexity
  const hullArea = cv.contourArea(hull);
  const convexity = hullArea > 0 ? area / hullArea : 0;

  // Calculate circularity
  const circularity = perimeter > 0 ? (4 * Math.PI * area) / (perimeter * perimeter) : 0;

  // Triangle detection - check vertex count FIRST
  if (nv === 3 && convexity >= 0.85) {
    const confidence = Math.min(0.95, 0.65 + 0.3 * convexity);
    return { type: "triangle", confidence };
  }

  // Rectangle/Square detection - check vertex count FIRST
  if (nv === 4 && convexity >= 0.80) {
    const rect = cv.minAreaRect(contour);
    const rectArea = rect.size.width * rect.size.height;
    const rectScore = rectArea > 0 ? area / rectArea : 0;

    if (rectScore >= 0.75) {
      const aspectRatio = Math.min(rect.size.width, rect.size.height) / Math.max(rect.size.width, rect.size.height);

      if (aspectRatio >= 0.85) {
        const confidence = Math.min(0.95, 0.60 + 0.3 * aspectRatio);
        return { type: "square", confidence };
      } else {
        const confidence = Math.min(0.95, 0.55 + 0.3 * rectScore);
        return { type: "rectangle", confidence };
      }
    }
  }

  // Pentagon detection - check vertex count FIRST
  if (nv === 5 && convexity >= 0.85) {
    const sides: number[] = [];
    for (let i = 0; i < nv; i++) {
      const p1 = approx.data32S.slice(i * 2, i * 2 + 2);
      const p2 = approx.data32S.slice(((i + 1) % nv) * 2, ((i + 1) % nv) * 2 + 2);
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      sides.push(Math.sqrt(dx * dx + dy * dy));
    }
    const sideCV = coeffVar(sides);

    if (sideCV <= 0.35) {
      const confidence = Math.min(0.95, 0.60 + 0.3 * (1 - sideCV));
      return { type: "pentagon", confidence };
    }
  }

  // Star detection - concave shape with 10 vertices (5-pointed star)
  if (nv === 10) {
    // Calculate side lengths
    const sides: number[] = [];
    for (let i = 0; i < nv; i++) {
      const p1 = approx.data32S.slice(i * 2, i * 2 + 2);
      const p2 = approx.data32S.slice(((i + 1) % nv) * 2, ((i + 1) % nv) * 2 + 2);
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      sides.push(Math.sqrt(dx * dx + dy * dy));
    }

    const sortedSides = sides.slice().sort((a, b) => a - b);
    const half = Math.floor(sortedSides.length / 2);
    const shortMedian = sortedSides[Math.floor(half / 2)];
    const longMedian = sortedSides[half + Math.floor(half / 2)];
    const alternationRatio = longMedian / (shortMedian || 1);

    console.log(`  Star check: nv=10, convexity=${convexity.toFixed(3)}, alternationRatio=${alternationRatio.toFixed(2)}`);

    // Relaxed thresholds for star detection
    // Lower alternation ratio since approximation might smooth points
    if (convexity >= 0.35 && convexity <= 0.85 && alternationRatio >= 1.0) {
      const confidence = Math.min(0.90, 0.50 + 0.3 * alternationRatio);
      return { type: "star", confidence };
    }
  }

  // Relaxed star detection for 8-12 vertices with very low convexity
  // Only for larger shapes to avoid detecting text
  if (nv >= 8 && nv <= 12 && convexity >= 0.35 && convexity <= 0.75 && area > 500) {
    const sides: number[] = [];
    for (let i = 0; i < nv; i++) {
      const p1 = approx.data32S.slice(i * 2, i * 2 + 2);
      const p2 = approx.data32S.slice(((i + 1) % nv) * 2, ((i + 1) % nv) * 2 + 2);
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      sides.push(Math.sqrt(dx * dx + dy * dy));
    }

    const sortedSides = sides.slice().sort((a, b) => a - b);
    const half = Math.floor(sortedSides.length / 2);
    const shortMedian = sortedSides[Math.floor(half / 2)];
    const longMedian = sortedSides[half + Math.floor(half / 2)];
    const alternationRatio = longMedian / (shortMedian || 1);

    // Must have clear alternating pattern
    if (alternationRatio >= 1.2) {
      return { type: "star", confidence: 0.65 };
    }
  }

  // Circle detection - many vertices with high circularity
  if (nv > 6 && circularity >= 0.70 && convexity >= 0.90) {
    const confidence = Math.min(0.95, 0.5 + 0.5 * circularity);
    return { type: "circle", confidence };
  }

  // Fallback with relaxed thresholds
  if (convexity >= 0.75) {
    if (nv === 3) return { type: "triangle", confidence: 0.50 };
    if (nv === 4) return { type: "rectangle", confidence: 0.50 };
    if (nv === 5) return { type: "pentagon", confidence: 0.50 };
  }

  // Very relaxed fallback for high vertex counts (circles)
  if (nv > 8 && circularity >= 0.60 && convexity >= 0.85) {
    return { type: "circle", confidence: 0.45 };
  }

  return null;
}

function iou(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);

  const iw = Math.max(0, x2 - x1);
  const ih = Math.max(0, y2 - y1);
  const inter = iw * ih;
  const uni = a.width * a.height + b.width * b.height - inter;

  return uni > 0 ? inter / uni : 0;
}

function nmsByIoU(shapes: DetectedShape[], iouThr: number): DetectedShape[] {
  const keep: DetectedShape[] = [];
  const used = new Array(shapes.length).fill(false);
  const sorted = shapes.slice().sort((a, b) => b.confidence - a.confidence);

  for (let i = 0; i < sorted.length; i++) {
    if (used[i]) continue;
    keep.push(sorted[i]);

    for (let j = i + 1; j < sorted.length; j++) {
      if (used[j]) continue;
      if (iou(sorted[i].boundingBox, sorted[j].boundingBox) > iouThr) {
        used[j] = true;
      }
    }
  }

  return keep;
}

/**
 * ShapeDetector - Main class for detecting geometric shapes in images
 * 
 * Learning Notes:
 * - Uses OpenCV.js for image processing
 * - Implements a multi-stage pipeline: preprocessing -> edge detection -> contour analysis
 * - Classifies shapes based on geometric properties (vertices, area, circularity)
 */
export class ShapeDetector {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private ready: Promise<void>;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.ready = waitForOpenCV();
  }

  async detectShapes(imageData: ImageData): Promise<DetectionResult> {
    try {
      await this.ready;
    } catch (error) {
      console.error("OpenCV.js not ready:", error);
      throw new Error("OpenCV.js failed to load. Please refresh the page.");
    }

    console.log("Starting shape detection with OpenCV.js");
    const startTime = performance.now();
    const { width: W, height: H } = imageData;

    let src, gray, binary, morphed;

    try {
      // STEP 1: Convert ImageData to OpenCV Mat format
      src = cv.matFromImageData(imageData);
      gray = new cv.Mat();
      binary = new cv.Mat();
      morphed = new cv.Mat();
      
      // STEP 2: Convert to grayscale (simplifies processing)
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

      // STEP 3: Apply Gaussian blur (reduces noise and improves edge detection)
      cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);

      // STEP 4: Adaptive thresholding (converts to binary image)
      // BINARY_INV means shapes are white on black background
      cv.adaptiveThreshold(
        gray,
        binary,
        255,
        cv.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv.THRESH_BINARY_INV,
        15,
        7
      );

      // STEP 5: Morphological operations (clean up the binary image)
      // MORPH_CLOSE: fills small holes in shapes
      // MORPH_OPEN: removes small noise
      const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3));
      cv.morphologyEx(binary, morphed, cv.MORPH_CLOSE, kernel);
      cv.morphologyEx(morphed, morphed, cv.MORPH_OPEN, kernel);
      kernel.delete();

      // STEP 6: Find contours (detect shape boundaries)
      // RETR_EXTERNAL: only get outer contours (ignore holes)
      // CHAIN_APPROX_SIMPLE: compress contour points to save memory
      const contours = new cv.MatVector();
      const hierarchy = new cv.Mat();
      cv.findContours(morphed, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

      console.log(`Found ${contours.size()} contours`);

      const detections: DetectedShape[] = [];

      for (let i = 0; i < contours.size(); i++) {
        const contour = contours.get(i);
        const area = cv.contourArea(contour);

        console.log(`Contour ${i}: area=${area.toFixed(0)}, imageArea=${W * H}`);

        // Filter by area - exclude very small and very large (background)
        // Use adaptive threshold: 0.3% of image area or minimum 100px
        const minArea = Math.max(100, (W * H) * 0.003);
        if (area < minArea || area > 0.8 * W * H) {
          console.log(`  -> Filtered out (too small or too large, minArea=${minArea.toFixed(0)})`);
          contour.delete();
          continue;
        }

        const perimeter = cv.arcLength(contour, true);

        // Try multiple epsilon values for better shape detection
        const approxes = [];
        for (const epsMultiplier of [0.01, 0.015, 0.02, 0.025, 0.03]) {
          const approx = new cv.Mat();
          const epsilon = epsMultiplier * perimeter;
          cv.approxPolyDP(contour, approx, epsilon, true);
          approxes.push({ approx, nv: approx.rows, eps: epsMultiplier });
        }

        // Prefer specific vertex counts: 3 (triangle), 4 (rectangle), 5 (pentagon), 10 (star)
        let bestApprox =
          approxes.find(a => a.nv === 3) ||  // Triangle
          approxes.find(a => a.nv === 10) || // Star
          approxes.find(a => a.nv === 5) ||  // Pentagon
          approxes.find(a => a.nv === 4) ||  // Rectangle
          approxes[2]; // default to 0.02

        const approx = bestApprox.approx;

        // Clean up unused approximations
        for (const a of approxes) {
          if (a.approx !== approx) a.approx.delete();
        }

        // Get convex hull
        const hull = new cv.Mat();
        cv.convexHull(contour, hull);

        // Classify shape
        const result = classifyShape(contour, approx, area, perimeter, hull);

        console.log(`Contour ${i}: nv=${approx.rows}, area=${area.toFixed(0)}, result=${result ? result.type : 'null'}`);

        if (result) {
          // Get bounding box
          const rect = cv.boundingRect(contour);

          // Get moments for center
          const moments = cv.moments(contour);
          const cx = moments.m10 / moments.m00;
          const cy = moments.m01 / moments.m00;

          detections.push({
            type: result.type,
            confidence: result.confidence,
            boundingBox: {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
            },
            center: { x: Math.round(cx), y: Math.round(cy) },
            area: Math.round(area),
          });
        }

        approx.delete();
        hull.delete();
        contour.delete();
      }

      contours.delete();
      hierarchy.delete();

      // Apply NMS
      const final = nmsByIoU(detections, 0.3);

      const processingTime = performance.now() - startTime;

      console.log(`Detection complete: found ${final.length} shapes in ${processingTime.toFixed(2)}ms`);

      return {
        shapes: final,
        processingTime,
        imageWidth: W,
        imageHeight: H,
      };
    } catch (error) {
      console.error("Error during OpenCV detection:", error);
      throw error;
    } finally {
      if (src) src.delete();
      if (gray) gray.delete();
      if (binary) binary.delete();
      if (morphed) morphed.delete();
    }
  }

  loadImage(file: File): Promise<ImageData> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.canvas.width = img.width;
        this.canvas.height = img.height;
        this.ctx.drawImage(img, 0, 0);
        const imageData = this.ctx.getImageData(0, 0, img.width, img.height);
        resolve(imageData);
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }
}
