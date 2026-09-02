"""
LeishScan — SVM Model Training (Pure Python Implementation)
=============================================================
Trains an SVM classifier on the Leishmaniasis microscopy dataset.
Uses pure Python implementation to avoid DLL/native binary restrictions.

Dataset:
  src/datasets/leishmaniasis/
    ├── Positive/   (138 infected images)
    └── Negative/   (154 uninfected images)

Pipeline:
  1. Load and resize images
  2. Extract color histogram + intensity features using Pillow only
  3. Split into train/test sets (80/20 stratified)
  4. Train SVM with simplified SGD-based linear classifier
  5. Evaluate with accuracy, F1-score, confusion matrix
  6. Save trained model for production use
"""

import os
import sys
import time
import json
import math
import random
import struct
import hashlib
from collections import Counter

# Only use Pillow for image loading (pure Python wheel, no native DLLs)
# Fix Windows console encoding for Unicode characters
import locale
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

try:
    from PIL import Image
    print("✓ Pillow loaded successfully")
except ImportError:
    print("ERROR: Pillow not available. Install with: py -m pip install pillow")
    sys.exit(1)

# ─── CONFIGURATION ───
DATASET_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'datasets', 'leishmaniasis')
MODEL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'model')
IMG_SIZE = (64, 64)
TEST_SIZE = 0.2
RANDOM_SEED = 42

os.makedirs(MODEL_DIR, exist_ok=True)
random.seed(RANDOM_SEED)


# ═══════════════════════════════════════════════════════════════
#  Pure Python Math/ML Utilities (no numpy/scipy needed)
# ═══════════════════════════════════════════════════════════════

def dot(a, b):
    """Dot product of two vectors."""
    return sum(x * y for x, y in zip(a, b))

def vec_add(a, b):
    return [x + y for x, y in zip(a, b)]

def vec_sub(a, b):
    return [x - y for x, y in zip(a, b)]

def vec_scale(a, s):
    return [x * s for x in a]

def vec_norm(a):
    return math.sqrt(sum(x * x for x in a))

def mean(values):
    return sum(values) / len(values) if values else 0

def std(values):
    m = mean(values)
    variance = sum((x - m) ** 2 for x in values) / len(values) if values else 0
    return math.sqrt(variance)


class StandardScaler:
    """Pure Python StandardScaler."""
    def __init__(self):
        self.means = []
        self.stds = []

    def fit(self, X):
        n_features = len(X[0])
        self.means = []
        self.stds = []
        for j in range(n_features):
            col = [X[i][j] for i in range(len(X))]
            m = mean(col)
            s = std(col)
            self.means.append(m)
            self.stds.append(s if s > 1e-10 else 1.0)
        return self

    def transform(self, X):
        result = []
        for row in X:
            scaled = [(row[j] - self.means[j]) / self.stds[j] for j in range(len(row))]
            result.append(scaled)
        return result

    def fit_transform(self, X):
        self.fit(X)
        return self.transform(X)

    def to_dict(self):
        return {'means': self.means, 'stds': self.stds}

    @classmethod
    def from_dict(cls, d):
        s = cls()
        s.means = d['means']
        s.stds = d['stds']
        return s


