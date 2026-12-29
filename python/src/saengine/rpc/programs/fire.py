# SAEngine: Structural Analysis Engine
# Copyright (C) 2026 SAEngine contributors
# SPDX-License-Identifier: AGPL-3.0-only
"""Fire's JSON-RPC methods (registered by :mod:`saengine.rpc.host`).

- ``mep/fireReport`` ``{projectRoot, mepText?}`` -> the fire protection report (the default pack's Part 4
  systems, sprinklers, hydraulics, reservoir, pumps, ``tankDesigns``, missing sleeves; in a
  worker thread, as the plumbing report)
- ``mep/fireProposals`` ``{projectRoot, mepText?}`` -> ``{tanks, pumps, notes}`` proposed
- ``mep/fireOpenings`` ``{projectRoot, mepText?}`` -> ``{openings, notes}`` still missing
"""

from __future__ import annotations

from typing import Any

from saengine.jsonable import finite
from saengine.rpc.common import _load_mep_and_context, register_mep_systems
from saengine.rpc.shared import _first_line


def fire_report(project_root: str, mep_text: str | None = None) -> dict[str, Any]:
    """The fire protection report of 7 MEP (``saengine.fire.report.fire_report``: the systems
    the default pack's Part 4 requires, sprinklers, hydraulics, water, pumps, the fire tanks' designs,
    missing sleeves), JSON-safe; never raises."""
    from saengine.fire.report import fire_report as report

    try:
        return report(project_root, mep_text)
    except Exception as error:  # noqa: BLE001
        return {"problems": [f"the fire report failed: {_first_line(error)}"]}


def fire_propose(project_root: str, mep_text: str | None = None) -> dict[str, Any]:
    """The fire tanks and pumps SAEngine proposes (07 MEP ``fire.tanks`` and ``fire.pumps``,
    ``sized``): ``{tanks, pumps, notes}`` or ``{problems}``."""
    from saengine.fire.report import fire_report as report

    try:
        result = report(project_root, mep_text, designs=False)
    except Exception as error:  # noqa: BLE001
        return {"problems": [f"the fire report failed: {_first_line(error)}"]}
    if "proposals" not in result:
        return {"problems": result.get("problems") or ["no fire report"]}
    storage = result.get("storage") or {}
    return {**result["proposals"], "notes": storage.get("notes", [])}


def fire_openings(project_root: str, mep_text: str | None = None) -> dict[str, Any]:
    """The sleeves the fire risers and mains still need (07 MEP openings no opening of 07 MEP
    already gives): ``{openings, notes}`` or ``{problems}``."""
    from saengine.fire.report import fire_report as report

    try:
        result = report(project_root, mep_text, designs=False)
    except Exception as error:  # noqa: BLE001
        return {"problems": [f"the fire report failed: {_first_line(error)}"]}
    if "openings" not in result:
        return {"problems": result.get("problems") or ["no fire report"]}
    notes = [n for n in result.get("notes", []) if isinstance(n, str) and "sleeve" in n]
    return {"openings": result["openings"], "notes": notes}


def fire_chapter(project_root: str) -> dict[str, Any]:
    """The fire protection chapter of the project report as the report prints it
    (:func:`saengine.fire.chapter.fire_chapter`, from the saved 07 MEP): ``{"available": False,
    "problem"}`` while 07 MEP has no fire section or a part cannot be read; never raises."""
    from saengine.fire.chapter import fire_chapter as chapter
    from saengine.mep.loads import services_by_discipline
    from saengine.mep.report import _Project

    try:
        project = _Project(project_root)
    except ValueError as error:
        return {"available": False, "problem": _first_line(error), "notes": []}
    if project.mep.fire is None:
        return {"available": False, "problem": "07 MEP has no fire section", "notes": []}
    try:
        groups, _ = services_by_discipline(project.mep, project.materials)
        loaded = {k: e.model_dump(mode="json") for k, e in groups.get("fire", {}).items()}
    except Exception:  # noqa: BLE001 - the chapter still shows, without the load column
        loaded = {}
    try:
        return chapter(project_root, project.mep, loaded)
    except Exception as error:  # noqa: BLE001
        return {"available": False, "problem": f"the fire chapter failed: {_first_line(error)}",
                "notes": []}  # fmt: skip


