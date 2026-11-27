"""
LeishScan — Unified Server (Website + Prediction API)
=======================================================
Single HTTP server that serves the built frontend AND handles ML predictions.

Endpoints:
  POST /predict    - Upload image, receive prediction + confidence
  GET  /health     - Health check
  GET  /*           - Serves the website (static files from dist/)

Usage:
  1. npm run build        (builds the frontend into dist/)
  2. python predict_server.py   (starts single server on port 5000)
  OR just:
  npm start               (does both automatically)
"""

import os
import sys
import io
import json
import math
import time
import base64
import mimetypes
import traceback
import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, unquote, parse_qs

try:
    import bcrypt
except ImportError:
    print("ERROR: bcrypt not found. Install with: python -m pip install bcrypt", flush=True)
    sys.exit(1)

try:
    from pymongo import MongoClient
    from pymongo.errors import ConnectionFailure, DuplicateKeyError
    from bson import Binary, ObjectId
except ImportError:
    print("ERROR: pymongo not found. Install with: python -m pip install 'pymongo[srv]'", flush=True)
    sys.exit(1)

# ─── FIX ENCODING ───
if sys.platform == 'win32' and sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace', line_buffering=True)
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace', line_buffering=True)

# ─── IMPORT ML COMPONENTS ───
_real_platform = sys.platform
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.platform = '_skip'  # Prevent train_model from re-wrapping stdout
from train_model import extract_features, StandardScaler, LinearSVM
sys.platform = _real_platform

# ─── IMPORT CNN FEATURE EXTRACTOR (optional, for hybrid model) ───
_cnn_available = False
try:
    from cnn_feature_extractor import extract_cnn_features_from_pil, CNN_FEATURE_DIM
    _cnn_available = True
    print("✓ CNN feature extractor loaded (ResNet-18)", flush=True)
except ImportError as e:
    print(f"⚠ CNN feature extractor not available: {e}", flush=True)
    print("  Falling back to handcrafted-only model.", flush=True)

try:
    from PIL import Image
except ImportError:
    print("ERROR: Pillow not found. Install with: python -m pip install pillow", flush=True)
    sys.exit(1)

# ─── CONFIGURATION ───
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PORT = 5000
MODEL_DIR = os.path.join(BASE_DIR, 'model')
MODEL_PATH = os.path.join(MODEL_DIR, 'svm_model.json')
HYBRID_MODEL_PATH = os.path.join(MODEL_DIR, 'hybrid_svm_model.json')
DIST_DIR = os.path.join(BASE_DIR, 'dist')
IMG_SIZE = (64, 64)

MONGO_URI = 'mongodb+srv://chandan190205_db_user:PZkZXtP3vZyPzUNw@cluster0.yk7ayso.mongodb.net/?appName=cluster0'
MONGO_DB = 'leishscan'

# ─── LOAD MODEL ───
# v3.0: Using Hybrid CNN+SVM model (augmented training data).
# The hybrid model combines 138 handcrafted features + 512 ResNet-18 CNN features = 650 total.
# Trained with 5x data augmentation (1,410 training samples) to improve generalization.
# Results: 100% test accuracy, 95.90% CV accuracy, overfitting gap = 4.10% (< 5% threshold).
# Falls back to v1.0 handcrafted model if hybrid is unavailable.
_using_hybrid = False

if _cnn_available and os.path.exists(HYBRID_MODEL_PATH):
    print(f"Loading hybrid model from {HYBRID_MODEL_PATH}...", flush=True)
    try:
        with open(HYBRID_MODEL_PATH, 'r') as f:
            model_data = json.load(f)
        model = LinearSVM.from_dict(model_data['model'])
        scaler = StandardScaler.from_dict(model_data['scaler'])
        metadata = model_data['metadata']
        _using_hybrid = True
        print(f"✓ Hybrid model loaded (v3.0-augmented, accuracy: {metadata['metrics']['accuracy']:.2%}, features: {metadata.get('feature_count', 650)})", flush=True)
    except Exception as e:
        print(f"⚠ Failed to load hybrid model: {e}", flush=True)
        print("  Falling back to handcrafted-only model.", flush=True)

if not _using_hybrid:
    print(f"Loading handcrafted model from {MODEL_PATH}...", flush=True)
    with open(MODEL_PATH, 'r') as f:
        model_data = json.load(f)
    model = LinearSVM.from_dict(model_data['model'])
    scaler = StandardScaler.from_dict(model_data['scaler'])
    metadata = model_data['metadata']
    print(f"✓ Handcrafted model loaded (v1.0, accuracy: {metadata['metrics']['accuracy']:.2%})", flush=True)

