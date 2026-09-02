"""
LeishScan — CNN Feature Extractor (ResNet-18)
===============================================
Uses a frozen ImageNet-pretrained ResNet-18 as a feature extractor.
The final FC classification layer is replaced with Identity,
producing a 512-dimensional feature vector per image.

ResNet-18 was pretrained on ImageNet-1K.
It was NOT pretrained on Leishmaniasis images.
The CNN is used as a frozen feature extractor — no training or
fine-tuning is performed on the Leishmania dataset.

Usage:
    from cnn_feature_extractor import extract_cnn_features, batch_extract_cnn_features
    features = extract_cnn_features("path/to/image.jpg")  # → list of 512 floats
"""

import os
import sys
import json
import time

import torch
import torch.nn as nn
from torchvision import models, transforms
from torchvision.models import ResNet18_Weights
from PIL import Image

# ─── DEVICE SELECTION ───
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# ─── CNN MODEL (singleton, loaded once) ───
_cnn_model = None

# ─── ImageNet Preprocessing ───
# This MUST match what ResNet-18 expects:
#   - Resize to 256, center crop to 224
#   - Normalize with ImageNet mean/std
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

CNN_TRANSFORM = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
])

# Feature dimension output by ResNet-18 (after avgpool, before FC)
CNN_FEATURE_DIM = 512


def _get_model():
    """Load and cache the frozen ResNet-18 model (singleton)."""
    global _cnn_model
    if _cnn_model is not None:
        return _cnn_model

    print(f"  Loading ResNet-18 (ImageNet pretrained) on {DEVICE}...", flush=True)

    # Load with official ImageNet-pretrained weights
    model = models.resnet18(weights=ResNet18_Weights.DEFAULT)

    # Replace the final FC layer with Identity → output is 512-dim feature vector
    model.fc = nn.Identity()

    # Freeze ALL parameters — we are NOT training this CNN
    for param in model.parameters():
        param.requires_grad = False

    # Set to evaluation mode (disables dropout, uses running stats for BatchNorm)
    model.eval()
    model.to(DEVICE)

    _cnn_model = model
    print(f"  ✓ ResNet-18 loaded (frozen, eval mode, device={DEVICE})", flush=True)
    return _cnn_model


def extract_cnn_features(image_path):
    """
    Extract 512-dimensional CNN features from a single image file.

    Args:
        image_path: Path to the image file.

    Returns:
        List of 512 float values (feature vector).
    """
    model = _get_model()

    img = Image.open(image_path).convert('RGB')
    img_tensor = CNN_TRANSFORM(img).unsqueeze(0).to(DEVICE)  # Add batch dim

    with torch.no_grad():
        features = model(img_tensor)

    # Convert to plain Python list
    return features.squeeze(0).cpu().tolist()


def extract_cnn_features_from_pil(pil_image):
    """
    Extract 512-dimensional CNN features from a PIL Image object.
    Used during inference when image is already loaded in memory.

    Args:
        pil_image: PIL Image object.

    Returns:
        List of 512 float values (feature vector).
    """
    model = _get_model()

    img = pil_image.convert('RGB')
    img_tensor = CNN_TRANSFORM(img).unsqueeze(0).to(DEVICE)

    with torch.no_grad():
        features = model(img_tensor)

    return features.squeeze(0).cpu().tolist()


def batch_extract_cnn_features(image_paths, batch_size=16):
    """
    Extract CNN features for a batch of images efficiently.

    Args:
        image_paths: List of image file paths.
        batch_size: Number of images to process at once.

    Returns:
        List of feature vectors (each a list of 512 floats).
    """
    model = _get_model()
    all_features = []

    for i in range(0, len(image_paths), batch_size):
        batch_paths = image_paths[i:i + batch_size]
        batch_tensors = []

        for path in batch_paths:
            try:
                img = Image.open(path).convert('RGB')
                tensor = CNN_TRANSFORM(img)
                batch_tensors.append(tensor)
            except Exception as e:
                print(f"    ⚠ Failed to load {os.path.basename(path)}: {e}", flush=True)
                # Use a zero tensor as fallback (will be filtered by caller if needed)
                batch_tensors.append(torch.zeros(3, 224, 224))

        batch = torch.stack(batch_tensors).to(DEVICE)

        with torch.no_grad():
            features = model(batch)

        for feat in features:
            all_features.append(feat.cpu().tolist())

        if (i + batch_size) % 64 == 0 or (i + batch_size) >= len(image_paths):
            print(f"    CNN features: {min(i + batch_size, len(image_paths))}/{len(image_paths)} images processed", flush=True)

    return all_features


# ─── CACHING ───

def save_features_cache(features_dict, cache_path):
    """
    Save extracted CNN features to a JSON cache file.

    Args:
        features_dict: Dict mapping filename → feature vector.
        cache_path: Path to save the cache file.
    """
    with open(cache_path, 'w') as f:
        json.dump(features_dict, f)
    print(f"  ✓ CNN features cached to {cache_path}", flush=True)


def load_features_cache(cache_path):
    """
    Load CNN features from a cache file.

    Args:
        cache_path: Path to the cache file.

    Returns:
        Dict mapping filename → feature vector, or None if cache doesn't exist.
    """
    if not os.path.isfile(cache_path):
        return None
    try:
        with open(cache_path, 'r') as f:
            data = json.load(f)
        print(f"  ✓ Loaded CNN features from cache ({len(data)} images)", flush=True)
        return data
    except Exception as e:
        print(f"  ⚠ Cache load failed: {e}", flush=True)
        return None


def get_cnn_metadata():
    """Return metadata about the CNN feature extractor for serialization."""
    return {
        'cnn_model': 'ResNet-18',
        'cnn_weights': 'ImageNet-1K pretrained (ResNet18_Weights.DEFAULT)',
        'feature_dimension': CNN_FEATURE_DIM,
        'preprocessing': {
            'resize': 256,
            'center_crop': 224,
            'normalize_mean': IMAGENET_MEAN,
            'normalize_std': IMAGENET_STD,
        },
        'frozen': True,
        'note': 'ResNet-18 was pretrained on ImageNet-1K. It was NOT pretrained on Leishmaniasis images. '
                'The CNN is used as a frozen feature extractor — no training or fine-tuning was performed.',
    }


if __name__ == '__main__':
    # Quick test
    print("CNN Feature Extractor — Quick Test")
    print(f"Device: {DEVICE}")
    model = _get_model()
    print(f"Model loaded. Feature dim: {CNN_FEATURE_DIM}")

    # Test with a dummy tensor
    dummy = torch.randn(1, 3, 224, 224).to(DEVICE)
    with torch.no_grad():
        out = model(dummy)
    print(f"Output shape: {out.shape}")
    assert out.shape == (1, 512), f"Expected (1, 512), got {out.shape}"
    print("✓ All tests passed!")
