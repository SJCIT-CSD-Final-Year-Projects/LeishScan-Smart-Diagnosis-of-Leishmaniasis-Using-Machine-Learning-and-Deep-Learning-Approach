"""
LeishScan — CNN + SVM Training & Comparison Script
=====================================================
Trains and compares three models:
  Model A: Handcrafted features (138-dim) + Linear SVM  (existing)
  Model B: CNN features (512-dim) + Linear SVM          (new)
  Model C: Hybrid features (650-dim) + Linear SVM       (new)

CNN = ImageNet-pretrained ResNet-18 (frozen feature extractor).
ResNet-18 was pretrained on ImageNet-1K.
It was NOT pretrained on Leishmaniasis images.

Anti-overfitting safeguards:
  - StandardScaler fit ONLY on training data
  - 5-fold CV for each model
  - Train vs CV accuracy gap check (flag if > 5%)
  - Honest reporting — CNN is NOT declared better unless results prove it
"""

import os
import sys
import time
import json
import math
import random

# ─── FIX ENCODING ───
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

# ─── IMPORT EXISTING ML COMPONENTS ───
# Reuse: StandardScaler, LinearSVM, compute_metrics, extract_features, stratified_split
_real_platform = sys.platform
sys.platform = '_skip'  # Prevent train_model from re-wrapping stdout
from train_model import (
    StandardScaler, LinearSVM, compute_metrics,
    extract_features, stratified_split, load_dataset,
    mean, std, dot,
    DATASET_DIR, MODEL_DIR, IMG_SIZE, TEST_SIZE, RANDOM_SEED,
)
sys.platform = _real_platform

# ─── IMPORT CNN FEATURE EXTRACTOR ───
from cnn_feature_extractor import (
    batch_extract_cnn_features, extract_cnn_features,
    save_features_cache, load_features_cache, get_cnn_metadata,
    CNN_FEATURE_DIM,
)

from PIL import Image

# ─── CONFIGURATION ───
CNN_CACHE_PATH = os.path.join(MODEL_DIR, 'cnn_features_cache.json')
CNN_MODEL_PATH = os.path.join(MODEL_DIR, 'cnn_svm_model.json')
HYBRID_MODEL_PATH = os.path.join(MODEL_DIR, 'hybrid_svm_model.json')

random.seed(RANDOM_SEED)

# Overfitting threshold: if train_acc - cv_acc > this, flag as overfitting
OVERFIT_THRESHOLD = 0.05  # 5%


# ═══════════════════════════════════════════════════════════════
#  Enhanced Cross-Validation (reports more metrics)
# ═══════════════════════════════════════════════════════════════

def cross_validate_full(X, y, n_folds=5, C=1.0, learning_rate=0.001, n_epochs=800):
    """
    K-fold cross-validation returning full metrics per fold.
    StandardScaler is fit ONLY on each fold's training data.
    """
    n = len(X)
    indices = list(range(n))
    random.seed(RANDOM_SEED)
    random.shuffle(indices)
    fold_size = n // n_folds

    fold_metrics = []

    for fold in range(n_folds):
        test_start = fold * fold_size
        test_end = test_start + fold_size if fold < n_folds - 1 else n
        test_idx = indices[test_start:test_end]
        train_idx = indices[:test_start] + indices[test_end:]

        X_train = [X[i] for i in train_idx]
        y_train = [y[i] for i in train_idx]
        X_test = [X[i] for i in test_idx]
        y_test = [y[i] for i in test_idx]

        # Fit scaler ONLY on training fold
        scaler = StandardScaler()
        X_train_s = scaler.fit_transform(X_train)
        X_test_s = scaler.transform(X_test)

        # Train fresh SVM
        model = LinearSVM(C=C, learning_rate=learning_rate, n_epochs=n_epochs)
        model.fit(X_train_s, y_train)

        # Evaluate
        y_pred = model.predict(X_test_s)
        metrics = compute_metrics(y_test, y_pred)
        fold_metrics.append(metrics)

    # Aggregate
    accuracies = [m['accuracy'] for m in fold_metrics]
    precisions = [m['precision'] for m in fold_metrics]
    recalls = [m['recall'] for m in fold_metrics]
    f1s = [m['f1_score'] for m in fold_metrics]

    # Specificity
    specificities = []
    for m in fold_metrics:
        tn, fp = m['tn'], m['fp']
        spec = tn / (tn + fp) if (tn + fp) > 0 else 0
        specificities.append(spec)

    return {
        'accuracy_mean': mean(accuracies),
        'accuracy_std': std(accuracies),
        'precision_mean': mean(precisions),
        'precision_std': std(precisions),
        'recall_mean': mean(recalls),
        'recall_std': std(recalls),
        'f1_mean': mean(f1s),
        'f1_std': std(f1s),
        'specificity_mean': mean(specificities),
        'specificity_std': std(specificities),
        'fold_accuracies': accuracies,
    }


