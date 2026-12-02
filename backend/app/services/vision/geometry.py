# -*- coding: utf-8 -*-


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
        w = b2 - b0
        h = b3 - b1
    else:
        w, h = b2, b3

    if w < 50 or h < 50:
        return False
    if w > frame_w * 0.9 or h > frame_h * 0.9:
        return False

    aspect_ratio = float(h) / float(w)
    if not (0.75 <= aspect_ratio <= 1.40):
        return False

    return True
