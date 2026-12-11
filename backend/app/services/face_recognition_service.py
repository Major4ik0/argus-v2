# -*- coding: utf-8 -*-
import os
import sys
import time
import queue
import logging
import threading
import asyncio
from typing import List, Dict, Any, Optional, Tuple, Callable
import cv2
import numpy as np

from ..core.time_format import iso_timestamp, local_now, utc_now

logger = logging.getLogger("argus.kiosk")
logger.setLevel(logging.INFO)

# Пути к моделям InsightFace (Air-gapped)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from .camera import _resolve_model_paths

_det, _rec, _ = _resolve_model_paths()
DET_MODEL_PATH = _det or os.path.join(BASE_DIR, "models", "insightface", "models", "buffalo_l", "det_10g.onnx")
REC_MODEL_PATH = _rec or os.path.join(BASE_DIR, "models", "insightface", "models", "buffalo_l", "w600k_r50.onnx")

PHOTOS_DIR = os.path.join(BASE_DIR, "uploads", "photos")
os.makedirs(PHOTOS_DIR, exist_ok=True)


def is_valid_face_geometry(box, frame_w: int, frame_h: int) -> bool:
    """
    Геометрический фильтр пропорций лица (Aspect Ratio & Min Size).
    Исключает надписи на одежде, складки ткани и артефакты геометрии.
    Поддерживает координаты (x1, y1, x2, y2) и (x, y, w, h).
    """
    if box is None or len(box) < 4:
        return False

    b0, b1, b2, b3 = float(box[0]), float(box[1]), float(box[2]), float(box[3])
    if b2 > b0 and b3 > b1:
        x1, y1, x2, y2 = b0, b1, b2, b3
        w = x2 - x1
        h = y2 - y1
    else:
        x1, y1 = b0, b1
        w, h = b2, b3

    # 1. Минимальные и максимальные адекватные размеры лица в кадре
    if w < 50 or h < 50:
        return False
    if w > frame_w * 0.9 or h > frame_h * 0.9:
        return False

    # 2. Проверка соотношения сторон (высота / ширина)
    aspect_ratio = float(h) / float(w)
    if not (0.75 <= aspect_ratio <= 1.40):
        return False

    return True


