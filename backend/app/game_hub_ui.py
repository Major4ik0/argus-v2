import os
from pathlib import Path

from fastapi.responses import HTMLResponse

ASSETS = Path(__file__).with_name("game_hub_assets")


def game_page(
    filename: str,
    headers: dict[str, str],
    *,
    manager: bool = True,
    cs_available: bool = False,
    tavern_editor: bool = False,
) -> HTMLResponse:
    page = (ASSETS / filename).read_text(encoding="utf-8")
    page = page.replace("<!-- tavern-editor -->", '<a class="button secondary" href="/tavern/editor.html">Редактор карт</a>' if tavern_editor else "")
    if filename == "index.html":
        from . import game_manager as gm

        p = gm.settings.tavern
        if not p.visible:
            page = page.replace('<div class="tavern">', '<div class="tavern" hidden>')
        elif "tavern" not in gm.clients:
            page = page.replace(
                'href="/tavern/?play=1">Играть',
                'aria-disabled="true">Временно недоступна',
            )
        if gm.settings.cs.visible and not cs_available:
            page = page.replace(
                "<!-- cs-game -->",
                '<section class="cs-game"><h2>Counter-Strike</h2><p>Временно недоступна</p></section>',
            )
        cs_available = cs_available and gm.settings.cs.visible
    if cs_available:
        page = page.replace(
            "<!-- cs-game -->", (ASSETS / "cs.html").read_text(encoding="utf-8")
        )
    if os.getenv("CS_SNOKI_MAP"):
        page = page.replace(
            "<!-- zombi-game -->",
            '<section class="cs-game"><div><span class="tag">SNoKi</span>'
            '<h2>CS Zombi</h2><p>Заражение, оборона и боты.</p></div>'
            '<a class="button secondary" href="/tavern/cs/?game=zombi">Играть</a></section>',
        )
    fragment = (ASSETS / "manager.html").read_text(encoding="utf-8") if manager else ""
    restricted = filename == "restricted.html"
    back_label = "← К экрану ограничения" if restricted else "← К играм"
    page = page.replace(
        "<!-- game-manager -->", fragment.replace("<!-- manager-back -->", back_label)
    )
    if restricted:
        page = page.replace(
            "<!-- manager-style -->",
            '<link rel="stylesheet" href="/tavern/access-ui/hub.css">'
            if manager
            else "",
        )
        page = page.replace(
            "<!-- manager-script -->",
            '<script defer src="/tavern/access-ui/hub.js"></script>' if manager else "",
        )
        page = page.replace(
            "<!-- manager-button -->",
            '<button id="manage" class="secondary" type="button">Управление играми</button>'
            if manager
            else "",
        )
    return HTMLResponse(page, headers=headers)
