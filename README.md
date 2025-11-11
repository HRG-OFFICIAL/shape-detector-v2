# Shape Detector v2 - OpenCV Learning Project

A personal project for learning image processing and computer vision using OpenCV. This project explores shape detection algorithms, contour analysis, and geometric classification techniques.

## About This Project

This is a hands-on learning project to understand computer vision fundamentals through practical implementation. The goal is to detect and classify geometric shapes in images using OpenCV's powerful image processing capabilities.

## What I'm Learning

- Image preprocessing techniques (grayscale conversion, blurring, thresholding)
- Edge detection algorithms (Canny, Sobel)
- Contour detection and analysis
- Shape approximation using polygon fitting
- Geometric property calculations (area, perimeter, aspect ratio)
- Bounding box computation
- Real-time image processing in the browser

## Setup Instructions

### Prerequisites

- Node.js (version 16 or higher)
- npm or yarn package manager

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## Project Structure

```
shape-detector-v2/
├── src/
│   ├── main.ts          # Main shape detection implementation
│   └── style.css        # UI styling
├── test-images/         # Sample images for testing
├── index.html          # Web interface
└── README.md           # Project documentation
```

## Features

### Shape Detection
- Detects circles, triangles, rectangles, squares, and polygons
- Handles multiple shapes in a single image
- Works with various shape sizes and orientations

### Image Processing Pipeline
1. **Preprocessing**: Convert to grayscale and apply Gaussian blur
2. **Edge Detection**: Use Canny edge detection to find boundaries
3. **Contour Finding**: Identify closed contours in the image
4. **Shape Classification**: Analyze geometric properties to classify shapes
5. **Result Visualization**: Draw bounding boxes and labels on detected shapes

## Learning Resources

### OpenCV Concepts Explored
- `cv.cvtColor()` - Color space conversion
- `cv.GaussianBlur()` - Noise reduction
- `cv.Canny()` - Edge detection
- `cv.findContours()` - Contour detection
- `cv.approxPolyDP()` - Polygon approximation
- `cv.boundingRect()` - Bounding box calculation
- `cv.contourArea()` - Area computation

### Key Algorithms
- **Canny Edge Detection**: Multi-stage algorithm for detecting edges
- **Douglas-Peucker Algorithm**: Simplifies contours to polygons
- **Contour Analysis**: Using vertex count and geometric ratios for classification

## Usage

1. Open the web interface in your browser
2. Upload an image or use the test images
3. View detected shapes with bounding boxes and labels
4. Experiment with different images to test accuracy

## Notes & Observations

This section documents my learning journey and observations while building this project.

### Challenges Faced
- Distinguishing between squares and rectangles based on aspect ratio
- Handling noisy images and imperfect shapes
- Balancing detection sensitivity vs. false positives

### What Worked Well
- Gaussian blur significantly improved edge detection
- Polygon approximation effectively simplified contour analysis
- Aspect ratio proved reliable for square/rectangle classification

## Technologies Used

- TypeScript
- OpenCV.js (OpenCV for JavaScript)
- Vite (Build tool)
- HTML5 Canvas API

## License

Personal learning project - feel free to use and modify for your own learning purposes


