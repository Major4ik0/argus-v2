from pathlib import Path

from fastapi.responses import HTMLResponse

ASSETS = Path(__file__).with_name("game_hub_assets")


def game_page(filename: str, headers: dict[str, str], *, manager: bool = True, tavern_editor: bool = False) -> HTMLResponse:
    page = (ASSETS / filename).read_text(encoding="utf-8")
    fragment = (ASSETS / "manager.html").read_text(encoding="utf-8") if manager else ""
    restricted = filename == "restricted.html"
    back_label = "← К экрану ограничения" if restricted else "← К играм"
    page = page.replace("<!-- game-manager -->", fragment.replace("<!-- manager-back -->", back_label))
    page = page.replace(
        "<!-- tavern-editor -->",
        '<a class="button secondary" href="/tavern/editor.html">Редактор таверны</a>' if tavern_editor else "",
    )
    if restricted:
        page = page.replace(
            "<!-- manager-style -->", '<link rel="stylesheet" href="/tavern/access-ui/hub.css">' if manager else "",
        )
        page = page.replace(
            "<!-- manager-script -->", '<script defer src="/tavern/access-ui/hub.js"></script>' if manager else "",
        )
        page = page.replace(
            "<!-- manager-button -->",
            '<button id="manage" class="secondary" type="button">Управление играми</button>' if manager else "",
        )
    return HTMLResponse(page, headers=headers)