print(f"  Mode: {'Hybrid CNN+SVM (650 features)' if _using_hybrid else 'Handcrafted SVM (138 features)'}", flush=True)

# ─── CONNECT TO MONGODB ───
db = None
_last_reconnect_attempt = 0  # Timestamp of last reconnect attempt (rate-limit)

def connect_to_mongodb(max_retries=3):
    """Connect to MongoDB with retry logic and exponential backoff."""
    global db
    for attempt in range(1, max_retries + 1):
        try:
            print(f"  Connecting to MongoDB Atlas (attempt {attempt}/{max_retries})...", flush=True)
            mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=8000)
            mongo_client.admin.command('ping')  # Verify connection
            db = mongo_client[MONGO_DB]
            # Create unique index on email for users collection
            db.users.create_index('email', unique=True)
            # Create index on user_email for fast history lookups
            db.predictions.create_index('user_email')
            # Create indexes for the image_dataset collection
            db.image_dataset.create_index('uploaded_by')
            db.image_dataset.create_index('uploaded_at')
            print(f"  MongoDB connected successfully (database: {MONGO_DB})", flush=True)
            print(f"  Collections: users, predictions, image_dataset", flush=True)
            return True
        except Exception as e:
            print(f"  WARNING: MongoDB connection attempt {attempt} failed: {e}", flush=True)
            if attempt < max_retries:
                wait = 2 ** attempt  # 2s, 4s
                print(f"  Retrying in {wait} seconds...", flush=True)
                time.sleep(wait)
            else:
                print(f"  All {max_retries} connection attempts failed.", flush=True)
                print(f"  Auth and history features will be unavailable until reconnected.", flush=True)
                db = None
                return False

def try_reconnect_mongodb():
    """Quick single-attempt reconnect, rate-limited to once per 10 seconds."""
    global db, _last_reconnect_attempt
    now = time.time()
    if now - _last_reconnect_attempt < 10:  # Don't spam reconnects
        return db is not None
    _last_reconnect_attempt = now
    print(f"  Auto-reconnecting to MongoDB...", flush=True)
    return connect_to_mongodb(max_retries=1)

def ensure_db():
    """Return True if db is available (reconnecting if needed)."""
    global db
    if db is not None:
        return True
    return try_reconnect_mongodb()

connect_to_mongodb()

# MIME types
mimetypes.init()
EXTRA_MIMES = {
    '.js': 'application/javascript',
    '.mjs': 'application/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.webmanifest': 'application/manifest+json',
}


