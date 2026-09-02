<<<<<<< HEAD
# 🔬 LeishScan — AI-Powered Leishmaniasis Detection

> A full-stack web application that uses machine learning to detect Leishmaniasis parasites from microscopy images. Upload a cell image, and the system classifies it as **Infected** or **Uninfected** in real time.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Training the Model](#training-the-model)
  - [Running the Application](#running-the-application)
- [How It Works](#how-it-works)
  - [ML Pipeline](#ml-pipeline)
  - [Feature Extraction](#feature-extraction)
  - [Model Details](#model-details)
- [API Reference](#api-reference)
- [Dataset](#dataset)
- [Model Performance](#model-performance)
- [License](#license)

---

## Overview

**LeishScan** is a major project that combines a **pure-Python machine learning backend** with a **modern React frontend** to provide an accessible diagnostic tool for Leishmaniasis — a parasitic disease transmitted by sandfly bites that affects millions worldwide.

The system uses a **Linear SVM (Support Vector Machine)** classifier trained on microscopy images to distinguish between infected and uninfected cell samples, achieving **~91% accuracy** on the test set.

---

## Features

- 🖼️ **Image Upload & Analysis** — Drag-and-drop or click to upload microscopy images for instant classification
- 🤖 **Real-Time Prediction** — Get infected/uninfected results with confidence scores in milliseconds
- 📊 **Confidence Visualization** — Interactive confidence arc display for prediction certainty
- 📄 **PDF Report Generation** — Export detailed diagnostic reports using jsPDF
- 🎨 **Modern UI** — Responsive React interface with smooth animations (Framer Motion)
- 🧠 **Pure Python ML** — No heavy dependencies like NumPy/SciPy — uses only Pillow for image processing
- 🔌 **REST API** — Lightweight HTTP prediction server with CORS support

---

## Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** | UI framework |
| **Vite 5** | Build tool & dev server |
| **Tailwind CSS 3** | Utility-first styling |
| **Framer Motion** | Animations & transitions |
| **Lucide React** | Icon library |
| **jsPDF** | Client-side PDF report generation |

### Backend
| Technology | Purpose |
|---|---|
| **Python** (stdlib) | Prediction server (no Flask required) |
| **Pillow (PIL)** | Image loading & preprocessing |
| **Custom SVM** | Pure Python Linear SVM with SGD optimization |

---

## Project Structure

```
leishscan/
├── public/                     # Static assets
│   ├── favicon.svg
│   ├── icons.svg
│   └── images/                 # UI images
├── src/
│   ├── App.jsx                 # Root application component
│   ├── main.jsx                # React entry point
│   ├── index.css               # Global styles
│   ├── components/
│   │   ├── Navbar.jsx          # Navigation bar
│   │   ├── Hero.jsx            # Landing hero section
│   │   ├── DiagnoseSection.jsx # Main diagnosis interface
│   │   ├── UploadZone.jsx      # Image upload (drag & drop)
│   │   ├── ResultCard.jsx      # Prediction result display
│   │   ├── ConfidenceArc.jsx   # Confidence score visualization
│   │   ├── AboutSection.jsx    # About the disease & project
│   │   ├── HowItWorks.jsx      # Step-by-step usage guide
│   │   ├── StatCard.jsx        # Statistics display card
│   │   ├── TabPanel.jsx        # Tabbed content panel
│   │   └── Footer.jsx          # Page footer
│   ├── hooks/
│   │   └── usePrediction.js    # Custom hook for prediction API calls
│   ├── utils/
│   │   ├── fileValidation.js   # Image file type/size validation
│   │   └── formatters.js       # Data formatting utilities
│   └── datasets/
│       └── leishmaniasis/      # Training dataset
│           ├── Positive/       # 138 infected cell images
│           └── Negative/       # 154 uninfected cell images
├── model/
│   ├── svm_model.json          # Trained SVM model weights & scaler
│   └── model_metadata.json     # Model metrics & configuration
├── train_model.py              # Model training script
├── predict_server.py           # HTTP prediction API server
├── index.html                  # Standalone HTML version
├── script.js                   # Standalone JS logic
├── styles.css                  # Standalone CSS styles
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18 and **npm**
- **Python** ≥ 3.8
- **Pillow** (Python imaging library)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd major_project
   ```

2. **Install frontend dependencies**
   ```bash
   npm install
   ```

3. **Install Python dependencies**
   ```bash
   pip install pillow
   ```

### Training the Model

> **Note:** A pre-trained model is already included in the `model/` directory. Re-training is only needed if you modify the dataset or feature extraction.

```bash
python train_model.py
```

The training script will:
1. Load images from `src/datasets/leishmaniasis/`
2. Extract 138 features per image (color histograms, gradients, texture, spatial)
3. Perform hyperparameter search over C and learning rate
4. Train a Linear SVM with SGD optimization
5. Run 5-fold cross-validation
6. Save the trained model to `model/svm_model.json`

### Running the Application

You need to start **both** the prediction server and the frontend dev server:

1. **Start the prediction server** (Terminal 1)
   ```bash
   python predict_server.py
   ```
   The API server runs at `http://localhost:5000`

2. **Start the frontend dev server** (Terminal 2)
   ```bash
   npm run dev
   ```
   The app opens at `http://localhost:5173` (default Vite port)

3. Open the app in your browser and upload a microscopy image to get a prediction.

---

## How It Works

### ML Pipeline

```
Image Upload → Resize (64×64) → Feature Extraction → StandardScaler → SVM Prediction → Result
```

### Feature Extraction

Each image is processed into a **138-dimensional feature vector**:

| Feature Group | Count | Description |
|---|---|---|
| Color Histograms | 96 | 32 bins × 3 channels (R, G, B), normalized |
| Channel Statistics | 9 | Mean, std, median per channel |
| Gradient Statistics | 3 | Mean, std, max of gradient magnitudes |
| Gradient Histogram | 9 | 9 orientation bins (HOG-like) |
| Texture Features | 5 | Local contrast (mean, std) + energy per channel |
| Spatial Features | 16 | Mean intensity in a 4×4 grid |

### Model Details

- **Algorithm:** Linear SVM with Stochastic Gradient Descent (SGD)
- **Loss Function:** Hinge loss + L2 regularization
- **Probability Estimation:** Sigmoid calibration on decision function
- **Implementation:** Entirely in pure Python (no NumPy/SciPy/scikit-learn)
- **Hyperparameter Search:** Grid search over C ∈ {0.01, 0.1, 1.0, 10.0} and lr ∈ {0.01, 0.001, 0.0005}
- **Early Stopping:** Patience of 50 epochs with minimum improvement threshold

---

## API Reference

### `POST /predict`

Upload an image for classification.

**Request:** `multipart/form-data` with an image file field

**Response:**
```json
{
  "prediction": "infected",
  "confidence": 0.9523,
  "model": "Linear SVM (SGD)",
  "model_version": "v1.0",
  "inference_time_ms": 42.3,
  "timestamp": "2026-07-17T20:30:00"
}
```

### `GET /health`

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "model": "Linear SVM (SGD)",
  "version": "v1.0",
  "accuracy": 0.9123
}
```

### `GET /model-info`

Returns detailed model metadata including dataset stats and performance metrics.

---

## Dataset

The model is trained on the **Leishmaniasis microscopy dataset** located in `src/datasets/leishmaniasis/`:

| Class | Label | Count |
|---|---|---|
| **Positive** (Infected) | 1 | 138 images |
| **Negative** (Uninfected) | 0 | 154 images |
| **Total** | — | 292 images |

- **Split:** 80% train (235 samples) / 20% test (57 samples), stratified
- **Image format:** JPEG, PNG, TIFF
- **Preprocessing:** Resized to 64×64 pixels with Lanczos resampling

---

## Model Performance

| Metric | Value |
|---|---|
| **Test Accuracy** | 91.23% |
| **F1 Score** | 0.8980 |
| **Precision** | 1.0000 |
| **Recall** | 0.8148 |
| **CV Accuracy (5-fold)** | 91.46% ± 1.74% |

### Confusion Matrix

|  | Predicted Negative | Predicted Positive |
|---|---|---|
| **Actual Negative** | 30 | 0 |
| **Actual Positive** | 5 | 22 |

- **Zero false positives** — the model never incorrectly labels a healthy sample as infected
- 5 false negatives out of 27 positive test samples

---

## Scripts Reference

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build production bundle |
| `npm run preview` | Preview production build |
| `python train_model.py` | Train/retrain the SVM model |
| `python predict_server.py` | Start the prediction API server on port 5000 |

---

## License

This project was developed as a major academic project for Leishmaniasis detection research.
=======
# LeishScan
>>>>>>> e90b309b09efbf3377e38ccec2f106832f5a781d