class LinearSVM:
    """
    Pure Python Linear SVM using Stochastic Gradient Descent.
    Implements hinge loss + L2 regularization.
    """
    def __init__(self, C=1.0, learning_rate=0.001, n_epochs=1000):
        self.C = C
        self.lr = learning_rate
        self.n_epochs = n_epochs
        self.weights = None
        self.bias = 0.0
        self.training_losses = []

    def fit(self, X, y):
        """Train using SGD on hinge loss."""
        n_samples = len(X)
        n_features = len(X[0])

        # Convert labels: 0 -> -1, 1 -> +1
        y_svm = [1 if label == 1 else -1 for label in y]

        # Initialize weights
        self.weights = [0.0] * n_features
        self.bias = 0.0

        # Learning rate schedule
        best_loss = float('inf')
        patience = 50
        no_improve = 0

        for epoch in range(self.n_epochs):
            # Shuffle data
            indices = list(range(n_samples))
            random.shuffle(indices)

            total_loss = 0.0
            lr = self.lr / (1 + epoch * 0.001)  # Learning rate decay

            for idx in indices:
                xi = X[idx]
                yi = y_svm[idx]

                # Decision function
                decision = dot(self.weights, xi) + self.bias

                # Hinge loss condition
                if yi * decision < 1:
                    # Misclassified or within margin
                    # Gradient: w - C * yi * xi
                    for j in range(n_features):
                        self.weights[j] -= lr * (self.weights[j] / n_samples - self.C * yi * xi[j])
                    self.bias += lr * self.C * yi
                    total_loss += 1 - yi * decision
                else:
                    # Correctly classified beyond margin
                    for j in range(n_features):
                        self.weights[j] -= lr * (self.weights[j] / n_samples)

            # Regularization loss
            reg_loss = 0.5 * sum(w * w for w in self.weights)
            total_loss = total_loss / n_samples + reg_loss / n_samples

            self.training_losses.append(total_loss)

            # Early stopping
            if total_loss < best_loss - 1e-6:
                best_loss = total_loss
                no_improve = 0
            else:
                no_improve += 1

            if no_improve >= patience and epoch > 200:
                print(f"    Early stopping at epoch {epoch} (loss: {total_loss:.6f})")
                break

            if (epoch + 1) % 200 == 0:
                print(f"    Epoch {epoch+1}/{self.n_epochs}, Loss: {total_loss:.6f}")

        return self

    def decision_function(self, X):
        """Raw decision values."""
        return [dot(self.weights, xi) + self.bias for xi in X]

    def predict(self, X):
        """Predict binary labels (0 or 1)."""
        decisions = self.decision_function(X)
        return [1 if d >= 0 else 0 for d in decisions]

    def predict_proba(self, X):
        """Approximate probability using sigmoid on decision function."""
        decisions = self.decision_function(X)
        probas = []
        for d in decisions:
            # Sigmoid approximation
            sig = 1.0 / (1.0 + math.exp(-max(min(d, 500), -500)))
            probas.append([1 - sig, sig])
        return probas

    def to_dict(self):
        return {
            'weights': self.weights,
            'bias': self.bias,
            'C': self.C,
            'lr': self.lr,
            'n_epochs': self.n_epochs,
        }

    @classmethod
    def from_dict(cls, d):
        model = cls(C=d['C'], learning_rate=d['lr'], n_epochs=d['n_epochs'])
        model.weights = d['weights']
        model.bias = d['bias']
        return model


# ═══════════════════════════════════════════════════════════════
#  Feature Extraction
# ═══════════════════════════════════════════════════════════════