def fire_sprinklers(
    project_root: str,
    *,
    hazard: str | None = None,
    material: str = "steel",
    ceiling: str = "beams",
) -> dict[str, Any]:
    """Sprinkler head placement and NFPA/BNBC pipe schedule per story (without running tank FE)."""
    from saengine.codes.report_clauses import in_force
    from saengine.fire.sprinklers import floor_sprinklers, layout_story_sprinklers
    from saengine.library.mep import Fire
    from saengine.services import fire_tables as T

    try:
        with in_force(project_root) as pack_problems:
            ctx = _load_mep_and_context(project_root)
            building = ctx["building"]
            rooms = ctx["rooms"]
            mep = ctx["mep"]
            fire = mep.fire or Fire()
            eff_hazard = hazard or getattr(fire, "hazard", None) or "lightI"
            if eff_hazard not in T.DENSITY_AREA:
                eff_hazard = "lightI"

            story_ids: list[str] = []
            if building.known:
                order = building.ordered()
                story_ids = order[:-1] if len(order) > 1 else order
            elif fire.stories:
                story_ids = [s.story for s in fire.stories]
            elif rooms is not None:
                story_ids = list(rooms.stories)

            riser0 = fire.risers[0] if fire.risers else None
            stories_out: list[dict[str, Any]] = []
            all_heads: list[dict[str, Any]] = []
            all_pipes: list[dict[str, Any]] = []
            notes: list[str] = []
            h_offset = 1
            p_offset = 1

            for sid in story_ids:
                poly = building.roof(sid) if building.known else None
                story_rooms = (
                    rooms.story(sid).rooms if (rooms is not None and rooms.story(sid)) else []
                )
                area = (
                    building.floor_area(sid) if building.known else sum(r.area for r in story_rooms)
                )
                if area <= 0 and story_rooms:
                    area = sum(r.area for r in story_rooms)
                if area <= 0:
                    continue
                extent = (
                    (
                        (poly.bounds[2] - poly.bounds[0]) / 1000.0,
                        (poly.bounds[3] - poly.bounds[1]) / 1000.0,
                    )
                    if (poly is not None and not poly.is_empty)
                    else None
                )
                floor_info = floor_sprinklers(area, eff_hazard, ceiling, extent, material)
                if riser0 is not None:
                    rxy = (riser0.x, riser0.y)
                elif poly is not None and not poly.is_empty:
                    c = poly.representative_point()
                    rxy = (float(c.x), float(c.y))
                elif story_rooms:
                    c = story_rooms[0].net.representative_point()
                    rxy = (float(c.x), float(c.y))
                else:
                    rxy = (0.0, 0.0)
                lay = layout_story_sprinklers(
                    sid,
                    rxy,
                    story_rooms,
                    poly,
                    eff_hazard,
                    ceiling,
                    material,
                    head_offset=h_offset,
                    pipe_offset=p_offset,
                )
                h_offset += len(lay["heads"])
                p_offset += len(lay["pipes"])
                all_heads.extend(lay["heads"])
                all_pipes.extend(lay["pipes"])
                stories_out.append(
                    {
                        "story": sid,
                        "area": floor_info["area"],
                        "hazard": eff_hazard,
                        "coverage": floor_info["coverage"],
                        "maxSpacing": floor_info["maxSpacing"],
                        "heads": max(floor_info["heads"], lay["headCount"]),
                        "placedHeads": lay["headCount"],
                        "designArea": floor_info["designArea"],
                        "designHeads": floor_info["designHeads"],
                        "headFlow": floor_info["headFlow"],
                        "demand": floor_info["demand"],
                        "mainSize": lay["mainSize"] or floor_info["mainSize"],
                        "risersNeeded": floor_info["risersNeeded"],
                    }
                )
            if not stories_out:
                notes.append("No floor slabs or rooms found to place sprinklers.")
            return finite(
                {
                    "hazard": eff_hazard,
                    "material": material,
                    "stories": stories_out,
                    "heads": all_heads,
                    "pipes": all_pipes,
                    "headCount": len(all_heads),
                    "totalDemand": round(max((s["demand"] for s in stories_out), default=0.0), 1),
                    "notes": notes,
                    "problems": [*pack_problems, *ctx["problems"]],
                }
            )
    except Exception as error:  # noqa: BLE001
        return {
            "stories": [],
            "heads": [],
            "pipes": [],
            "notes": [],
            "problems": [_first_line(error)],
        }


