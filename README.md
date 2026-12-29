# SAEngine Fire

An engineer enters the occupancy and hazard of each storey and sees which fire protection systems the code pack requires and why. The program sizes standpipes, sprinklers, pumps and the fire reservoir, runs the hydraulic calculation, and lays out sprinkler heads and alarm devices. It also runs life-safety checks on fire resistance, means of escape and compartments.

> **Status: first export, 0.1.0.** This repository holds the code of SAEngine Fire: its Python modules, its screens, its tests and its program definition; the history of its files comes from [saengine](https://github.com/Prince-Khan-workspace/saengine), at commit `39ef1b276be0`. Exported files are edited there and arrive here with the next export; this repository's own files are described in [AGENTS.md](AGENTS.md).

## Tabs

| Tab | What is on it |
| --- | --- |
| **Sprinklers** | Hazard and coverage per storey, head and pipe layout, and the ribbon's sprinkler tools. |
| **Standpipe** | Standpipe and combined risers, fire mains, pumps and pump room, fire tanks and the sleeves still missing, on the storey plan. |
| **Alarm** | Detector, call point and sounder layout, standby battery size, and the ribbon's alarm zoning tools. |
| **Hydraulics** | Fire water demand and reservoir, the network calculation, pump duty and the checks with their clauses. |

## What the code already does

These exist in the single app today and move here.

- Lists the fire protection each occupancy needs, with the clause for each rule. ([requirements.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/requirements.py))
- Calculates standpipe and sprinkler demand, reservoir volume, pump ratings and hanger and riser-support loads. ([supply.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/supply.py))
- Solves the fire mains, standpipes and the most remote sprinkler area with WNTR running EPANET 2.2. ([network.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/network.py))
- Places sprinkler heads per room, routes branch lines and cross mains, and sizes them by the pipe schedule. ([sprinklers.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/sprinklers.py))
- Places smoke and heat detectors, call points, sounders and a panel, and sizes the standby battery. ([alarm.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/alarm.py))
- Checks fire resistance, means of escape, compartments, active systems and fire-fighting access, and marks values the code pack leaves out as not covered. ([life_safety.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/life_safety.py))
- Designs the reinforced-concrete fire tanks with the plumbing tank design and lists the sleeves the risers and mains need. ([report.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/report.py))
- Prepares the fire protection chapter of the project report. ([chapter.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/chapter.py))
- Measures fire tanks, pipes, heads, valves, pumps, extinguishers and alarm devices for the bill of quantities. ([boq.py](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/fire/boq.py))

## Project files

**Edits or publishes**

- The fire section of 07 MEP/mep.json, which is one file shared by all five MEP programs today
- 07 MEP/mep.results/fire-tank-designs.json and the tank models in 07 MEP/mep.results/fire-tanks
- Schedules and reports from some ribbon tools, written to 11 Exports or 07 MEP/exports on request
- To publish: required systems, hydraulic results, life-safety checks and the report chapter
- To publish: pump and tank weights for FEM, measured quantities for BOQ and requested sleeves for Coordination

**Reads, never edits**

| What | From |
| --- | --- |
| Storeys, slabs, beams and stairs (06 BIM/bim.json) | [SAEngine 3D BIM](https://github.com/Prince-Khan-workspace/saengine-bim) |
| Rooms and exit doors (05 Floor Plan/architecture.json) | [SAEngine Floor Plan](https://github.com/Prince-Khan-workspace/saengine-floorplan) |
| Beam depths, slab thicknesses and member sizes (04 Objects/objects.json) and materials (03 Materials/materials.json) | [SAEngine Libraries](https://github.com/Prince-Khan-workspace/saengine-libraries) |
| Soil report for ground tanks (01 Soil Report/soil-report.json) | [SAEngine Soil](https://github.com/Prince-Khan-workspace/saengine-soil) |
| Ground level, construction type and code pack (02 Project Settings/project-settings.json) | [SAEngine Codes](https://github.com/Prince-Khan-workspace/saengine-codes) |
| Plumbing tanks, when the fire water is their reserve | [SAEngine Plumbing](https://github.com/Prince-Khan-workspace/saengine-plumbing) |
| Storey uses, shafts and openings (sections of 07 MEP/mep.json) | [SAEngine Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination) |

## The work, in order

1. Move the shared tank design and network solver out of the plumbing package into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core), with the building reader and occupancy tables; this removes the largest group of wrong-way imports.
2. Move fire resistance, the shared room and routing helpers, and the hazard labels that saengine.library imports from fire.tables into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core).
3. Give the fire section a single owner in the project store, and state how a tank shared with Plumbing is recorded once.
4. Save the sprinkler layout to the project: its window only shows the heads and pipes today. Correct the two sprinkler ribbon tools that read fireProtection.sprinklers; the data model stores heads in fire.sprinklerHeads.
5. Publish requirements, hydraulics, quantities, weights and the report chapter with schemas, and change Drawings, BOQ, Plumbing, Coordination and the Hub's Run All to read them.
6. Decide where requirements, life safety, extinguishers, dampers and smoke control appear: the wireframe has no tab named for them.
7. Split the fire views and calculation windows out of the shared MEP editor into the four tabs, then move the tests and build the installer.

## Done when

- [ ] The program installs and opens a project on a machine with no other SAEngine program.
- [ ] The import check reports no import from fire code into another program.
- [ ] The sample project gives the same required systems, demand, pump duty and tank designs as the single app.
- [ ] The sprinkler schedule and hydraulic report tools list the heads saved from the layout.

## What has to be untangled first

28 imports in this program's code reach into another program today.

| With | Imports | Repair |
| --- | ---: | --- |
| [SAEngine Plumbing](https://github.com/Prince-Khan-workspace/saengine-plumbing) | 14 | Move the tank design, network solver, building reader, sleeve sizes, storage rules and occupancy tables into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core); read the plumbing fire reserve from the project. |
| [SAEngine Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination) | 9 | Move mep.code_pack, mep.rooms, mep.routing and the footprint helper in mep.loads into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core). |
| [SAEngine Electrical](https://github.com/Prince-Khan-workspace/saengine-electrical) | 3 | Move the storey-area function, the floor-framing reader and the beam-crossing and tray-level helpers into [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core). |
| [SAEngine FEM](https://github.com/Prince-Khan-workspace/saengine-fem) | 1 | Move design.fire_resistance into the structural calculations in [SAEngine Core](https://github.com/Prince-Khan-workspace/saengine-core). |
| [SAEngine BOQ](https://github.com/Prince-Khan-workspace/saengine-boq) | 1 | Publish measured fire quantities as a result that BOQ reads, so that fire.boq no longer adds lines to BOQ's bill. |

<details>
<summary>Code that moves in</summary>

| Path in the single app | What |
| --- | --- |
| [`python/src/saengine/fire`](https://github.com/Prince-Khan-workspace/saengine/tree/beta/python/src/saengine/fire) | Requirements, water supply, hydraulics, sprinklers, alarm, life safety and report |
| [`python/src/saengine/features/mep_fire.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_fire.py) | Ribbon tools for hose reels, hydrants, fire doors and seals |
| [`python/src/saengine/features/mep_fire_alarm_zoning.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_fire_alarm_zoning.py) | Ribbon tools for alarm zones and loops |
| [`python/src/saengine/features/mep_fire_dampers.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_fire_dampers.py) | Ribbon tools for fire dampers |
| [`python/src/saengine/features/mep_fire_design.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_fire_design.py) | Ribbon tools for hydraulic design and schedules |
| [`python/src/saengine/features/mep_fire_extinguishers.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_fire_extinguishers.py) | Ribbon tools for portable extinguishers |
| [`python/src/saengine/features/mep_fire_systems_extra.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_fire_systems_extra.py) | Ribbon tools for detection, suppression and signage |
| [`python/src/saengine/features/mep_smoke_control.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_smoke_control.py) | Ribbon tools for smoke control and egress |
| [`python/src/saengine/features/mep_sprinkler.py`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/python/src/saengine/features/mep_sprinkler.py) | Ribbon tools for sprinklers |
| [`workbench/src/vs/workbench/contrib/saengineMep/browser/fireDocument.ts`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/workbench/src/vs/workbench/contrib/saengineMep/browser/fireDocument.ts) | Reads and writes the fire section |
| [`workbench/src/vs/workbench/contrib/saengineMep/browser/firePlan.ts`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/workbench/src/vs/workbench/contrib/saengineMep/browser/firePlan.ts) | Pumps, tanks, mains and risers drawn over the storey plan |
| [`workbench/src/vs/workbench/contrib/saengineMep/browser/fireResults.ts`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/workbench/src/vs/workbench/contrib/saengineMep/browser/fireResults.ts) | Fire results page |
| [`workbench/src/vs/workbench/contrib/saengineMep/browser/fireView.ts`](https://github.com/Prince-Khan-workspace/saengine/blob/beta/workbench/src/vs/workbench/contrib/saengineMep/browser/fireView.ts) | Fire data tables and properties |

</details>

## Not here

- Domestic water supply and tanks: in [SAEngine Plumbing](https://github.com/Prince-Khan-workspace/saengine-plumbing)
- Smoke extract duct runs and sizes: in [SAEngine HVAC](https://github.com/Prince-Khan-workspace/saengine-hvac)
- Generator and emergency lighting tools: in [SAEngine Electrical](https://github.com/Prince-Khan-workspace/saengine-electrical)
- Clash tests for fire mains: in [SAEngine Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination)
- Priced bill of quantities: in [SAEngine BOQ](https://github.com/Prince-Khan-workspace/saengine-boq)

## The suite

| | |
| --- | --- |
| Shared | [Core](https://github.com/Prince-Khan-workspace/saengine-core) · [Shell](https://github.com/Prince-Khan-workspace/saengine-shell) |
| Hub | [Hub](https://github.com/Prince-Khan-workspace/saengine-hub) |
| Setup | [Soil](https://github.com/Prince-Khan-workspace/saengine-soil) · [Codes](https://github.com/Prince-Khan-workspace/saengine-codes) · [Libraries](https://github.com/Prince-Khan-workspace/saengine-libraries) |
| Modeling | [Floor Plan](https://github.com/Prince-Khan-workspace/saengine-floorplan) · [3D BIM](https://github.com/Prince-Khan-workspace/saengine-bim) |
| MEP | [Plumbing](https://github.com/Prince-Khan-workspace/saengine-plumbing) · [HVAC](https://github.com/Prince-Khan-workspace/saengine-hvac) · [Electrical](https://github.com/Prince-Khan-workspace/saengine-electrical) · **Fire** · [Coordination](https://github.com/Prince-Khan-workspace/saengine-coordination) |
| Analysis | [FEM](https://github.com/Prince-Khan-workspace/saengine-fem) · [Substructure](https://github.com/Prince-Khan-workspace/saengine-substructure) |
| Deliverables | [BOQ](https://github.com/Prince-Khan-workspace/saengine-boq) · [Drawings](https://github.com/Prince-Khan-workspace/saengine-drawings) |

The programs install and run separately. They work on the same project folder.

## Licence

AGPL-3.0. See [LICENSE](LICENSE).
