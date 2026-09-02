"""
LeishScan — Data Augmentation Script
=======================================
Generates augmented training images to expand the dataset.
Uses Pillow-only transforms (no extra dependencies).

IMPORTANT: Only training images are augmented. Test images are
determined by the same stratified split (seed=42) used in training,
ensuring zero data leakage.

Augmentation transforms (5 per image):
  1. Horizontal flip
  2. Vertical flip
  3. 90° rotation
  4. Brightness + contrast jitter (random ±15% / ±10%)
  5. Combined horizontal flip + 180° rotation

Output:
  src/datasets/leishmaniasis/Positive_aug/  (augmented infected images)
  src/datasets/leishmaniasis/Negative_aug/  (augmented uninfected images)
"""

import os
import sys
import random
import shutil

# Fix Windows console encoding
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

try:
    from PIL import Image, ImageEnhance
    print("✓ Pillow loaded successfully")
except ImportError:
    print("ERROR: Pillow not available. Install with: py -m pip install pillow")
    sys.exit(1)

# ─── CONFIGURATION ───
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, 'src', 'datasets', 'leishmaniasis')
RANDOM_SEED = 42
TEST_SIZE = 0.2

random.seed(RANDOM_SEED)


def get_stratified_train_indices(dataset_dir):
    """
    Compute the same train/test split indices as train_model.py
    to ensure we only augment TRAINING images.
    Uses the identical stratified split logic with seed=42.
    """
    classes = {'Positive': 1, 'Negative': 0}
    all_files = {}  # class_name -> list of filenames
    
    for class_name in classes:
        class_dir = os.path.join(dataset_dir, class_name)
        if not os.path.isdir(class_dir):
            continue
        files = sorted([f for f in os.listdir(class_dir)
                       if f.lower().endswith(('.jpg', '.jpeg', '.png', '.tiff', '.tif'))])
        all_files[class_name] = files
    
    # Replicate stratified_split logic from train_model.py
    random.seed(RANDOM_SEED)
    train_files = {}  # class_name -> list of training filenames
    test_files = {}   # class_name -> list of test filenames
    
    for class_name, files in all_files.items():
        indices = list(range(len(files)))
        random.shuffle(indices)
        n_test = max(1, int(len(indices) * TEST_SIZE))
        test_idx = indices[:n_test]
        train_idx = indices[n_test:]
        
        train_files[class_name] = [files[i] for i in train_idx]
        test_files[class_name] = [files[i] for i in test_idx]
    
    return train_files, test_files, all_files


def augment_image(img, filename_base, ext):
    """
    Apply 5 augmentation transforms to a single image.
    Returns list of (augmented_image, new_filename) tuples.
    """
    augmented = []
    
    # 1. Horizontal flip
    flipped_h = img.transpose(Image.FLIP_LEFT_RIGHT)
    augmented.append((flipped_h, f"{filename_base}_flipH{ext}"))
    
    # 2. Vertical flip
    flipped_v = img.transpose(Image.FLIP_TOP_BOTTOM)
    augmented.append((flipped_v, f"{filename_base}_flipV{ext}"))
    
    # 3. 90° rotation
    rotated_90 = img.transpose(Image.ROTATE_90)
    augmented.append((rotated_90, f"{filename_base}_rot90{ext}"))
    
    # 4. Brightness + contrast jitter
    brightness_factor = 1.0 + random.uniform(-0.15, 0.15)  # ±15%
    contrast_factor = 1.0 + random.uniform(-0.10, 0.10)    # ±10%
    jittered = ImageEnhance.Brightness(img).enhance(brightness_factor)
    jittered = ImageEnhance.Contrast(jittered).enhance(contrast_factor)
    augmented.append((jittered, f"{filename_base}_jitter{ext}"))
    
    # 5. Combined horizontal flip + 180° rotation
    combined = img.transpose(Image.FLIP_LEFT_RIGHT).transpose(Image.ROTATE_180)
    augmented.append((combined, f"{filename_base}_flipRot{ext}"))
    
    return augmented


def main():
    print("=" * 60)
    print("  LeishScan — Data Augmentation")
    print("=" * 60)
    
    # ─── Step 1: Determine train/test split ───
    print("\n📊 Step 1: Computing stratified train/test split (seed=42)...")
    train_files, test_files, all_files = get_stratified_train_indices(DATASET_DIR)
    
    for class_name in ['Positive', 'Negative']:
        print(f"  {class_name}: {len(train_files[class_name])} train, {len(test_files[class_name])} test")
    
    # ─── Step 2: Create augmentation directories ───
    print("\n📁 Step 2: Creating augmentation directories...")
    aug_dirs = {}
    for class_name in ['Positive', 'Negative']:
        aug_dir = os.path.join(DATASET_DIR, f"{class_name}_aug")
        if os.path.exists(aug_dir):
            shutil.rmtree(aug_dir)
            print(f"  Cleaned existing: {class_name}_aug/")
        os.makedirs(aug_dir, exist_ok=True)
        aug_dirs[class_name] = aug_dir
        print(f"  ✓ Created: {class_name}_aug/")
    
    # ─── Step 3: Augment training images ───
    print("\n🔄 Step 3: Augmenting training images (5 transforms each)...")
    total_original = 0
    total_augmented = 0
    
    for class_name in ['Positive', 'Negative']:
        class_dir = os.path.join(DATASET_DIR, class_name)
        aug_dir = aug_dirs[class_name]
        train_fnames = train_files[class_name]
        
        print(f"\n  Processing {class_name}/ ({len(train_fnames)} training images)...")
        class_augmented = 0
        
        for i, fname in enumerate(train_fnames):
            fpath = os.path.join(class_dir, fname)
            try:
                img = Image.open(fpath).convert('RGB')
                
                # Split filename
                name_base, ext = os.path.splitext(fname)
                if not ext:
                    ext = '.jpg'
                
                # Generate augmented versions
                aug_images = augment_image(img, name_base, ext)
                
                for aug_img, aug_fname in aug_images:
                    aug_path = os.path.join(aug_dir, aug_fname)
                    aug_img.save(aug_path)
                    class_augmented += 1
                
                if (i + 1) % 25 == 0:
                    print(f"    Processed {i+1}/{len(train_fnames)}...")
                    
            except Exception as e:
                print(f"    ⚠ Failed to augment {fname}: {e}")
        
        total_original += len(train_fnames)
        total_augmented += class_augmented
        print(f"  ✓ {class_name}: {class_augmented} augmented images created")
    
    # ─── Summary ───
    print(f"\n{'='*60}")
    print(f"  ✅ Data Augmentation Complete!")
    print(f"  📊 Original training images:   {total_original}")
    print(f"  📊 Augmented images created:    {total_augmented}")
    print(f"  📊 Total training images:       {total_original + total_augmented}")
    print(f"  📊 Test images (untouched):     {sum(len(v) for v in test_files.values())}")
    print(f"\n  Output directories:")
    for class_name in ['Positive', 'Negative']:
        aug_dir = aug_dirs[class_name]
        count = len(os.listdir(aug_dir))
        print(f"    {class_name}_aug/: {count} images")
    print(f"{'='*60}")


if __name__ == '__main__':
    main()