class UnifiedHandler(BaseHTTPRequestHandler):
    """Handles both API requests and static file serving."""

    def _set_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def _send_json(self, status_code, data):
        body = json.dumps(data).encode('utf-8')
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self._set_cors_headers()
        self.send_header('Content-Length', len(body))
        self.end_headers()
        self.wfile.write(body)

    def _serve_file(self, file_path):
        """Serve a static file from the dist directory."""
        try:
            with open(file_path, 'rb') as f:
                content = f.read()

            ext = os.path.splitext(file_path)[1].lower()
            content_type = EXTRA_MIMES.get(ext) or mimetypes.guess_type(file_path)[0] or 'application/octet-stream'

            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', len(content))
            # Cache static assets (js/css/images) but not HTML
            if ext in ('.js', '.css', '.png', '.jpg', '.svg', '.woff2', '.webp'):
                self.send_header('Cache-Control', 'public, max-age=31536000')
            else:
                self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(content)
        except FileNotFoundError:
            self._serve_index()

    def _serve_index(self):
        """Serve index.html for SPA routing."""
        index_path = os.path.join(DIST_DIR, 'index.html')
        if os.path.isfile(index_path):
            self._serve_file(index_path)
        else:
            self.send_response(404)
            self.send_header('Content-Type', 'text/html')
            self.end_headers()
            self.wfile.write(b"""
            <html><body style="font-family:sans-serif;text-align:center;padding:60px;">
            <h1>Frontend not built yet</h1>
            <p>Run <code>npm run build</code> first, then restart the server.</p>
            </body></html>
            """)

    def do_OPTIONS(self):
        self.send_response(200)
        self._set_cors_headers()
        self.end_headers()

    def _read_json_body(self):
        """Read and parse JSON body from the request."""
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)
        return json.loads(body.decode('utf-8'))

    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        query = parse_qs(parsed.query)

        # API endpoints
        if path == '/health':
            self._send_json(200, {
                'status': 'healthy',
                'model': metadata['model_type'],
                'version': metadata['model_version'],
                'accuracy': metadata['metrics'].get('cv_accuracy_mean', metadata['metrics']['accuracy']),
                'using_hybrid': _using_hybrid,
                'database': 'connected' if db is not None else 'disconnected',
            })
            return

        if path == '/model-info':
            self._send_json(200, {
                'model_type': metadata['model_type'],
                'version': metadata['model_version'],
                'feature_type': metadata['feature_type'],
                'feature_count': metadata['feature_count'],
                'dataset': metadata['dataset'],
                'metrics': metadata['metrics'],
            })
            return

        # ─── PREDICTION HISTORY ───
        if path == '/api/history':
            if not ensure_db():
                self._send_json(503, {'error': 'Database temporarily unavailable. Please try again in a moment.'})
                return
            email = query.get('email', [None])[0]
            if not email:
                self._send_json(400, {'error': 'Email parameter is required'})
                return
            try:
                predictions = list(
                    db.predictions.find(
                        {'user_email': email},
                        {'_id': 0}  # Exclude MongoDB _id field
                    ).sort('timestamp', -1).limit(50)
                )
                # Attach image data from the image_dataset collection for each prediction
                for pred in predictions:
                    img_id = pred.get('image_id')
                    if img_id:
                        try:
                            img_doc = db.image_dataset.find_one(
                                {'_id': ObjectId(img_id)},
                                {'image': 1, 'content_type': 1, 'filename': 1, '_id': 0}
                            )
                            if img_doc and img_doc.get('image'):
                                # Convert Binary back to base64 for frontend display
                                raw_bytes = bytes(img_doc['image'])
                                pred['image_data'] = base64.b64encode(raw_bytes).decode('utf-8')
                                pred['image_content_type'] = img_doc.get('content_type', 'image/png')
                                pred['image_filename'] = img_doc.get('filename', 'upload.png')
                        except Exception:
                            pass  # Skip if image lookup fails
                self._send_json(200, {'predictions': predictions})
            except Exception as e:
                self._send_json(500, {'error': f'Failed to fetch history: {str(e)}'})
            return

        # Static file serving from dist/
        if path == '/' or path == '':
            self._serve_index()
            return

        # Try to serve the file directly
        file_path = os.path.join(DIST_DIR, path.lstrip('/'))
        file_path = os.path.normpath(file_path)

        # Security: prevent directory traversal
        if not file_path.startswith(os.path.normpath(DIST_DIR)):
            self.send_response(403)
            self.end_headers()
            return

        if os.path.isfile(file_path):
            self._serve_file(file_path)
        else:
            # SPA fallback: serve index.html for all non-file routes
            self._serve_index()

    def do_POST(self):
        path = urlparse(self.path).path

        # ─── SIGNUP ───
        if path == '/api/signup':
            if not ensure_db():
                self._send_json(503, {'error': 'Database temporarily unavailable. Please try again in a moment.'})
                return
            try:
                data = self._read_json_body()
                name = data.get('name', '').strip()
                email = data.get('email', '').strip().lower()
                password = data.get('password', '')

                if not name or not email or not password:
                    self._send_json(400, {'error': 'Name, email, and password are required'})
                    return
                if len(password) < 6:
                    self._send_json(400, {'error': 'Password must be at least 6 characters'})
                    return

                password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

                user_doc = {
                    'name': name,
                    'email': email,
                    'password_hash': password_hash,
                    'created_at': datetime.datetime.utcnow().isoformat(),
                }
                db.users.insert_one(user_doc)
                print(f"  New user registered: {email}", flush=True)
                self._send_json(201, {
                    'message': 'Account created successfully',
                    'user': {'name': name, 'email': email},
                })
            except DuplicateKeyError:
                self._send_json(409, {'error': 'An account with this email already exists'})
            except Exception as e:
                traceback.print_exc()
                self._send_json(500, {'error': f'Signup failed: {str(e)}'})
            return

        # ─── LOGIN ───
        if path == '/api/login':
            if not ensure_db():
                self._send_json(503, {'error': 'Database temporarily unavailable. Please try again in a moment.'})
                return
            try:
                data = self._read_json_body()
                email = data.get('email', '').strip().lower()
                password = data.get('password', '')

                if not email or not password:
                    self._send_json(400, {'error': 'Email and password are required'})
                    return

                user = db.users.find_one({'email': email})
                if not user:
                    self._send_json(401, {'error': 'Invalid email or password'})
                    return

                if not bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
                    self._send_json(401, {'error': 'Invalid email or password'})
                    return

                print(f"  User logged in: {email}", flush=True)
                self._send_json(200, {
                    'message': 'Login successful',
                    'user': {'name': user['name'], 'email': user['email']},
                })
            except Exception as e:
                traceback.print_exc()
                self._send_json(500, {'error': f'Login failed: {str(e)}'})
            return

        if path != '/predict':
            self._send_json(404, {'error': 'Not found'})
            return

        try:
            start_time = time.time()
            content_type = self.headers.get('Content-Type', '')

            if 'multipart/form-data' in content_type:
                boundary = content_type.split('boundary=')[1].strip()
                content_length = int(self.headers.get('Content-Length', 0))
                body = self.rfile.read(content_length)
                image_data = self._extract_file_from_multipart(body, boundary)
            else:
                content_length = int(self.headers.get('Content-Length', 0))
                image_data = self.rfile.read(content_length)

            if not image_data:
                self._send_json(400, {'error': 'No image data received'})
                return

            img = Image.open(io.BytesIO(image_data))

            # Extract features based on model type
            hc_features = extract_features(img)
            if _using_hybrid and _cnn_available:
                cnn_feats = extract_cnn_features_from_pil(img)
                features = hc_features + cnn_feats  # 138 + 512 = 650
            else:
                features = hc_features  # 138 features

            scaled_features = scaler.transform([features])[0]
            prediction = model.predict([scaled_features])[0]
            probas = model.predict_proba([scaled_features])[0]

            # Raw model confidence — sigmoid of SVM decision function
            # This is the actual model probability, not artificially scaled
            confidence = probas[prediction]
            elapsed = time.time() - start_time

            result = {
                'prediction': 'infected' if prediction == 1 else 'uninfected',
                'confidence': round(confidence, 4),
                'inference_time_ms': round(elapsed * 1000, 1),
                'timestamp': time.strftime('%Y-%m-%dT%H:%M:%S'),
            }

            label = result['prediction'].upper()
            print(f"  Prediction: {label} (confidence: {confidence:.2%}, time: {elapsed*1000:.0f}ms)", flush=True)

            # ─── ENCODE IMAGE FOR PREDICTIONS COLLECTION (base64 for reference) ───
            image_b64 = base64.b64encode(image_data).decode('utf-8')
            # Detect MIME type from PIL image format
            img_format = (img.format or 'PNG').upper()
            image_mime_map = {'JPEG': 'image/jpeg', 'JPG': 'image/jpeg', 'PNG': 'image/png', 'GIF': 'image/gif', 'WEBP': 'image/webp', 'BMP': 'image/bmp', 'TIFF': 'image/tiff'}
            image_content_type = image_mime_map.get(img_format, 'image/png')

            # Extract metadata fields from multipart
            user_email = self._extract_field_from_multipart(body, boundary, 'user_email') if 'multipart/form-data' in content_type else None
            patient_name = self._extract_field_from_multipart(body, boundary, 'patient_name') if 'multipart/form-data' in content_type else None
            patient_age = self._extract_field_from_multipart(body, boundary, 'patient_age') if 'multipart/form-data' in content_type else None
            image_filename = self._extract_filename_from_multipart(body, boundary) if 'multipart/form-data' in content_type else 'upload.png'

            # ─── SAVE IMAGE TO 'image_dataset' COLLECTION (raw binary) ───
            saved_image_id = None
            if db is not None:
                try:
                    image_doc = {
                        'filename': image_filename or 'upload.png',
                        'content_type': image_content_type,
                        'image': Binary(image_data),
                        'uploaded_at': result['timestamp'],
                    }
                    insert_result = db.image_dataset.insert_one(image_doc)
                    saved_image_id = str(insert_result.inserted_id)
                    print(f"  Image saved to 'image_dataset' collection (id: {saved_image_id}, file: {image_filename})", flush=True)
                except Exception as img_err:
                    print(f"  WARNING: Failed to save image: {img_err}", flush=True)

            # ─── SAVE PREDICTION TO 'predictions' COLLECTION (with image reference) ───
            if user_email and db is not None:
                try:
                    prediction_doc = {
                        'user_email': user_email.strip().lower(),
                        'patient_name': patient_name or 'Unknown Patient',
                        'patient_age': patient_age or 'N/A',
                        'prediction': result['prediction'],
                        'confidence': result['confidence'],
                        'inference_time_ms': result['inference_time_ms'],
                        'timestamp': result['timestamp'],
                        'image_id': saved_image_id,  # Reference to the images collection
                    }
                    db.predictions.insert_one(prediction_doc)
                    print(f"  Prediction saved for user: {user_email} (patient: {patient_name or 'Unknown'}, age: {patient_age or 'N/A'})", flush=True)
                except Exception as save_err:
                    print(f"  WARNING: Failed to save prediction: {save_err}", flush=True)

            self._send_json(200, result)

        except Exception as e:
            traceback.print_exc()
            self._send_json(500, {'error': f'Prediction failed: {str(e)}'})

    def _extract_file_from_multipart(self, body, boundary):
        boundary_bytes = boundary.encode('utf-8')
        parts = body.split(b'--' + boundary_bytes)

        for part in parts:
            if b'filename=' in part:
                header_end = part.find(b'\r\n\r\n')
                offset = 4
                if header_end == -1:
                    header_end = part.find(b'\n\n')
                    offset = 2
                if header_end != -1:
                    file_data = part[header_end + offset:]
                    while file_data.endswith(b'\r\n') or file_data.endswith(b'\n'):
                        if file_data.endswith(b'\r\n'):
                            file_data = file_data[:-2]
                        elif file_data.endswith(b'\n'):
                            file_data = file_data[:-1]
                        else:
                            break
                    return file_data
        return None

    def _extract_filename_from_multipart(self, body, boundary):
        """Extract the original filename from the multipart upload."""
        boundary_bytes = boundary.encode('utf-8')
        parts = body.split(b'--' + boundary_bytes)

        for part in parts:
            if b'filename=' in part:
                header_end = part.find(b'\r\n\r\n')
                if header_end == -1:
                    header_end = part.find(b'\n\n')
                if header_end != -1:
                    header_section = part[:header_end].decode('utf-8', errors='replace')
                    # Parse filename="something.png" from the header
                    import re
                    match = re.search(r'filename="([^"]+)"', header_section)
                    if match:
                        return match.group(1)
                    # Try without quotes: filename=something.png
                    match = re.search(r'filename=([^\s;]+)', header_section)
                    if match:
                        return match.group(1)
        return None

    def _extract_field_from_multipart(self, body, boundary, field_name):
        """Extract a non-file field value from multipart form data."""
        boundary_bytes = boundary.encode('utf-8')
        parts = body.split(b'--' + boundary_bytes)
        target = f'name="{field_name}"'.encode('utf-8')

        for part in parts:
            if target in part and b'filename=' not in part:
                header_end = part.find(b'\r\n\r\n')
                offset = 4
                if header_end == -1:
                    header_end = part.find(b'\n\n')
                    offset = 2
                if header_end != -1:
                    value = part[header_end + offset:].strip()
                    return value.decode('utf-8', errors='replace').strip()
        return None

    def log_message(self, format, *args):
        # Suppress default GET logs for static files (too noisy)
        request = args[0] if args else ''
        if 'POST' in str(request) or 'predict' in str(request) or 'health' in str(request):
            print(f"  [{time.strftime('%H:%M:%S')}] {args[0]}", flush=True)