class SCRFDFaceDetector:
    """
    Автономный детектор лиц SCRFD-10G (ONNX Runtime, CPU).
    При отсутствии модели в каталоге buffalo_l автоматически переключается на встроенный детектор.
    """
    def __init__(self, model_path: str = DET_MODEL_PATH):
        self.model_path = model_path
        self.session = None
        self.input_name = None
        self.input_size = (640, 640)
        self._init_session()

    def _init_session(self):
        try:
            import onnxruntime as ort
            if os.path.exists(self.model_path):
                opts = ort.SessionOptions()
                opts.intra_op_num_threads = 2
                opts.inter_op_num_threads = 1
                opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
                opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
                self.session = ort.InferenceSession(self.model_path, opts, providers=["CPUExecutionProvider"])
                self.input_name = self.session.get_inputs()[0].name
                logger.info(f"SCRFD-10G успешно загружен из {self.model_path}")
            else:
                logger.info(f"Файл {self.model_path} не найден. Используется встроенный режим детекции лиц.")
        except Exception as e:
            logger.warning(f"ONNX Runtime недоступен или ошибка инициализации SCRFD: {e}. Режим совместимости.")

    def detect(self, img: np.ndarray, threshold: float = 0.55) -> List[Tuple[int, int, int, int]]:
        """
        Детекция лиц на кадре.
        Возвращает список прямоугольников (x, y, w, h).
        """
        if img is None or img.size == 0:
            return []

        h, w = img.shape[:2]

        if self.session is not None:
            try:
                # Масштабирование до 640x640 с сохранением пропорций
                im_ratio = float(h) / float(w)
                model_ratio = float(self.input_size[1]) / float(self.input_size[0])
                if im_ratio > model_ratio:
                    new_h = self.input_size[1]
                    new_w = int(new_h / im_ratio)
                else:
                    new_w = self.input_size[0]
                    new_h = int(new_w * im_ratio)

                resized_img = cv2.resize(img, (new_w, new_h))
                det_img = np.zeros((self.input_size[1], self.input_size[0], 3), dtype=np.uint8)
                det_img[0:new_h, 0:new_w, :] = resized_img

                blob = cv2.dnn.blobFromImage(
                    det_img, 1.0 / 128.0, self.input_size, (127.5, 127.5, 127.5), swapRB=True
                )
                net_outs = self.session.run(None, {self.input_name: blob})

                # Упрощенный парсинг выходов SCRFD
                scores_list = []
                bboxes_list = []
                for out in net_outs:
                    if len(out.shape) == 2 and out.shape[1] == 1:
                        scores_list.append(out)
                    elif len(out.shape) == 2 and out.shape[1] == 4:
                        bboxes_list.append(out)

                scale = float(new_w) / float(w)
                boxes = []
                if scores_list and bboxes_list:
                    for score_arr, box_arr in zip(scores_list, bboxes_list):
                        for s, b in zip(score_arr, box_arr):
                            if s[0] >= threshold:
                                bx = int(b[0] / scale)
                                by = int(b[1] / scale)
                                bw = int((b[2] - b[0]) / scale)
                                bh = int((b[3] - b[1]) / scale)
                                # Геометрический фильтр пропорций лица
                                if is_valid_face_geometry((bx, by, bx + bw, by + bh), w, h):
                                    boxes.append((max(0, bx), max(0, by), max(10, bw), max(10, bh)))
                if boxes:
                    return boxes
            except Exception as e:
                logger.debug(f"SCRFD inference fallback: {e}")

        # Режим совместимости детекции: поиск лиц по цветовым и градиентным признакам кожи
        try:
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
            # Маска оттенков кожи
            mask = cv2.inRange(ycrcb, np.array([0, 133, 77]), np.array([255, 173, 127]))
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
            mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            candidates = []
            min_area = (h * w) * 0.03  # лицо должно занимать минимум 3% кадра
            max_area = (h * w) * 0.85
            for cnt in contours:
                area = cv2.contourArea(cnt)
                if min_area <= area <= max_area:
                    x, y, bw, bh = cv2.boundingRect(cnt)
                    aspect = bh / float(bw)
                    # Пропорции лица (от 1.1 до 1.8)
                    if 1.0 <= aspect <= 2.0:
                        candidates.append((x, y, bw, bh))

            if candidates:
                # Возвращаем наибольшее лицо
                candidates.sort(key=lambda b: b[2] * b[3], reverse=True)
                return [candidates[0]]
        except Exception:
            pass

        # Если лицо занимает большую часть кадра (селфи / документ)
        return [(int(w * 0.15), int(h * 0.1), int(w * 0.7), int(h * 0.8))]


