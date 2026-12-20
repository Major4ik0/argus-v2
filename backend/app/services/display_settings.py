"""Public fields shared by the display API and WebSocket."""
DISPLAY_FIELDS = frozenset({
    "carousel_interval", "carousel_active", "start_day_mode", "font_scale",
    "font_scale_display", "font_scale_schedule", "idle_timeout", "camera_flip",
    "camera_mirror", "ticker_text", "ticker_active", "night_mode_enabled",
    "night_mode_start", "night_mode_end", "active_schedule_variant_id",
})


def display_settings(config):
    return {key: value for key, value in config.items() if key in DISPLAY_FIELDS}