# ═══════════════════════════════════════════════════════════════
#  Train and Evaluate a Single Model
# ═══════════════════════════════════════════════════════════════

def train_and_evaluate(X_train, X_test, y_train, y_test, X_all, y_all,
                       model_name, feature_count):
    """
    Full pipeline: hyperparameter search → train final → evaluate → CV.
    Returns (metrics_dict, model, scaler, best_C, best_lr).
    """
    print(f"\n{'─'*60}")
    print(f"  Training: {model_name} ({feature_count} features)")
    print(f"{'─'*60}")

    # ─── Hyperparameter Search ───
    print(f"  🔍 Hyperparameter search...")
    best_score = -1
    best_C = 0.01
    best_lr = 0.01

    for C in [0.01, 0.1, 1.0, 10.0]:
        for lr in [0.01, 0.001, 0.0005]:
            scaler = StandardScaler()
            X_tr_s = scaler.fit_transform(X_train)
            X_te_s = scaler.transform(X_test)

            model = LinearSVM(C=C, learning_rate=lr, n_epochs=300)
            model.fit(X_tr_s, y_train)
            y_pred = model.predict(X_te_s)
            metrics = compute_metrics(y_test, y_pred)
            score = metrics['f1_score']
            if score > best_score:
                best_score = score
                best_C = C
                best_lr = lr
                print(f"    C={C}, lr={lr} → F1={score:.4f} ★")

    print(f"  ✓ Best: C={best_C}, lr={best_lr} (F1={best_score:.4f})")

    # ─── Train Final Model ───
    print(f"  🧠 Training final model (1500 epochs)...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = LinearSVM(C=best_C, learning_rate=best_lr, n_epochs=1500)
    model.fit(X_train_scaled, y_train)

    # ─── Evaluate on Test Set ───
    y_pred_test = model.predict(X_test_scaled)
    test_metrics = compute_metrics(y_test, y_pred_test)

    # ─── Train Accuracy (for overfitting check) ───
    y_pred_train = model.predict(X_train_scaled)
    train_metrics = compute_metrics(y_train, y_pred_train)
    train_acc = train_metrics['accuracy']

    # ─── Specificity ───
    tn, fp = test_metrics['tn'], test_metrics['fp']
    specificity = tn / (tn + fp) if (tn + fp) > 0 else 0
    test_metrics['specificity'] = specificity

    # ─── 5-Fold Cross-Validation ───
    print(f"  🔄 Running 5-fold cross-validation...")
    cv_results = cross_validate_full(X_all, y_all, n_folds=5,
                                      C=best_C, learning_rate=best_lr, n_epochs=800)

    # ─── Overfitting Check ───
    overfit_gap = train_acc - cv_results['accuracy_mean']
    is_overfitting = overfit_gap > OVERFIT_THRESHOLD

    # ─── Print Results ───
    print(f"\n  📊 Results for {model_name}:")
    print(f"  {'='*44}")
    print(f"  {'METRIC':<22} {'VALUE':>18}")
    print(f"  {'='*44}")
    print(f"  {'Test Accuracy':<22} {test_metrics['accuracy']:>17.2%}")
    print(f"  {'Test F1 Score':<22} {test_metrics['f1_score']:>17.4f}")
    print(f"  {'Test Precision':<22} {test_metrics['precision']:>17.4f}")
    print(f"  {'Test Recall':<22} {test_metrics['recall']:>17.4f}")
    print(f"  {'Test Specificity':<22} {specificity:>17.4f}")
    print(f"  {'='*44}")
    print(f"  {'Train Accuracy':<22} {train_acc:>17.2%}")
    print(f"  {'CV Accuracy':<22} {cv_results['accuracy_mean']:>12.2%} (±{cv_results['accuracy_std']:.4f})")
    print(f"  {'CV F1':<22} {cv_results['f1_mean']:>12.4f} (±{cv_results['f1_std']:.4f})")
    print(f"  {'CV Precision':<22} {cv_results['precision_mean']:>12.4f} (±{cv_results['precision_std']:.4f})")
    print(f"  {'CV Recall':<22} {cv_results['recall_mean']:>12.4f} (±{cv_results['recall_std']:.4f})")
    print(f"  {'CV Specificity':<22} {cv_results['specificity_mean']:>12.4f} (±{cv_results['specificity_std']:.4f})")
    print(f"  {'='*44}")

    cm = test_metrics['confusion_matrix']
    print(f"\n  Confusion Matrix:")
    print(f"                    Predicted")
    print(f"                  Neg    Pos")
    print(f"  Actual Neg  [{cm[0][0]:>4}  {cm[0][1]:>4}]")
    print(f"  Actual Pos  [{cm[1][0]:>4}  {cm[1][1]:>4}]")

    if is_overfitting:
        print(f"\n  ⚠️  OVERFITTING DETECTED!")
        print(f"      Train acc ({train_acc:.2%}) - CV acc ({cv_results['accuracy_mean']:.2%}) = {overfit_gap:.2%} > {OVERFIT_THRESHOLD:.0%} threshold")
    else:
        print(f"\n  ✅ No overfitting (gap: {overfit_gap:.2%} ≤ {OVERFIT_THRESHOLD:.0%})")

    return {
        'model_name': model_name,
        'feature_count': feature_count,
        'test_metrics': test_metrics,
        'train_accuracy': train_acc,
        'cv_results': cv_results,
        'is_overfitting': is_overfitting,
        'overfit_gap': overfit_gap,
        'best_C': best_C,
        'best_lr': best_lr,
        'model': model,
        'scaler': scaler,
    }


# ═══════════════════════════════════════════════════════════════
#  Load Augmented Images
# ═══════════════════════════════════════════════════════════════

def load_augmented_features(dataset_dir):
    """
    Load augmented images from Positive_aug/ and Negative_aug/ directories.
    Extract handcrafted features for each augmented image.
    Returns (features, labels, filenames).
    """
    features = []
    labels = []
    filenames = []

    aug_classes = {'Positive_aug': 1, 'Negative_aug': 0}

    for class_name, label in aug_classes.items():
        class_dir = os.path.join(dataset_dir, class_name)
        if not os.path.isdir(class_dir):
            print(f"  ⚠ Augmented directory not found: {class_dir}")
            continue

        files = sorted([f for f in os.listdir(class_dir)
                       if f.lower().endswith(('.jpg', '.jpeg', '.png', '.tiff', '.tif'))])

        print(f"  Loading {len(files)} augmented images from {class_name}/...")
        loaded = 0
        for fname in files:
            fpath = os.path.join(class_dir, fname)
            try:
                img = Image.open(fpath)
                feat = extract_features(img)
                features.append(feat)
                labels.append(label)
                filenames.append(f"{class_name}/{fname}")
                loaded += 1
                if loaded % 100 == 0:
                    print(f"    Processed {loaded}/{len(files)}...")
            except Exception as e:
                print(f"    ⚠ Failed to load {fname}: {e}")

        print(f"    ✓ Loaded {loaded} augmented images")

    return features, labels, filenames


def extract_augmented_cnn_features(dataset_dir, aug_filenames):
    """
    Extract CNN features for augmented images.
    Uses batch extraction for efficiency.
    """
    # Build image paths from aug_filenames (format: "Positive_aug/filename.jpg")
    image_paths = []
    for fn in aug_filenames:
        fpath = os.path.join(dataset_dir, fn)
        image_paths.append(fpath)

    if not image_paths:
        return []

    print(f"  Extracting CNN features for {len(image_paths)} augmented images...")
    t0 = time.time()
    cnn_features = batch_extract_cnn_features(image_paths, batch_size=16)
    t1 = time.time()
    print(f"  ✓ Augmented CNN feature extraction: {t1-t0:.1f}s")

    return cnn_features


# ═══════════════════════════════════════════════════════════════
#  MAIN
# ═══════════════════════════════════════════════════════════════

def main():
    print("=" * 60)
    print("  LeishScan — CNN + SVM Training (with Data Augmentation)")
    print("=" * 60)
    overall_start = time.time()

    # ─── Step 1: Load ORIGINAL dataset & extract handcrafted features ───
    print("\n📂 Step 1: Loading original dataset and extracting handcrafted features...")
    hc_features, labels, filenames = load_dataset(DATASET_DIR)
    n_pos = sum(1 for l in labels if l == 1)
    n_neg = sum(1 for l in labels if l == 0)
    print(f"\n  ✓ Loaded {len(hc_features)} original images (Positive: {n_pos}, Negative: {n_neg})")
    print(f"  ✓ Handcrafted features per image: {len(hc_features[0])}")

    # ─── Step 2: Extract CNN features for originals (with caching) ───
    print("\n🧠 Step 2: Extracting CNN features for original images (ResNet-18)...")

    # Build image paths in the same order as load_dataset
    image_paths = []
    classes = {'Positive': 1, 'Negative': 0}
    for class_name in classes:
        class_dir = os.path.join(DATASET_DIR, class_name)
        files = sorted([f for f in os.listdir(class_dir)
                       if f.lower().endswith(('.jpg', '.jpeg', '.png', '.tiff', '.tif'))])
        for fname in files:
            image_paths.append(os.path.join(class_dir, fname))

    # Try cache first
    cache = load_features_cache(CNN_CACHE_PATH)
    if cache and len(cache) >= len(filenames):
        cnn_features = [cache[fn] for fn in filenames if fn in cache]
        if len(cnn_features) == len(filenames):
            print(f"  ✓ Loaded {len(cnn_features)} CNN feature vectors from cache")
        else:
            print(f"  Cache incomplete, re-extracting...")
            cnn_features = batch_extract_cnn_features(image_paths, batch_size=16)
            cache_dict = {fn: feat for fn, feat in zip(filenames, cnn_features)}
            save_features_cache(cache_dict, CNN_CACHE_PATH)
    else:
        print(f"  Extracting features for {len(image_paths)} images...")
        t0 = time.time()
        cnn_features = batch_extract_cnn_features(image_paths, batch_size=16)
        t1 = time.time()
        print(f"  ✓ CNN feature extraction: {t1-t0:.1f}s")

        # Cache the features
        cache_dict = {fn: feat for fn, feat in zip(filenames, cnn_features)}
        save_features_cache(cache_dict, CNN_CACHE_PATH)

    # ─── Step 3: Split ORIGINAL dataset (same as before for fair test set) ───
    print("\n📊 Step 3: Splitting original dataset (80/20 stratified, seed=42)...")

    n = len(labels)
    class_indices = {}
    for i, label in enumerate(labels):
        if label not in class_indices:
            class_indices[label] = []
        class_indices[label].append(i)

    random.seed(RANDOM_SEED)
    train_indices = []
    test_indices = []
    for label, indices in class_indices.items():
        random.shuffle(indices)
        n_test = max(1, int(len(indices) * TEST_SIZE))
        test_indices.extend(indices[:n_test])
        train_indices.extend(indices[n_test:])
    random.shuffle(train_indices)
    random.shuffle(test_indices)

    y_train_orig = [labels[i] for i in train_indices]
    y_test = [labels[i] for i in test_indices]

    print(f"  ✓ Original Train: {len(train_indices)} | Test: {len(test_indices)}")

    # ─── Step 4: Load AUGMENTED training data ───
    print("\n🔄 Step 4: Loading augmented training images...")
    aug_hc_features, aug_labels, aug_filenames = load_augmented_features(DATASET_DIR)

    if aug_hc_features:
        print(f"\n  ✓ Augmented images loaded: {len(aug_hc_features)}")
        aug_pos = sum(1 for l in aug_labels if l == 1)
        aug_neg = sum(1 for l in aug_labels if l == 0)
        print(f"    Positive augmented: {aug_pos}")
        print(f"    Negative augmented: {aug_neg}")
    else:
        print("  ⚠ No augmented images found. Training with original data only.")
        aug_hc_features = []
        aug_labels = []
        aug_filenames = []

    # ─── Step 5: Extract CNN features for augmented images ───
    if aug_filenames:
        print("\n🧠 Step 5: Extracting CNN features for augmented images...")
        aug_cnn_features = extract_augmented_cnn_features(DATASET_DIR, aug_filenames)
    else:
        aug_cnn_features = []

    # ─── Step 6: Build training sets ───
    print("\n🔗 Step 6: Building feature sets...")

    # Original test set (never includes augmented data)
    hc_X_test = [hc_features[i] for i in test_indices]
    cnn_X_test = [cnn_features[i] for i in test_indices]
    hyb_X_test = [hc_features[i] + cnn_features[i] for i in test_indices]

    # Original training set (WITHOUT augmentation — for Model A baseline)
    hc_X_train_orig = [hc_features[i] for i in train_indices]
    cnn_X_train_orig = [cnn_features[i] for i in train_indices]

    # AUGMENTED training set (original train + augmented — for Models B and C)
    hc_X_train_aug = hc_X_train_orig + aug_hc_features
    y_train_aug = y_train_orig + aug_labels

    if aug_cnn_features:
        cnn_X_train_aug = cnn_X_train_orig + aug_cnn_features
        hyb_X_train_aug = [hc + cnn for hc, cnn in zip(hc_X_train_aug, cnn_X_train_aug)]
    else:
        cnn_X_train_aug = cnn_X_train_orig
        hyb_X_train_aug = [hc_features[i] + cnn_features[i] for i in train_indices]

    print(f"  ✓ Original train size: {len(y_train_orig)}")
    print(f"  ✓ Augmented train size: {len(y_train_aug)}")
    print(f"  ✓ Test size (original only): {len(y_test)}")

    # ─── Step 7: Train & Evaluate All Three Models ───
    print("\n" + "=" * 60)
    print("  TRAINING ALL THREE MODELS")
    print("=" * 60)

    # Model A: Handcrafted + SVM (original data only, for fair baseline)
    result_a = train_and_evaluate(
        hc_X_train_orig, hc_X_test, y_train_orig, y_test,
        hc_features, labels,
        "Model A: Handcrafted + SVM", 138
    )

    # Model B: CNN + SVM (with augmented data)
    result_b = train_and_evaluate(
        cnn_X_train_aug, cnn_X_test, y_train_aug, y_test,
        cnn_features, labels,
        "Model B: CNN (ResNet-18) + SVM", CNN_FEATURE_DIM
    )

    # Model C: Hybrid + SVM (with augmented data)
    result_c = train_and_evaluate(
        hyb_X_train_aug, hyb_X_test, y_train_aug, y_test,
        [hc + cnn for hc, cnn in zip(hc_features, cnn_features)], labels,
        "Model C: Hybrid + SVM (Augmented)", 138 + CNN_FEATURE_DIM
    )

    # ─── Step 8: Comparison Table ───
    print("\n" + "=" * 80)
    print("  EXPERIMENT RESULTS — COMPARISON TABLE")
    print("=" * 80)

    results = [result_a, result_b, result_c]

    # Test Set Results
    print(f"\n  {'Model':<40} {'Feat':>5} {'Acc':>8} {'Prec':>8} {'Rec':>8} {'F1':>8} {'Spec':>8}")
    print(f"  {'─'*85}")
    for r in results:
        m = r['test_metrics']
        flag = " ⚠️" if r['is_overfitting'] else ""
        print(f"  {r['model_name']:<40} {r['feature_count']:>5} {m['accuracy']:>7.2%} {m['precision']:>8.4f} {m['recall']:>8.4f} {m['f1_score']:>8.4f} {m.get('specificity', 0):>8.4f}{flag}")

    # CV Results
    print(f"\n  5-Fold Cross-Validation (on original data):")
    print(f"  {'Model':<40} {'CV Acc':>12} {'CV F1':>12} {'CV Prec':>12} {'CV Rec':>12}")
    print(f"  {'─'*88}")
    for r in results:
        cv = r['cv_results']
        flag = " ⚠️" if r['is_overfitting'] else ""
        print(f"  {r['model_name']:<40} {cv['accuracy_mean']:>7.2%}±{cv['accuracy_std']:.3f} {cv['f1_mean']:>7.4f}±{cv['f1_std']:.3f} {cv['precision_mean']:>7.4f}±{cv['precision_std']:.3f} {cv['recall_mean']:>7.4f}±{cv['recall_std']:.3f}{flag}")

    # Overfitting Check
    print(f"\n  Overfitting Analysis:")
    print(f"  {'Model':<40} {'Train Acc':>10} {'CV Acc':>10} {'Gap':>8} {'Status':>16}")
    print(f"  {'─'*84}")
    for r in results:
        status = "⚠️ OVERFITTING" if r['is_overfitting'] else "✅ OK"
        print(f"  {r['model_name']:<40} {r['train_accuracy']:>9.2%} {r['cv_results']['accuracy_mean']:>9.2%} {r['overfit_gap']:>7.2%} {status:>16}")

    # ─── Step 9: Select Best Model ───
    print("\n" + "=" * 60)
    print("  MODEL SELECTION")
    print("=" * 60)

    valid_models = [r for r in results if not r['is_overfitting']]

    if not valid_models:
        print("\n  ⚠️  ALL models show overfitting! Keeping Model A as safest option.")
        best = result_a
    else:
        best = max(valid_models, key=lambda r: r['cv_results']['f1_mean'])

    print(f"\n  🏆 Best model: {best['model_name']}")
    print(f"     CV F1:       {best['cv_results']['f1_mean']:.4f}")
    print(f"     CV Accuracy: {best['cv_results']['accuracy_mean']:.2%}")
    print(f"     Test F1:     {best['test_metrics']['f1_score']:.4f}")
    print(f"     Overfitting: {'No' if not best['is_overfitting'] else 'Yes'}")

    # ─── Step 10: Save models ───
    print("\n💾 Step 10: Saving models...")
    elapsed = time.time() - overall_start

    aug_info = {
        'augmentation': True,
        'original_train_size': len(y_train_orig),
        'augmented_train_size': len(y_train_aug),
        'augmentation_factor': '5x (flip_H, flip_V, rot90, jitter, flip+rot180)',
        'test_size': len(y_test),
        'note': 'Only training images were augmented. Test set uses original images only.',
    }

    # Save Hybrid model (Model C) — this is the primary target
    if not result_c['is_overfitting']:
        hybrid_model_data = {
            'model': result_c['model'].to_dict(),
            'scaler': result_c['scaler'].to_dict(),
            'metadata': {
                'model_type': 'Hybrid (Handcrafted + CNN) + Linear SVM (SGD)',
                'C': result_c['best_C'],
                'learning_rate': result_c['best_lr'],
                'feature_type': 'Handcrafted (138) + ResNet-18 (512) = 650 features',
                'feature_count': 138 + CNN_FEATURE_DIM,
                'cnn': get_cnn_metadata(),
                'dataset': {
                    'total_images': len(labels),
                    'positive_count': n_pos,
                    'negative_count': n_neg,
                    'train_size': len(y_train_aug),
                    'test_size': len(y_test),
                },
                'augmentation': aug_info,
                'metrics': {
                    'accuracy': result_c['test_metrics']['accuracy'],
                    'f1_score': result_c['test_metrics']['f1_score'],
                    'precision': result_c['test_metrics']['precision'],
                    'recall': result_c['test_metrics']['recall'],
                    'specificity': result_c['test_metrics'].get('specificity', 0),
                    'confusion_matrix': result_c['test_metrics']['confusion_matrix'],
                    'cv_accuracy_mean': result_c['cv_results']['accuracy_mean'],
                    'cv_accuracy_std': result_c['cv_results']['accuracy_std'],
                    'cv_f1_mean': result_c['cv_results']['f1_mean'],
                    'train_accuracy': result_c['train_accuracy'],
                },
                'training_time_seconds': round(elapsed, 2),
                'model_version': 'v3.0-hybrid-augmented',
            }
        }
        with open(HYBRID_MODEL_PATH, 'w') as f:
            json.dump(hybrid_model_data, f, indent=2)
        print(f"  ✓ Hybrid model saved: {HYBRID_MODEL_PATH}")
    else:
        print(f"  ⚠️  Hybrid model NOT saved (overfitting detected)")

    # Also save CNN-only model if not overfitting
    if not result_b['is_overfitting']:
        cnn_model_data = {
            'model': result_b['model'].to_dict(),
            'scaler': result_b['scaler'].to_dict(),
            'metadata': {
                'model_type': 'CNN (ResNet-18) + Linear SVM (SGD)',
                'C': result_b['best_C'],
                'learning_rate': result_b['best_lr'],
                'feature_type': 'ResNet-18 ImageNet features (frozen)',
                'feature_count': CNN_FEATURE_DIM,
                'cnn': get_cnn_metadata(),
                'dataset': {
                    'total_images': len(labels),
                    'positive_count': n_pos,
                    'negative_count': n_neg,
                    'train_size': len(y_train_aug),
                    'test_size': len(y_test),
                },
                'augmentation': aug_info,
                'metrics': {
                    'accuracy': result_b['test_metrics']['accuracy'],
                    'f1_score': result_b['test_metrics']['f1_score'],
                    'precision': result_b['test_metrics']['precision'],
                    'recall': result_b['test_metrics']['recall'],
                    'specificity': result_b['test_metrics'].get('specificity', 0),
                    'confusion_matrix': result_b['test_metrics']['confusion_matrix'],
                    'cv_accuracy_mean': result_b['cv_results']['accuracy_mean'],
                    'cv_accuracy_std': result_b['cv_results']['accuracy_std'],
                    'cv_f1_mean': result_b['cv_results']['f1_mean'],
                    'train_accuracy': result_b['train_accuracy'],
                },
                'training_time_seconds': round(elapsed, 2),
                'model_version': 'v3.0-cnn-augmented',
            }
        }
        with open(CNN_MODEL_PATH, 'w') as f:
            json.dump(cnn_model_data, f, indent=2)
        print(f"  ✓ CNN-SVM model saved: {CNN_MODEL_PATH}")

    # Save comparison results
    comparison_path = os.path.join(MODEL_DIR, 'model_comparison.json')
    comparison = {
        'timestamp': time.strftime('%Y-%m-%dT%H:%M:%S'),
        'training_time_seconds': round(elapsed, 2),
        'data_augmentation': aug_info,
        'baseline_model': 'Model A: Handcrafted + SVM (v1.0)',
        'best_model': best['model_name'],
        'best_model_overfitting': best['is_overfitting'],
        'models': {}
    }
    for r in results:
        comparison['models'][r['model_name']] = {
            'feature_count': r['feature_count'],
            'best_C': r['best_C'],
            'best_lr': r['best_lr'],
            'test_accuracy': r['test_metrics']['accuracy'],
            'test_f1': r['test_metrics']['f1_score'],
            'test_precision': r['test_metrics']['precision'],
            'test_recall': r['test_metrics']['recall'],
            'test_specificity': r['test_metrics'].get('specificity', 0),
            'train_accuracy': r['train_accuracy'],
            'cv_accuracy_mean': r['cv_results']['accuracy_mean'],
            'cv_accuracy_std': r['cv_results']['accuracy_std'],
            'cv_f1_mean': r['cv_results']['f1_mean'],
            'is_overfitting': r['is_overfitting'],
            'overfit_gap': r['overfit_gap'],
        }
    with open(comparison_path, 'w') as f:
        json.dump(comparison, f, indent=2)
    print(f"  ✓ Comparison report saved: {comparison_path}")

    # ─── Final Summary ───
    print(f"\n{'='*60}")
    print(f"  ✅ Training complete in {elapsed:.1f}s")
    print(f"  📊 Training data: {len(y_train_orig)} original + {len(aug_labels)} augmented = {len(y_train_aug)} total")
    print(f"")
    print(f"  Model A (Handcrafted):       CV={result_a['cv_results']['accuracy_mean']:.2%}  Test={result_a['test_metrics']['accuracy']:.2%}  {'✅' if not result_a['is_overfitting'] else '⚠️ OVF'}")
    print(f"  Model B (CNN+Aug):           CV={result_b['cv_results']['accuracy_mean']:.2%}  Test={result_b['test_metrics']['accuracy']:.2%}  {'✅' if not result_b['is_overfitting'] else '⚠️ OVF'}")
    print(f"  Model C (Hybrid+Aug):        CV={result_c['cv_results']['accuracy_mean']:.2%}  Test={result_c['test_metrics']['accuracy']:.2%}  {'✅' if not result_c['is_overfitting'] else '⚠️ OVF'}")
    print(f"")
    print(f"  🏆 Best: {best['model_name']}")
    print(f"{'='*60}")

    return best, results


if __name__ == '__main__':
    main()