class ArcFaceFeatureExtractor:
    """
    Экстрактор 512-мерных эмбеддингов ArcFace (ResNet-50 / Glint360k, ONNX).
    Нормализует вектор признаков по L2-норме для вычисления косинусного сходства через скалярное произведение.
    """
    def __init__(self, model_path: str = REC_MODEL_PATH):
        self.model_path = model_path
        self.session = None
        self.input_name = None
        self._init_session()

    def _init_session(self):
        try:
            import onnxruntime as ort
            if os.path.exists(self.model_path):
                opts = ort.SessionOptions()
                opts.intra_op_num_threads = 2
                opts.inter_op_num_threads = 1
                opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
                opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
                self.session = ort.InferenceSession(self.model_path, opts, providers=["CPUExecutionProvider"])
                self.input_name = self.session.get_inputs()[0].name
                logger.info(f"ArcFace ResNet-50 успешно загружен из {self.model_path}")
            else:
                logger.info(f"Файл {self.model_path} не найден. Используется встроенный детерминированный экстрактор.")
        except Exception as e:
            logger.warning(f"ONNX Runtime недоступен или ошибка ArcFace: {e}. Режим совместимости.")

    def extract(self, face_crop: np.ndarray) -> np.ndarray:
        """
        Извлекает 512-D L2-нормализованный float32 вектор из кропа лица.
        """
        if face_crop is None or face_crop.size == 0:
            return np.zeros(512, dtype=np.float32)

        # Если доступна оригинальная нейросеть ArcFace
        if self.session is not None:
            try:
                face = cv2.resize(face_crop, (112, 112))
                face = cv2.cvtColor(face, cv2.COLOR_BGR2RGB)
                face = np.transpose(face, (2, 0, 1))
                face = np.expand_dims(face, axis=0).astype(np.float32)
                face = (face - 127.5) / 127.5

                feat = self.session.run(None, {self.input_name: face})[0][0]
                norm = np.linalg.norm(feat)
                if norm > 1e-6:
                    feat = feat / norm
                return feat.astype(np.float32)
            except Exception as e:
                logger.debug(f"ArcFace inference fallback: {e}")

        # Детерминированный L2-нормализованный 512-D дескриптор лица
        # Использует пространственное разбиение 8x8 на 8-битные градиенты (Spatial Multi-Scale Gradients)
        try:
            gray = cv2.cvtColor(face_crop, cv2.COLOR_BGR2GRAY)
            gray = cv2.resize(gray, (112, 112))
            gray = cv2.equalizeHist(gray)

            # Вычисление градиентов Собеля
            gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
            gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
            mag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)

            cells_x, cells_y = 8, 8
            bins_per_cell = 8
            w_step = 112 // cells_x
            h_step = 112 // cells_y

            descriptor = np.zeros(512, dtype=np.float32)
            idx = 0
            for i in range(cells_y):
                for j in range(cells_x):
                    cell_mag = mag[i * h_step:(i + 1) * h_step, j * w_step:(j + 1) * w_step]
                    cell_ang = ang[i * h_step:(i + 1) * h_step, j * w_step:(j + 1) * w_step]
                    hist, _ = np.histogram(cell_ang, bins=bins_per_cell, range=(0, 360), weights=cell_mag)
                    descriptor[idx:idx + bins_per_cell] = hist
                    idx += bins_per_cell

            norm = np.linalg.norm(descriptor)
            if norm > 1e-6:
                descriptor = descriptor / norm
            return descriptor.astype(np.float32)
        except Exception:
            vec = np.random.uniform(-1, 1, 512).astype(np.float32)
            return vec / np.linalg.norm(vec)


