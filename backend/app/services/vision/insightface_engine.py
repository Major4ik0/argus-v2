# -*- coding: utf-8 -*-
import threading
from typing import Dict, List, Optional, Tuple
import cv2
import numpy as np

from ...core.config import settings
from .constants import logger
from .geometry import is_valid_face_geometry


class InsightFaceVision:
    """Детектор лиц SCRFD (det_10g.onnx) и экстрактор признаков ArcFace (w600k_r50.onnx) Buffalo_l (512-D)."""

    def __init__(self, det_path: str, rec_path: str, models_dir: str):
        self.det_path = det_path
        self.rec_path = rec_path
        self.models_dir = models_dir
        self.det_session = None
        self.rec_session = None
        self.det_input_name = None
        self.rec_input_name = None
        self._lock = threading.Lock()
        self.last_best_kps: Optional[np.ndarray] = None

        self._anchors: Dict[Tuple[int, int], np.ndarray] = {}
        for dsz in (320, 640):
            for s in (8, 16, 32):
                gh, gw = dsz // s, dsz // s
                grid_y, grid_x = np.meshgrid(np.arange(gh), np.arange(gw), indexing="ij")
                centers = np.stack([grid_x.ravel() * s, grid_y.ravel() * s], axis=-1)
                self._anchors[(dsz, s)] = np.repeat(centers, 2, axis=0).astype(np.float32)

        self._init_models()

    def _init_models(self):
        import onnxruntime as ort
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 1
        opts.inter_op_num_threads = 1
        opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        opts.log_severity_level = 3
        if settings.VISION_LOW_MEMORY:
            opts.enable_cpu_mem_arena = False
            opts.enable_mem_pattern = False
            logger.info("[InsightFace] Включён режим пониженного потребления памяти")
        try:
            opts.add_session_config_entry("session.intra_op.allow_spinning", "0")
            opts.add_session_config_entry("session.inter_op.allow_spinning", "0")
        except Exception:
            pass

        self.det_session = ort.InferenceSession(self.det_path, opts, providers=["CPUExecutionProvider"])
        self.det_input_name = self.det_session.get_inputs()[0].name

        self.rec_session = ort.InferenceSession(self.rec_path, opts, providers=["CPUExecutionProvider"])
        self.rec_input_name = self.rec_session.get_inputs()[0].name

        msg = f"[InsightFace] Модели детекции и распознавания успешно инициализированы из: {self.models_dir}"
        logger.info(msg)
        print(msg)

    def detect_and_align_detailed(
        self,
        img_bgr: np.ndarray,
        max_faces: Optional[int] = None,
        det_size: int = 640,
        skip_arcface: bool = False,
    ) -> List[Tuple[Tuple[int, int, int, int], np.ndarray, float, Optional[np.ndarray]]]:
        if img_bgr is None or img_bgr.size == 0 or self.det_session is None or self.rec_session is None:
            return []

        if det_size not in (320, 640):
            det_size = 640

        h, w = img_bgr.shape[:2]
        with self._lock:
            try:
                im_ratio = float(h) / float(w)
                if im_ratio > 1.0:
                    new_h = det_size
                    new_w = max(1, int(new_h / im_ratio))
                else:
                    new_w = det_size
                    new_h = max(1, int(new_w * im_ratio))

                resized_img = cv2.resize(img_bgr, (new_w, new_h))
                det_img = np.zeros((det_size, det_size, 3), dtype=np.uint8)
                det_img[0:new_h, 0:new_w, :] = resized_img

                blob = cv2.dnn.blobFromImage(
                    det_img, 1.0 / 128.0, (det_size, det_size), (127.5, 127.5, 127.5), swapRB=True
                )
                net_outs = self.det_session.run(None, {self.det_input_name: blob})

                scores_by_len = {}
                bboxes_by_len = {}
                kps_by_len = {}
                for out in net_outs:
                    if len(out.shape) == 2:
                        length = out.shape[0]
                        dim = out.shape[1]
                        if dim == 1:
                            scores_by_len[length] = out
                        elif dim == 4:
                            bboxes_by_len[length] = out
                        elif dim == 10:
                            kps_by_len[length] = out

                scale = float(new_w) / float(w)
                candidates_boxes = []
                candidates_scores = []
                candidates_kps: List[Optional[np.ndarray]] = []

                for s in (8, 16, 32):
                    n_anchors = (det_size // s) ** 2 * 2
                    score_arr = scores_by_len.get(n_anchors)
                    bbox_arr = bboxes_by_len.get(n_anchors)
                    kps_arr = kps_by_len.get(n_anchors)
                    if score_arr is None or bbox_arr is None:
                        continue

                    anchors = self._anchors[(det_size, s)]
                    pos_mask = (score_arr[:, 0] >= 0.55)
                    if not np.any(pos_mask):
                        continue

                    for idx in np.nonzero(pos_mask)[0]:
                        sc = float(score_arr[idx, 0])
                        cx, cy = anchors[idx]
                        dist = bbox_arr[idx] * s
                        x1 = max(0, int((cx - dist[0]) / scale))
                        y1 = max(0, int((cy - dist[1]) / scale))
                        x2 = min(w, int((cx + dist[2]) / scale))
                        y2 = min(h, int((cy + dist[3]) / scale))
                        bw_box = x2 - x1
                        bh_box = y2 - y1

                        if bw_box >= 20 and bh_box >= 20 and is_valid_face_geometry((x1, y1, x2, y2), w, h):
                            candidates_boxes.append([x1, y1, bw_box, bh_box])
                            candidates_scores.append(sc)
                            if kps_arr is not None:
                                raw_k = kps_arr[idx].reshape(5, 2) * s
                                pts = np.column_stack([
                                    (cx + raw_k[:, 0]) / scale,
                                    (cy + raw_k[:, 1]) / scale,
                                ]).astype(np.float32)
                                candidates_kps.append(pts)
                            else:
                                candidates_kps.append(None)

                if not candidates_boxes:
                    self.last_best_kps = None
                    return []

                nms_indices = cv2.dnn.NMSBoxes(candidates_boxes, candidates_scores, score_threshold=0.55, nms_threshold=0.4)
                if len(nms_indices) == 0:
                    self.last_best_kps = None
                    return []

                sorted_indices = sorted(
                    nms_indices.flatten(),
                    key=lambda idx: candidates_boxes[idx][2] * candidates_boxes[idx][3],
                    reverse=True,
                )

                results = []
                for rank, i in enumerate(sorted_indices):
                    box = candidates_boxes[i]
                    sc = candidates_scores[i]
                    kps_pts = candidates_kps[i]
                    bx, by, bw_box, bh_box = box
                    if skip_arcface or (max_faces is not None and rank >= max_faces):
                        feat = np.zeros(512, dtype=np.float32)
                    else:
                        face_crop = img_bgr[by:by + bh_box, bx:bx + bw_box]
                        feat = self._extract_arcface(face_crop)
                    results.append(((bx, by, bw_box, bh_box), feat, sc, kps_pts))

                self.last_best_kps = results[0][3] if results else None
                return results
            except Exception as e:
                logger.warning(f"Ошибка инференса SCRFD: {e}")
                return []

    def detect_and_align(
        self,
        img_bgr: np.ndarray,
        max_faces: Optional[int] = None,
        det_size: int = 640,
        skip_arcface: bool = False,
    ) -> List[Tuple[Tuple[int, int, int, int], np.ndarray, float]]:
        detailed = self.detect_and_align_detailed(
            img_bgr, max_faces=max_faces, det_size=det_size, skip_arcface=skip_arcface
        )
        return [(box, feat, sc) for (box, feat, sc, _kps) in detailed]

    def _extract_arcface(self, face_crop: np.ndarray) -> np.ndarray:
        """Извлечение 512-мерного L2-нормализованного вектора ArcFace (float32)."""
        if face_crop is None or face_crop.size == 0 or self.rec_session is None:
            return np.zeros(512, dtype=np.float32)
        try:
            face = cv2.resize(face_crop, (112, 112))
            face = cv2.cvtColor(face, cv2.COLOR_BGR2RGB)
            face = np.transpose(face, (2, 0, 1))
            face = np.expand_dims(face, axis=0).astype(np.float32)
            face = (face - 127.5) / 127.5
            feat = self.rec_session.run(None, {self.rec_input_name: face})[0][0]
            norm = np.linalg.norm(feat)
            if norm > 1e-6:
                feat = feat / norm
            else:
                feat = np.zeros(512, dtype=np.float32)
            return feat.astype(np.float32)
        except Exception:
            return np.zeros(512, dtype=np.float32)

    def extract_feature(self, aligned_or_feat: np.ndarray) -> np.ndarray:
        if aligned_or_feat is None:
            return np.zeros(512, dtype=np.float32)
        if isinstance(aligned_or_feat, np.ndarray) and aligned_or_feat.ndim == 1:
            norm = np.linalg.norm(aligned_or_feat)
            if norm > 1e-6:
                return (aligned_or_feat / norm).astype(np.float32)
            return aligned_or_feat.astype(np.float32)
        return self._extract_arcface(aligned_or_feat)