def fire_alarm(
    project_root: str,
    *,
    standby_hours: float | None = None,
    alarm_minutes: float | None = None,
    ageing_factor: float | None = None,
) -> dict[str, Any]:
    """Fire alarm device layout and battery capacity sizing with optional standby/alarm overrides."""
    from saengine.codes.report_clauses import in_force
    from saengine.fire.alarm import alarm_layout, battery_calculation

    try:
        with in_force(project_root) as pack_problems:
            ctx = _load_mep_and_context(project_root)
            out = alarm_layout(ctx["mep"], ctx["building"], ctx["rooms"], ctx["arch"])
            bat = out.get("battery") or {}
            if standby_hours is not None or alarm_minutes is not None or ageing_factor is not None:
                standby_a = float(bat.get("standbyAmps") or 0.0)
                alarm_a = float(bat.get("alarmAmps") or 0.0)
                bat = battery_calculation(
                    standby_a,
                    alarm_a,
                    standby_hours=float(standby_hours) if standby_hours is not None else None,
                    alarm_minutes=float(alarm_minutes) if alarm_minutes is not None else None,
                    ageing_factor=float(ageing_factor) if ageing_factor is not None else None,
                )
                out["battery"] = bat
            return finite(
                {
                    **out,
                    "notes": list(out.get("notes") or []),
                    "problems": [*pack_problems, *ctx["problems"]],
                }
            )
    except Exception as error:  # noqa: BLE001
        return {
            "devices": [],
            "counts": {},
            "battery": None,
            "notes": [],
            "problems": [_first_line(error)],
        }


def warm() -> None:
    """Imports ahead of the editor's first report."""
    import contextlib

    # Only a head start: when it fails, the report says what is missing.
    with contextlib.suppress(Exception):
        import saengine.fire.report  # noqa: F401


def register(server: Any) -> None:
    """Adds Fire's methods."""
    from saengine.rpc.host import _in_worker, _plain

    register_mep_systems(server)

    # The fire tanks' first designs take as long as the plumbing tanks': in a worker thread.
    @server.feature("mep/fireReport")
    @_in_worker
    def _fire_report(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return fire_report(args["projectRoot"], args.get("mepText"))

    @server.feature("mep/fireChapter")
    @_in_worker
    def _fire_chapter(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return fire_chapter(args["projectRoot"])

    @server.feature("mep/fireProposals")
    def _fire_proposals(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return fire_propose(args["projectRoot"], args.get("mepText"))

    @server.feature("mep/fireOpenings")
    def _fire_openings(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return fire_openings(args["projectRoot"], args.get("mepText"))

    @server.feature("mep/fireSprinklers")
    @_in_worker
    def _mep_fire_sprinklers(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return fire_sprinklers(
            args["projectRoot"],
            hazard=args.get("hazard"),
            material=str(args.get("material") or "steel"),
            ceiling=str(args.get("ceiling") or "beams"),
        )

    @server.feature("mep/fireAlarm")
    @_in_worker
    def _mep_fire_alarm(params: Any) -> dict[str, Any]:
        args = _plain(params)
        return fire_alarm(
            args["projectRoot"],
            standby_hours=args.get("standbyHours"),
            alarm_minutes=args.get("alarmMinutes"),
            ageing_factor=args.get("ageingFactor"),
        )