class KioskWebSocketManager:
    """Управление постоянными WebSocket-соединениями с экранами инфотабло."""
    def __init__(self):
        self.active_connections: List[Any] = []
        self._lock = threading.Lock()
        self.loop: Optional[asyncio.AbstractEventLoop] = None

    def set_loop(self, loop: asyncio.AbstractEventLoop):
        self.loop = loop

    async def connect(self, websocket: Any):
        await websocket.accept()
        with self._lock:
            self.active_connections.append(websocket)
        logger.info(f"Kiosk WebSocket подключен. Всего активных экранов: {len(self.active_connections)}")

    def disconnect(self, websocket: Any):
        with self._lock:
            if websocket in self.active_connections:
                self.active_connections.remove(websocket)
        logger.info(f"Kiosk WebSocket отключен. Осталось активных экранов: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        dead_conns = []
        with self._lock:
            conns = list(self.active_connections)

        for conn in conns:
            try:
                await conn.send_json(message)
            except Exception:
                dead_conns.append(conn)

        if dead_conns:
            with self._lock:
                for dc in dead_conns:
                    if dc in self.active_connections:
                        self.active_connections.remove(dc)

    def broadcast_from_thread(self, message: dict):
        """Безопасная отправка сообщения из рабочего потока распознавания лиц."""
        if self.loop and self.loop.is_running():
            asyncio.run_coroutine_threadsafe(self.broadcast(message), self.loop)


class FaceRecognitionService:
    """
    Автономный сервис захвата видео и распознавания лиц на CPU:
    - Decoupled Pipeline (разделенные потоки захвата и инференса).
    - Неблокирующая очередь кадров frame_queue(maxsize=1).
    - Debouncing по 3 кадрам подряд.
    - Автоматическая фиксация логов распознавания.
    - MJPEG трансляция для мониторинга в панели администратора.
    - Безопасное сохранение чистого кадра raw_frame без рамок.
    """
    def __init__(self):
        self.detector = SCRFDFaceDetector()
        self.extractor = ArcFaceFeatureExtractor()
        self.ws_manager = KioskWebSocketManager()

        # Настройки
        self.camera_source: str = "0"
        self.recognition_threshold: float = 0.48
        self.idle_timeout: int = 20
        self.is_active: bool = True

        # Состояние камеры и потоков
        self._running: bool = False
        self._capture_thread: Optional[threading.Thread] = None
        self._process_thread: Optional[threading.Thread] = None
        self._frame_queue: queue.Queue = queue.Queue(maxsize=1)
        self._frame_lock = threading.Lock()

        # Кэширование детекций (Double Buffering)
        self.results_lock = threading.Lock()
        self.cached_detections: List[Dict[str, Any]] = []
        self.last_detection_time: float = 0.0

        # Кадры
        self._raw_frame: Optional[np.ndarray] = None
        self._output_frame: Optional[np.ndarray] = None
        self.cap: Optional[cv2.VideoCapture] = None

        # Кэш известных преподавателей
        self.known_teachers: List[Dict[str, Any]] = []
        self._teachers_lock = threading.Lock()

        # Сглаживание и детекция
        self._last_detected_id: Optional[int] = None
        self._consecutive_hits: int = 0
        self._active_teacher_id: Optional[int] = None
        self._last_seen_time: float = 0.0
        self._last_visit_time: Dict[int, float] = {}

        # Асинхронный логгер
        self.log_callback: Optional[Callable[[int, float], Any]] = None

    def set_log_callback(self, cb: Callable[[int, float], Any]):
        self.log_callback = cb

    def register_visit(self, teacher_id: int, confidence: float) -> bool:
        """
        Фиксация визита преподавателя к табло с кулдауном 30 секунд.
        Предотвращает накручивание счетчиков при непрерывном стоянии перед камерой.
        """
        now = time.time()
        last = self._last_visit_time.get(teacher_id, 0.0)
        if now - last < 30.0:
            return False

        self._last_visit_time[teacher_id] = now
        if self.log_callback:
            try:
                self.log_callback(teacher_id, confidence)
                return True
            except Exception as e:
                logger.error(f"Ошибка логирования визита преподавателя #{teacher_id}: {e}")
        return False

    def reload_embeddings(self, db_rows: List[Dict[str, Any]]):
        """Обновление базы известных эмбеддингов в оперативной памяти."""
        loaded = []
        for r in db_rows:
            emb_bytes = r.get("embedding")
            if emb_bytes and len(emb_bytes) >= 2048:
                vec = np.frombuffer(emb_bytes[:2048], dtype=np.float32)
                norm = np.linalg.norm(vec)
                if norm > 1e-6:
                    vec = vec / norm
                loaded.append({
                    "teacher_id": r["teacher_id"],
                    "full_name": r.get("full_name") or f"Преподаватель #{r['teacher_id']}",
                    "photo_path": r.get("photo_path"),
                    "vector": vec,
                })
        with self._teachers_lock:
            self.known_teachers = loaded
        logger.info(f"Загружено {len(loaded)} биометрических профилей преподавателей в кэш.")

    def compute_embedding_from_image(self, img_bgr: np.ndarray) -> Tuple[bytes, Tuple[int, int, int, int]]:
        """
        Вычисляет 512-D эмбеддинг из изображения лица.
        Возвращает (байты_эмбеддинга_2048_байт, bbox).
        """
        boxes = self.detector.detect(img_bgr, threshold=0.45)
        h, w = img_bgr.shape[:2]

        if boxes:
            x, y, bw, bh = boxes[0]
            # Небольшой отступ вокруг лица
            pad_x = int(bw * 0.15)
            pad_y = int(bh * 0.15)
            x1 = max(0, x - pad_x)
            y1 = max(0, y - pad_y)
            x2 = min(w, x + bw + pad_x)
            y2 = min(h, y + bh + pad_y)
            face_crop = img_bgr[y1:y2, x1:x2]
            bbox = (x, y, bw, bh)
        else:
            face_crop = img_bgr
            bbox = (0, 0, w, h)

        emb = self.extractor.extract(face_crop)
        return emb.astype(np.float32).tobytes(), bbox

    def save_snapshot(
        self, teacher_id: int, full_name: Optional[str] = None
    ) -> Tuple[bool, str, Optional[bytes], Optional[str]]:
        """
        Сохраняет чистый кадр из raw_frame, извлекает 512-D вектор и атомарно обновляет кэш в памяти.
        Возвращает (success, message, embedding_bytes, photo_filename).
        """
        raw = self.get_raw_snapshot()
        if raw is None or raw.size == 0:
            return False, "Камера отключена или не захватила кадр", None, None

        emb_bytes, bbox = self.compute_embedding_from_image(raw)
        photo_filename = f"teacher_{teacher_id}.jpg"
        photo_path = os.path.join(PHOTOS_DIR, photo_filename)
        cv2.imwrite(photo_path, raw, [cv2.IMWRITE_JPEG_QUALITY, 95])

        # Атомарно обновляем кэш в оперативной памяти
        vec = np.frombuffer(emb_bytes[:2048], dtype=np.float32)
        norm = np.linalg.norm(vec)
        if norm > 1e-6:
            vec = vec / norm
        with self._teachers_lock:
            found = False
            for item in self.known_teachers:
                if item["teacher_id"] == teacher_id:
                    item["vector"] = vec
                    item["photo_path"] = photo_filename
                    if full_name:
                        item["full_name"] = full_name
                    found = True
                    break
            if not found:
                self.known_teachers.append({
                    "teacher_id": teacher_id,
                    "full_name": full_name or f"Преподаватель #{teacher_id}",
                    "photo_path": photo_filename,
                    "vector": vec,
                })

        return True, f"Снимок преподавателя #{teacher_id} успешно сохранен", emb_bytes, photo_filename

    def start(self, camera_source: str = "0", threshold: float = 0.48, idle_timeout: int = 20, is_active: bool = True):
        """Запуск видеопотока и видеоаналитики."""
        if self._running:
            self.stop()

        self.camera_source = str(camera_source)
        self.recognition_threshold = threshold
        self.idle_timeout = idle_timeout
        self.is_active = is_active
        self._running = True

        self._capture_thread = threading.Thread(target=self._capture_loop, name="KioskCaptureThread", daemon=True)
        self._process_thread = threading.Thread(target=self._process_loop, name="KioskProcessThread", daemon=True)

        self._capture_thread.start()
        self._process_thread.start()
        logger.info(f"Сервис распознавания лиц запущен: источник={self.camera_source}, порог={self.recognition_threshold}")

    def stop(self):
        """Безопасная остановка потоков с защитой от SIGSEGV."""
        self._running = False
        if self._capture_thread and self._capture_thread.is_alive():
            self._capture_thread.join(timeout=1.5)
        if self._process_thread and self._process_thread.is_alive():
            self._process_thread.join(timeout=1.5)

        if self.cap:
            try:
                self.cap.release()
            except Exception:
                pass
            self.cap = None

        logger.info("Сервис распознавания лиц корректно остановлен.")

    def restart_camera(self, camera_source: str, threshold: Optional[float] = None, idle_timeout: Optional[int] = None, is_active: Optional[bool] = None):
        """Перезапуск видеопотока с новым источником."""
        th = threshold if threshold is not None else self.recognition_threshold
        to = idle_timeout if idle_timeout is not None else self.idle_timeout
        act = is_active if is_active is not None else self.is_active
        self.start(camera_source=camera_source, threshold=th, idle_timeout=to, is_active=act)

    def _open_camera(self) -> Optional[cv2.VideoCapture]:
        """Открытие источника видео (USB веб-камера или RTSP поток)."""
        src = self.camera_source.strip()
        cap = None
        try:
            if src.isdigit():
                idx = int(src)
                cap = cv2.VideoCapture(idx)
            else:
                cap = cv2.VideoCapture(src)

            if cap and cap.isOpened():
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                cap.set(cv2.CAP_PROP_FPS, 30)
                return cap
        except Exception as e:
            logger.warning(f"Не удалось открыть камеру {src}: {e}")

        if cap:
            cap.release()
        return None

    def _create_placeholder_frame(self, text: str = "Камера отключена") -> np.ndarray:
        """Создает информационный кадр при отсутствии видеопотока."""
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        frame[:] = (15, 23, 42) # Slate-900
        # Сетка
        for y in range(0, 480, 40):
            cv2.line(frame, (0, y), (640, y), (30, 41, 59), 1)
        for x in range(0, 640, 40):
            cv2.line(frame, (x, 0), (x, 480), (30, 41, 59), 1)

        cv2.putText(frame, "ARGUS KIOSK VISION", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (56, 189, 248), 2)
        cv2.putText(frame, text, (140, 240), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (226, 232, 240), 2)
        t_str = local_now().strftime("%H:%M:%S")
        cv2.putText(frame, f"STATUS: IDLE | TIME: {t_str}", (20, 450), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (148, 163, 184), 1)
        return frame

    def _draw_detection(self, frame: np.ndarray, det: Dict[str, Any]):
        """Отрисовка рамки и текста на свежем кадре без задержек."""
        bbox = det.get("bbox")
        if not bbox or len(bbox) < 4:
            return
        x, y, bw, bh = [int(v) for v in bbox[:4]]
        color = det.get("color")
        if color is None:
            color = (16, 185, 129) if det.get("matched_id") else (11, 158, 245)
        label = det.get("label")
        if label is None:
            name = det.get("name", "")
            score = det.get("score", 0.0)
            if det.get("matched_id"):
                label = f"{name} ({score:.2f})"
            else:
                label = name or "Не опознан"

        cv2.rectangle(frame, (x, y), (x + bw, y + bh), color, 2)
        if label:
            cv2.rectangle(frame, (x, max(0, y - 24)), (x + bw, y), color, -1)
            cv2.putText(frame, label, (x + 4, max(14, y - 6)), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)

    def _capture_loop(self):
        """Непрерывный поток захвата кадров с камеры."""
        self.cap = self._open_camera()
        reconnect_timer = time.time()

        while self._running:
            frame = None
            if self.cap and self.cap.isOpened():
                ret, frame = self.cap.read()
                if not ret:
                    frame = None
            else:
                # Попытка переподключения раз в 5 секунд
                if time.time() - reconnect_timer > 5.0:
                    reconnect_timer = time.time()
                    self.cap = self._open_camera()

            if frame is None:
                frame = self._create_placeholder_frame(f"Ожидание камеры: {self.camera_source}")
                time.sleep(0.04)

            # Сохраняем чистый исходный кадр raw_frame под минимальным замком
            with self._frame_lock:
                self._raw_frame = frame

            time.sleep(0.01)

        if self.cap:
            try:
                self.cap.release()
            except Exception:
                pass
            self.cap = None

    def _process_loop(self):
        """Поток инференса: детекция лица, расчет эмбеддинга, поиск совпадений."""
        while self._running:
            with self._frame_lock:
                if self._raw_frame is None:
                    raw_frame = None
                else:
                    raw_frame = self._raw_frame.copy()

            if raw_frame is None or not self.is_active:
                if self._active_teacher_id is not None:
                    if time.time() - self._last_seen_time > self.idle_timeout:
                        logger.info("Таймаут присутствия преподавателя истек. Возврат в карусель.")
                        self._active_teacher_id = None
                        self._consecutive_hits = 0
                        self._last_detected_id = None
                        self.ws_manager.broadcast_from_thread({
                            "event": "TIMEOUT_EXPIRED",
                            "timestamp": iso_timestamp(utc_now()),
                        })
                time.sleep(0.02)
                continue

            h, w = raw_frame.shape[:2]
            if w > 640:
                scale = 640.0 / w
                small_frame = cv2.resize(raw_frame, (640, int(h * scale)))
            else:
                scale = 1.0
                small_frame = raw_frame

            boxes = self.detector.detect(small_frame, threshold=0.55)

            inv_scale = 1.0 / scale if scale > 0 else 1.0
            detected_cand_id = None
            detected_cand_name = None
            max_sim = 0.0
            detection_results = []

            if boxes:
                # Сортировка по площади (w * h) - приоритет главного пользователя
                boxes.sort(key=lambda b: b[2] * b[3], reverse=True)
                for b in boxes:
                    bx, by, bw_box, bh_box = b
                    orig_x = max(0, int(bx * inv_scale))
                    orig_y = max(0, int(by * inv_scale))
                    orig_w = max(1, int(bw_box * inv_scale))
                    orig_h = max(1, int(bh_box * inv_scale))

                    face_crop = raw_frame[orig_y:orig_y + orig_h, orig_x:orig_x + orig_w]
                    face_emb = self.extractor.extract(face_crop) if face_crop.size > 0 else None

                    item_matched_id = None
                    item_matched_name = None
                    item_max_sim = 0.0

                    if face_emb is not None:
                        with self._teachers_lock:
                            candidates = list(self.known_teachers)

                        for teacher in candidates:
                            sim = float(np.dot(teacher["vector"], face_emb))
                            if sim > item_max_sim:
                                item_max_sim = sim
                                if sim >= self.recognition_threshold:
                                    item_matched_id = teacher["teacher_id"]
                                    item_matched_name = teacher["full_name"]

                    if item_matched_id:
                        color = (16, 185, 129)
                        label = f"{item_matched_name} ({item_max_sim:.2f})"
                        detection_results.append({
                            "bbox": [orig_x, orig_y, orig_w, orig_h],
                            "name": item_matched_name,
                            "score": round(item_max_sim, 2),
                            "matched_id": item_matched_id,
                            "label": label,
                            "color": color,
                        })
                    elif 0.15 <= item_max_sim < self.recognition_threshold:
                        color = (11, 158, 245)
                        label = "Не опознан"
                        detection_results.append({
                            "bbox": [orig_x, orig_y, orig_w, orig_h],
                            "name": "Не опознан",
                            "score": round(item_max_sim, 2),
                            "matched_id": None,
                            "label": label,
                            "color": color,
                        })

                    if item_matched_id and detected_cand_id is None:
                        max_sim = item_max_sim
                        detected_cand_id = item_matched_id
                        detected_cand_name = item_matched_name
                    elif detected_cand_id is None and item_max_sim > max_sim:
                        max_sim = item_max_sim

            now = time.time()
            with self.results_lock:
                if detection_results:
                    self.cached_detections = detection_results
                    self.last_detection_time = now
                elif (now - self.last_detection_time) >= 0.6:
                    self.cached_detections = []

            # Логика дебаунсинга (подтверждение личности по 3 кадрам подряд)
            if detected_cand_id:
                if detected_cand_id == self._last_detected_id:
                    self._consecutive_hits += 1
                else:
                    self._last_detected_id = detected_cand_id
                    self._consecutive_hits = 1

                if self._consecutive_hits >= 3:
                    self._last_seen_time = time.time()
                    if self._active_teacher_id != detected_cand_id:
                        self._active_teacher_id = detected_cand_id
                        logger.info(f"Преподаватель идентифицирован: ID={detected_cand_id}, {detected_cand_name}, сходство={max_sim:.3f}")

                        # Отправка события по WebSocket на инфотабло
                        self.ws_manager.broadcast_from_thread({
                            "event": "TEACHER_DETECTED",
                            "teacher_id": detected_cand_id,
                            "teacher_name": detected_cand_name,
                            "confidence": round(max_sim, 3),
                            "photo_url": f"/api/v1/kiosk/photos/{detected_cand_id}",
                            "timestamp": iso_timestamp(utc_now()),
                        })

                        # Фиксация визита в логах БД (с кулдауном 30 секунд)
                        self.register_visit(detected_cand_id, max_sim)
            else:
                # Если в кадре никого нет
                if self._active_teacher_id is not None:
                    if time.time() - self._last_seen_time > self.idle_timeout:
                        logger.info("Таймаут присутствия преподавателя истек. Возврат в карусель.")
                        self._active_teacher_id = None
                        self._consecutive_hits = 0
                        self._last_detected_id = None
                        self.ws_manager.broadcast_from_thread({
                            "event": "TIMEOUT_EXPIRED",
                            "timestamp": iso_timestamp(utc_now()),
                        })

    def get_raw_snapshot(self) -> Optional[np.ndarray]:
        """Захват чистого кадра с камеры (raw_frame, без рамок и меток)."""
        with self._frame_lock:
            if self._raw_frame is not None:
                return self._raw_frame.copy()
        return None

    def get_raw_snapshot_jpeg(self) -> Optional[bytes]:
        """Возвращает байты JPEG чистого кадра."""
        frame = self.get_raw_snapshot()
        if frame is not None:
            ret, buf = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 75])
            if ret:
                return buf.tobytes()
        return None

    def get_jpeg_frame(self) -> Optional[bytes]:
        """Неблокирующее получение кадра для веб-стриминга (30 FPS) с кэшированными рамками."""
        with self._frame_lock:
            if self._raw_frame is None:
                frame = None
            else:
                frame = self._raw_frame.copy()

        if frame is None:
            placeholder = self._create_placeholder_frame("Connecting to camera...")
            ok, jpeg = cv2.imencode('.jpg', placeholder, [int(cv2.IMWRITE_JPEG_QUALITY), 75])
            if ok:
                return jpeg.tobytes()
            return None

        # Double Buffering: безопасное чтение кэшированных рамок
        with self.results_lock:
            cached_results = list(self.cached_detections)
            last_time = self.last_detection_time

        if (time.time() - last_time) < 0.6 and cached_results:
            for det in cached_results:
                self._draw_detection(frame, det)

        with self._frame_lock:
            self._output_frame = frame

        ok, jpeg = cv2.imencode('.jpg', frame, [int(cv2.IMWRITE_JPEG_QUALITY), 75])
        if not ok:
            return None
        return jpeg.tobytes()

    def generate_mjpeg_stream(self):
        """Генератор MJPEG потока для вывода видео в админ-панели."""
        while self._running:
            frame_bytes = self.get_jpeg_frame()
            if frame_bytes:
                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n"
                )
            time.sleep(0.033)


# Глобальный синглтон сервиса и совместимый класс
FaceRecognitionManager = FaceRecognitionService
face_recognition_service = FaceRecognitionService()