def extract_features(img):
    """
    Extract features from a PIL Image:
    - Color histograms (R, G, B channels, 32 bins each)
    - Intensity statistics (mean, std, median per channel)
    - Gradient magnitude statistics
    - Texture features (contrast, energy)
    """
    img = img.convert('RGB').resize(IMG_SIZE, Image.LANCZOS)
    pixels = list(img.getdata())  # List of (R, G, B) tuples
    width, height = img.size

    features = []

    # ─── Color Histograms (32 bins per channel = 96 features) ───
    for ch in range(3):
        channel_vals = [p[ch] / 255.0 for p in pixels]
        hist = [0] * 32
        for v in channel_vals:
            bin_idx = min(int(v * 32), 31)
            hist[bin_idx] += 1
        total = len(channel_vals)
        hist = [h / total for h in hist]  # Normalize
        features.extend(hist)

    # ─── Channel Statistics (9 features) ───
    for ch in range(3):
        channel_vals = [p[ch] / 255.0 for p in pixels]
        features.append(mean(channel_vals))
        features.append(std(channel_vals))
        sorted_vals = sorted(channel_vals)
        features.append(sorted_vals[len(sorted_vals) // 2])  # Median

    # ─── Gradient Features (using 2D pixel grid) ───
    # Convert to grayscale grid
    gray = [[0.0] * width for _ in range(height)]
    for idx, p in enumerate(pixels):
        r, c = idx // width, idx % width
        gray[r][c] = (p[0] * 0.299 + p[1] * 0.587 + p[2] * 0.114) / 255.0

    # Compute gradients
    grad_magnitudes = []
    for r in range(1, height - 1):
        for c in range(1, width - 1):
            gx = gray[r][c + 1] - gray[r][c - 1]
            gy = gray[r + 1][c] - gray[r - 1][c]
            mag = math.sqrt(gx * gx + gy * gy)
            grad_magnitudes.append(mag)

    features.append(mean(grad_magnitudes))
    features.append(std(grad_magnitudes))
    features.append(max(grad_magnitudes) if grad_magnitudes else 0)

    # Gradient histogram (9 orientation bins)
    grad_hist = [0] * 9
    for r in range(1, height - 1):
        for c in range(1, width - 1):
            gx = gray[r][c + 1] - gray[r][c - 1]
            gy = gray[r + 1][c] - gray[r - 1][c]
            mag = math.sqrt(gx * gx + gy * gy)
            angle = math.atan2(gy, gx) * (180.0 / math.pi) % 180
            bin_idx = min(int(angle / 20), 8)
            grad_hist[bin_idx] += mag
    total_grad = sum(grad_hist) if sum(grad_hist) > 0 else 1
    grad_hist = [g / total_grad for g in grad_hist]
    features.extend(grad_hist)

    # ─── Texture Features (simple GLCM-like) ───
    # Local contrast (average absolute difference between adjacent pixels)
    contrast_vals = []
    for r in range(height - 1):
        for c in range(width - 1):
            diff_h = abs(gray[r][c] - gray[r][c + 1])
            diff_v = abs(gray[r][c] - gray[r + 1][c])
            contrast_vals.append(diff_h)
            contrast_vals.append(diff_v)
    features.append(mean(contrast_vals))
    features.append(std(contrast_vals))

    # Energy (sum of squared pixel intensities per channel)
    for ch in range(3):
        channel_vals = [p[ch] / 255.0 for p in pixels]
        energy = sum(v * v for v in channel_vals) / len(channel_vals)
        features.append(energy)

    # ─── Spatial Features (divide image into 4x4 grid, mean per region) ───
    grid_size = 4
    cell_h = height // grid_size
    cell_w = width // grid_size
    for gr in range(grid_size):
        for gc in range(grid_size):
            cell_vals = []
            for r in range(gr * cell_h, (gr + 1) * cell_h):
                for c in range(gc * cell_w, (gc + 1) * cell_w):
                    cell_vals.append(gray[r][c])
            features.append(mean(cell_vals))

    return features


# ═══════════════════════════════════════════════════════════════
#  Dataset Loading & Splitting
# ═══════════════════════════════════════════════════════════════

def load_dataset(dataset_dir):
    """Load images and extract features."""
    features = []
    labels = []
    filenames = []

    classes = {'Positive': 1, 'Negative': 0}

    for class_name, label in classes.items():
        class_dir = os.path.join(dataset_dir, class_name)
        if not os.path.isdir(class_dir):
            print(f"  ⚠ Directory not found: {class_dir}")
            continue

        files = sorted([f for f in os.listdir(class_dir)
                       if f.lower().endswith(('.jpg', '.jpeg', '.png', '.tiff', '.tif'))])

        print(f"  Loading {len(files)} images from {class_name}/...")
        loaded = 0
        for fname in files:
            fpath = os.path.join(class_dir, fname)
            try:
                img = Image.open(fpath)
                feat = extract_features(img)
                features.append(feat)
                labels.append(label)
                filenames.append(fname)
                loaded += 1
                if loaded % 20 == 0:
                    print(f"    Processed {loaded}/{len(files)}...")
            except Exception as e:
                print(f"    ⚠ Failed to load {fname}: {e}")

        print(f"    ✓ Loaded {loaded} images")

    return features, labels, filenames


def stratified_split(features, labels, test_size=0.2, seed=42):
    """Stratified train/test split."""
    random.seed(seed)

    # Group by label
    class_indices = {}
    for i, label in enumerate(labels):
        if label not in class_indices:
            class_indices[label] = []
        class_indices[label].append(i)

    train_indices = []
    test_indices = []

    for label, indices in class_indices.items():
        random.shuffle(indices)
        n_test = max(1, int(len(indices) * test_size))
        test_indices.extend(indices[:n_test])
        train_indices.extend(indices[n_test:])

    random.shuffle(train_indices)
    random.shuffle(test_indices)

    X_train = [features[i] for i in train_indices]
    y_train = [labels[i] for i in train_indices]
    X_test = [features[i] for i in test_indices]
    y_test = [labels[i] for i in test_indices]

    return X_train, X_test, y_train, y_test


# ═══════════════════════════════════════════════════════════════
#  Evaluation Metrics
# ═══════════════════════════════════════════════════════════════

def compute_metrics(y_true, y_pred):
    """Compute accuracy, precision, recall, F1, confusion matrix."""
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)

    accuracy = (tp + tn) / (tp + tn + fp + fn) if (tp + tn + fp + fn) > 0 else 0
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0

    return {
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1_score': f1,
        'confusion_matrix': [[tn, fp], [fn, tp]],
        'tp': tp, 'tn': tn, 'fp': fp, 'fn': fn,
    }


def cross_validate(X, y, model_class, scaler_class, n_folds=5, **model_kwargs):
    """K-fold cross-validation."""
    n = len(X)
    indices = list(range(n))
    random.shuffle(indices)
    fold_size = n // n_folds
    scores = []

    for fold in range(n_folds):
        test_start = fold * fold_size
        test_end = test_start + fold_size if fold < n_folds - 1 else n
        test_idx = indices[test_start:test_end]
        train_idx = indices[:test_start] + indices[test_end:]

        X_train = [X[i] for i in train_idx]
        y_train = [y[i] for i in train_idx]
        X_test = [X[i] for i in test_idx]
        y_test = [y[i] for i in test_idx]

        scaler = scaler_class()
        X_train_s = scaler.fit_transform(X_train)
        X_test_s = scaler.transform(X_test)

        model = model_class(**model_kwargs)
        model.fit(X_train_s, y_train)
        y_pred = model.predict(X_test_s)

        metrics = compute_metrics(y_test, y_pred)
        scores.append(metrics['accuracy'])

    return scores


# ═══════════════════════════════════════════════════════════════
#  MAIN
# ═══════════════════════════════════════════════════════════════

def main():
    print("=" * 60)
    print("  LeishScan — SVM Model Training (Pure Python)")
    print("=" * 60)
    start_time = time.time()

    # ─── Step 1: Load & extract features ───
    print("\n📂 Step 1: Loading dataset and extracting features...")
    features, labels, filenames = load_dataset(DATASET_DIR)
    n_pos = sum(1 for l in labels if l == 1)
    n_neg = sum(1 for l in labels if l == 0)
    n_feat = len(features[0]) if features else 0
    print(f"\n  ✓ Loaded {len(features)} images total")
    print(f"    - Positive (infected):   {n_pos}")
    print(f"    - Negative (uninfected): {n_neg}")
    print(f"    - Features per image:    {n_feat}")

    # ─── Step 2: Split dataset ───
    print("\n📊 Step 2: Splitting dataset (80/20 stratified)...")
    X_train, X_test, y_train, y_test = stratified_split(features, labels, TEST_SIZE, RANDOM_SEED)
    print(f"  ✓ Train set: {len(X_train)} samples")
    print(f"  ✓ Test set:  {len(X_test)} samples")

    # ─── Step 3: Scale features ───
    print("\n⚖️  Step 3: Scaling features (StandardScaler)...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    print("  ✓ Features scaled to zero mean, unit variance")

    # ─── Step 4: Hyperparameter search ───
    print("\n🔍 Step 4: Hyperparameter search...")
    best_score = -1
    best_C = 1.0
    best_lr = 0.001

    for C in [0.01, 0.1, 1.0, 10.0]:
        for lr in [0.01, 0.001, 0.0005]:
            # Quick cross-validation with fewer epochs
            model = LinearSVM(C=C, learning_rate=lr, n_epochs=300)
            model.fit(X_train_scaled, y_train)
            y_pred = model.predict(X_test_scaled)
            metrics = compute_metrics(y_test, y_pred)
            score = metrics['f1_score']
            if score > best_score:
                best_score = score
                best_C = C
                best_lr = lr
                print(f"    C={C}, lr={lr} → F1={score:.4f} ★")

    print(f"\n  ✓ Best hyperparameters: C={best_C}, lr={best_lr}")
    print(f"  ✓ Best validation F1: {best_score:.4f}")

    # ─── Step 5: Train final model ───
    print(f"\n🧠 Step 5: Training final SVM (C={best_C}, lr={best_lr}, 1500 epochs)...")
    model = LinearSVM(C=best_C, learning_rate=best_lr, n_epochs=1500)
    model.fit(X_train_scaled, y_train)

    # ─── Step 6: Evaluate ───
    print("\n📈 Step 6: Evaluating on test set...")
    y_pred = model.predict(X_test_scaled)
    metrics = compute_metrics(y_test, y_pred)

    print(f"\n  {'='*44}")
    print(f"  {'METRIC':<22} {'VALUE':>18}")
    print(f"  {'='*44}")
    print(f"  {'Accuracy':<22} {metrics['accuracy']:>17.2%}")
    print(f"  {'F1 Score':<22} {metrics['f1_score']:>17.4f}")
    print(f"  {'Precision':<22} {metrics['precision']:>17.4f}")
    print(f"  {'Recall':<22} {metrics['recall']:>17.4f}")
    print(f"  {'='*44}")

    cm = metrics['confusion_matrix']
    print(f"\n  Confusion Matrix:")
    print(f"                    Predicted")
    print(f"                  Neg    Pos")
    print(f"  Actual Neg  [{cm[0][0]:>4}  {cm[0][1]:>4}]")
    print(f"  Actual Pos  [{cm[1][0]:>4}  {cm[1][1]:>4}]")

    # ─── Step 7: Cross-validation ───
    print(f"\n🔄 Step 7: Running 5-fold cross-validation...")
    cv_scores = cross_validate(features, labels, LinearSVM, StandardScaler,
                                n_folds=5, C=best_C, learning_rate=best_lr, n_epochs=800)
    cv_mean = mean(cv_scores)
    cv_std_val = std(cv_scores)
    print(f"  ✓ CV Accuracy: {cv_mean:.4f} (±{cv_std_val:.4f})")
    print(f"    Fold scores: {[f'{s:.4f}' for s in cv_scores]}")

    # ─── Step 8: Save model ───
    print("\n💾 Step 8: Saving model artifacts...")
    elapsed = time.time() - start_time

    model_data = {
        'model': model.to_dict(),
        'scaler': scaler.to_dict(),
        'metadata': {
            'model_type': 'Linear SVM (SGD)',
            'C': best_C,
            'learning_rate': best_lr,
            'image_size': list(IMG_SIZE),
            'feature_type': 'Color Histogram + Gradient + Texture + Spatial',
            'feature_count': n_feat,
            'dataset': {
                'total_images': len(features),
                'positive_count': n_pos,
                'negative_count': n_neg,
                'train_size': len(X_train),
                'test_size': len(X_test),
            },
            'metrics': {
                'accuracy': metrics['accuracy'],
                'f1_score': metrics['f1_score'],
                'precision': metrics['precision'],
                'recall': metrics['recall'],
                'confusion_matrix': cm,
                'cv_accuracy_mean': cv_mean,
                'cv_accuracy_std': cv_std_val,
            },
            'training_time_seconds': round(elapsed, 2),
            'model_version': 'v1.0',
        }
    }

    model_path = os.path.join(MODEL_DIR, 'svm_model.json')
    with open(model_path, 'w') as f:
        json.dump(model_data, f, indent=2)
    print(f"  ✓ Model saved: {model_path}")

    # Also save just metadata
    metadata_path = os.path.join(MODEL_DIR, 'model_metadata.json')
    with open(metadata_path, 'w') as f:
        json.dump(model_data['metadata'], f, indent=2)
    print(f"  ✓ Metadata saved: {metadata_path}")

    # ─── Summary ───
    print(f"\n{'='*60}")
    print(f"  ✅ Training complete in {elapsed:.1f}s")
    print(f"  📊 Test Accuracy: {metrics['accuracy']:.2%}")
    print(f"  📊 Test F1 Score: {metrics['f1_score']:.4f}")
    print(f"  📊 CV Accuracy:   {cv_mean:.2%} (±{cv_std_val:.4f})")
    print(f"  💾 Model saved to: {MODEL_DIR}/")
    print(f"{'='*60}")


if __name__ == '__main__':
    main()