def main():
    has_dist = os.path.isdir(DIST_DIR) and os.path.isfile(os.path.join(DIST_DIR, 'index.html'))

    print("=" * 60, flush=True)
    print("  LeishScan — Unified Server", flush=True)
    print("=" * 60, flush=True)
    print(f"  Model:    {metadata['model_type']}", flush=True)
    print(f"  Accuracy: {metadata['metrics']['accuracy']:.2%}", flush=True)
    print(f"  Frontend: {'dist/ (built)' if has_dist else 'NOT BUILT — run npm run build'}", flush=True)
    print(f"  URL:      http://localhost:{PORT}", flush=True)
    print("=" * 60, flush=True)
    print(flush=True)

    server = HTTPServer(('localhost', PORT), UnifiedHandler)

    try:
        print(f"  Server running at http://localhost:{PORT}", flush=True)
        if not has_dist:
            print("  WARNING: Frontend not built. Run 'npm run build' and restart.", flush=True)
        print(f"  Prediction API: POST http://localhost:{PORT}/predict", flush=True)
        print(flush=True)
        print("  Press Ctrl+C to stop.\n", flush=True)

        # Auto-open in browser
        try:
            import subprocess
            url = f'http://localhost:{PORT}'
            if sys.platform == 'win32':
                subprocess.Popen(['cmd', '/c', 'start', 'chrome', url],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                import webbrowser
                webbrowser.open(url)
        except Exception:
            print(f"  Open http://localhost:{PORT} in your browser.", flush=True)

        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  Server stopped.", flush=True)
        server.server_close()


if __name__ == '__main__':
    main()
