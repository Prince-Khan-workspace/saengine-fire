/*---------------------------------------------------------------------------------------------
 *  Copyright (c) SAEngine contributors. All rights reserved.
 *  Licensed under the AGPL-3.0-only license. See LICENSE in the repository root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Codicon } from '../../../../base/common/codicons.js';
import { localize } from '../../../../nls.js';
import { DataPanelRow, IDataPanelMetric, IDataPanelTable } from '../../saengineProject/browser/engineDataPanelRegistry.js';
import { asArray, asBag, asStrings, formatOpeningSize, num, openMepSectionAction, registerMepPanel, str } from './mepDataPanels.js';

registerMepPanel({
	id: 'saengine.mep.fire.sprinklers',
	title: localize('u3.mep.spr.title', "Sprinkler Layout & Pipe Schedule"),
	part: 'mep',
	icon: Codicon.flame,
	help: localize('u3.mep.spr.help', "Places sprinkler heads per room and sizes branch and cross-main piping per NFPA 13 / BNBC 2020 Part 4."),
	fields: [
		{
			key: 'hazard',
			label: localize('u3.mep.spr.hazard', "Occupancy Hazard"),
			type: 'select',
			defaultValue: 'lightI',
			options: [
				{ value: 'lightI', label: localize('u3.mep.spr.lightI', "Light Hazard") },
				{ value: 'ordinaryI', label: localize('u3.mep.spr.ordI', "Ordinary Hazard Group 1") },
				{ value: 'ordinaryII', label: localize('u3.mep.spr.ordII', "Ordinary Hazard Group 2") },
				{ value: 'extraI', label: localize('u3.mep.spr.extraI', "Extra Hazard Group 1") },
			],
		},
		{
			key: 'material',
			label: localize('u3.mep.spr.material', "Pipe Material"),
			type: 'select',
			defaultValue: 'steel',
			options: [
				{ value: 'steel', label: localize('u3.mep.spr.matSteel', "Black Steel") },
				{ value: 'cpvc', label: localize('u3.mep.spr.matCpvc', "CPVC") },
				{ value: 'copper', label: localize('u3.mep.spr.matCopper', "Copper") },
			],
		},
		{
			key: 'ceiling',
			label: localize('u3.mep.spr.ceiling', "Ceiling Type"),
			type: 'select',
			defaultValue: 'beams',
			options: [
				{ value: 'beams', label: localize('u3.mep.spr.ceilBeams', "Exposed Beams / Combustible") },
				{ value: 'smooth', label: localize('u3.mep.spr.ceilSmooth', "Smooth / Suspended") },
			],
		},
	],
	secondaryActions: openMepSectionAction('fire', localize('u3.mep.spr.openSec', "Open MEP Fire")),
	run: async (ctx, values) => {
		const raw = asBag(await ctx.engineRequest('mep/fireSprinklers', {
			projectRoot: ctx.project!.root.fsPath,
			hazard: String(values.hazard || 'lightI'),
			material: String(values.material || 'steel'),
			ceiling: String(values.ceiling || 'beams'),
		}));
		const stories = asArray(raw.stories).map(asBag);
		const pipes = asArray(raw.pipes).map(asBag);
		const heads = asArray(raw.heads).map(asBag);

		const storyRows: DataPanelRow[] = stories.map(s => ({
			story: str(s.story),
			area: num(s.area) ?? 0,
			coverage: num(s.coverage) ?? 0,
			maxSpacing: num(s.maxSpacing) ?? 0,
			placedHeads: num(s.placedHeads) ?? 0,
			designArea: num(s.designArea) ?? 0,
			demand: num(s.demand) ?? 0,
			mainSize: num(s.mainSize) ?? '–',
			risersNeeded: num(s.risersNeeded) ?? 1,
		}));

		const pipeRows: DataPanelRow[] = pipes.map(p => ({
			id: str(p.id),
			story: str(p.story),
			kind: str(p.kind),
			diameter: num(p.diameter) ?? 0,
			heads: num(p.heads) ?? 0,
		}));

		const headRows: DataPanelRow[] = heads.map(h => ({
			id: str(h.id),
			story: str(h.story),
			room: str(h.room, '–'),
			x: num(h.x) ?? 0,
			y: num(h.y) ?? 0,
			kFactor: num(h.kFactor) ?? 0,
		}));

		return {
			metrics: [
				{ label: localize('u3.mep.spr.mHeads', "Placed Heads"), value: String(raw.headCount ?? headRows.length), tone: headRows.length ? 'ok' : 'warn' },
				{ label: localize('u3.mep.spr.mDemand', "Governing Demand"), value: `${num(raw.totalDemand) ?? 0} L/min` },
				{ label: localize('u3.mep.spr.mPipes', "Pipe Segments"), value: String(pipeRows.length) },
				{ label: localize('u3.mep.spr.mHazard', "Hazard"), value: str(raw.hazard, String(values.hazard)) },
			],
			tables: [
				{
					id: 'stories',
					title: localize('u3.mep.spr.storiesTab', "Story Sprinkler Summary"),
					columns: [
						{ key: 'story', title: localize('u3.mep.spr.colStory', "Story") },
						{ key: 'area', title: localize('u3.mep.spr.colArea', "Area [m²]"), type: 'number', align: 'right' },
						{ key: 'coverage', title: localize('u3.mep.spr.colCov', "Max Cover [m²]"), type: 'number', align: 'right' },
						{ key: 'maxSpacing', title: localize('u3.mep.spr.colSpace', "Max Space [m]"), type: 'number', align: 'right' },
						{ key: 'placedHeads', title: localize('u3.mep.spr.colHeads', "Heads"), type: 'number', align: 'right' },
						{ key: 'designArea', title: localize('u3.mep.spr.colDesArea', "Design Area [m²]"), type: 'number', align: 'right' },
						{ key: 'demand', title: localize('u3.mep.spr.colDemand', "Demand [L/min]"), type: 'number', align: 'right' },
						{ key: 'mainSize', title: localize('u3.mep.spr.colMain', "Main [mm]"), type: 'number', align: 'right' },
						{ key: 'risersNeeded', title: localize('u3.mep.spr.colRisers', "Risers"), type: 'number', align: 'right' },
					],
					rows: storyRows,
				},
				{
					id: 'pipes',
					title: localize('u3.mep.spr.pipesTab', "Pipe Schedule"),
					columns: [
						{ key: 'id', title: localize('u3.mep.spr.colPId', "Pipe") },
						{ key: 'story', title: localize('u3.mep.spr.colPStory', "Story") },
						{ key: 'kind', title: localize('u3.mep.spr.colPKind', "Kind") },
						{ key: 'diameter', title: localize('u3.mep.spr.colPDia', "DN [mm]"), type: 'number', align: 'right' },
						{ key: 'heads', title: localize('u3.mep.spr.colPHeads', "Downstream Heads"), type: 'number', align: 'right' },
					],
					rows: pipeRows,
				},
				{
					id: 'heads',
					title: localize('u3.mep.spr.headsTab', "Sprinkler Heads"),
					columns: [
						{ key: 'id', title: localize('u3.mep.spr.colHId', "Head") },
						{ key: 'story', title: localize('u3.mep.spr.colHStory', "Story") },
						{ key: 'room', title: localize('u3.mep.spr.colHRoom', "Room") },
						{ key: 'x', title: localize('u3.mep.spr.colHX', "X [mm]"), type: 'number', align: 'right' },
						{ key: 'y', title: localize('u3.mep.spr.colHY', "Y [mm]"), type: 'number', align: 'right' },
						{ key: 'kFactor', title: localize('u3.mep.spr.colHK', "K-Factor"), type: 'number', align: 'right' },
					],
					rows: headRows,
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.fire.alarm',
	title: localize('u3.mep.alarm.title', "Fire Alarm Layout & Battery Sizing"),
	part: 'mep',
	icon: Codicon.warning,
	help: localize('u3.mep.alarm.help', "Places smoke/heat detectors, manual call points, sounders and FACP per NFPA 72 / BS 5839-1 and calculates standby battery Ah capacity."),
	fields: [
		{ key: 'standbyHours', label: localize('u3.mep.alarm.standby', "Standby [h]"), type: 'number', defaultValue: 24, min: 1, step: '1' },
		{ key: 'alarmMinutes', label: localize('u3.mep.alarm.alarmMin', "Alarm Duration [min]"), type: 'number', defaultValue: 30, min: 5, step: '5' },
		{ key: 'ageingFactor', label: localize('u3.mep.alarm.ageing', "Ageing Factor"), type: 'number', defaultValue: 1.25, min: 1, step: '0.05' },
	],
	secondaryActions: openMepSectionAction('fire', localize('u3.mep.alarm.openSec', "Open MEP Fire")),
	run: async (ctx, values) => {
		const raw = asBag(await ctx.engineRequest('mep/fireAlarm', {
			projectRoot: ctx.project!.root.fsPath,
			standbyHours: Number(values.standbyHours) || 24,
			alarmMinutes: Number(values.alarmMinutes) || 30,
			ageingFactor: Number(values.ageingFactor) || 1.25,
		}));
		const devices = asArray(raw.devices).map(asBag);
		const counts = asBag(raw.counts);
		const bat = asBag(raw.battery);

		const summaryRows: DataPanelRow[] = [
			...Object.entries(counts).map(([k, v]) => ({ item: `Device count: ${k}`, value: num(v) ?? 0, unit: 'nos' })),
			...(Object.keys(bat).length ? [
				{ item: localize('u3.mep.alarm.sStandbyA', "Standby Current"), value: num(bat.standbyAmps) ?? 0, unit: 'A' },
				{ item: localize('u3.mep.alarm.sAlarmA', "Alarm Current"), value: num(bat.alarmAmps) ?? 0, unit: 'A' },
				{ item: localize('u3.mep.alarm.sStandbyAh', "Standby Charge"), value: num(bat.standbyAh) ?? 0, unit: 'Ah' },
				{ item: localize('u3.mep.alarm.sAlarmAh', "Alarm Charge"), value: num(bat.alarmAh) ?? 0, unit: 'Ah' },
				{ item: localize('u3.mep.alarm.sAgeing', "Ageing Factor"), value: num(bat.ageingFactor) ?? 1.25, unit: '-' },
				{ item: localize('u3.mep.alarm.sReqAh', "Required Battery Capacity"), value: num(bat.requiredAh) ?? 0, unit: 'Ah' },
				{ item: localize('u3.mep.alarm.sRecAh', "Recommended Standard Battery"), value: num(bat.recommendedAh) ?? 0, unit: 'Ah' },
			] : []),
		];

		const deviceRows: DataPanelRow[] = devices.map(d => ({
			id: str(d.id),
			kind: str(d.kind),
			story: str(d.story),
			room: str(d.room, '–'),
			zone: str(d.zone),
			x: num(d.x) ?? 0,
			y: num(d.y) ?? 0,
		}));

		return {
			metrics: [
				{ label: localize('u3.mep.alarm.mDevices', "Devices"), value: String(deviceRows.length), tone: deviceRows.length ? 'ok' : 'warn' },
				{ label: localize('u3.mep.alarm.mStandbyA', "Standby Current"), value: `${num(bat.standbyAmps) ?? 0} A` },
				{ label: localize('u3.mep.alarm.mReqAh', "Required Battery"), value: `${num(bat.requiredAh) ?? 0} Ah` },
				{ label: localize('u3.mep.alarm.mRecAh', "Recommended Battery"), value: `${num(bat.recommendedAh) ?? 0} Ah`, tone: num(bat.recommendedAh) ? 'ok' : 'neutral' },
			],
			tables: [
				{
					id: 'summary',
					title: localize('u3.mep.alarm.sumTab', "Device Counts & Battery Sizing"),
					columns: [
						{ key: 'item', title: localize('u3.mep.alarm.colItem', "Parameter") },
						{ key: 'value', title: localize('u3.mep.alarm.colVal', "Value"), type: 'number', align: 'right' },
						{ key: 'unit', title: localize('u3.mep.alarm.colUnit', "Unit") },
					],
					rows: summaryRows,
				},
				{
					id: 'devices',
					title: localize('u3.mep.alarm.devTab', "Alarm Devices"),
					columns: [
						{ key: 'id', title: localize('u3.mep.alarm.colDId', "Device") },
						{ key: 'kind', title: localize('u3.mep.alarm.colDKind', "Type") },
						{ key: 'story', title: localize('u3.mep.alarm.colDStory', "Story") },
						{ key: 'room', title: localize('u3.mep.alarm.colDRoom', "Room") },
						{ key: 'zone', title: localize('u3.mep.alarm.colDZone', "Zone") },
						{ key: 'x', title: localize('u3.mep.alarm.colDX', "X [mm]"), type: 'number', align: 'right' },
						{ key: 'y', title: localize('u3.mep.alarm.colDY', "Y [mm]"), type: 'number', align: 'right' },
					],
					rows: deviceRows,
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.fire.proposals',
	title: localize('u3.mep.fireProp.title', "Fire Water Supply Proposals"),
	part: 'mep',
	icon: Codicon.database,
	help: localize('u3.mep.fireProp.help', "Computes proposed fire water storage tanks and main/standby/jockey fire pump sets for the project."),
	secondaryActions: openMepSectionAction('fire', localize('u3.mep.fireProp.openSec', "Open MEP Fire")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/fireProposals', {
			projectRoot: ctx.project!.root.fsPath,
		}));
		const tanks = asArray(raw.tanks).map(asBag);
		const pumps = asArray(raw.pumps).map(asBag);

		const tankRows: DataPanelRow[] = tanks.map(t => ({
			id: str(t.id),
			kind: str(t.kind),
			length: num(t.length) ?? 0,
			width: num(t.width) ?? 0,
			waterDepth: num(t.waterDepth) ?? 0,
			freeboard: num(t.freeboard) ?? 0,
			compartments: num(t.compartments) ?? 1,
			construction: str(t.construction, 'rc'),
		}));

		const pumpRows: DataPanelRow[] = pumps.map(p => ({
			id: str(p.id),
			duty: str(p.duty),
			story: str(p.story, '–'),
			flow: num(p.flow) ?? 0,
			head: num(p.head) ?? 0,
			power: num(p.power) ?? 0,
			operatingWeight: num(p.operatingWeight) ?? 0,
			size: `${str(p.length, '–')}×${str(p.width, '–')}×${str(p.height, '–')} mm`,
		}));

		const mainPump = pumps.find(p => p.duty === 'main');
		return {
			metrics: [
				{ label: localize('u3.mep.fireProp.mTanks', "Proposed Tanks"), value: String(tankRows.length) },
				{ label: localize('u3.mep.fireProp.mPumps', "Proposed Pumps"), value: String(pumpRows.length) },
				{ label: localize('u3.mep.fireProp.mMain', "Main Pump Duty"), value: mainPump ? `${num(mainPump.flow) ?? 0} L/min @ ${num(mainPump.head) ?? 0} m` : '–' },
			],
			tables: [
				{
					id: 'tanks',
					title: localize('u3.mep.fireProp.tanksTab', "Proposed Fire Tanks"),
					columns: [
						{ key: 'id', title: localize('u3.mep.fireProp.colTId', "Tank") },
						{ key: 'kind', title: localize('u3.mep.fireProp.colTKind', "Kind") },
						{ key: 'length', title: localize('u3.mep.fireProp.colTLen', "Length [mm]"), type: 'number', align: 'right' },
						{ key: 'width', title: localize('u3.mep.fireProp.colTWid', "Width [mm]"), type: 'number', align: 'right' },
						{ key: 'waterDepth', title: localize('u3.mep.fireProp.colTDepth', "Depth [mm]"), type: 'number', align: 'right' },
						{ key: 'freeboard', title: localize('u3.mep.fireProp.colTFree', "Freeboard [mm]"), type: 'number', align: 'right' },
						{ key: 'compartments', title: localize('u3.mep.fireProp.colTComp', "Compartments"), type: 'number', align: 'right' },
						{ key: 'construction', title: localize('u3.mep.fireProp.colTConst', "Construction") },
					],
					rows: tankRows,
					emptyMessage: localize('u3.mep.fireProp.noTanks', "Existing tanks satisfy fire demand or no fire stories configured yet."),
				},
				{
					id: 'pumps',
					title: localize('u3.mep.fireProp.pumpsTab', "Proposed Fire Pumps"),
					columns: [
						{ key: 'id', title: localize('u3.mep.fireProp.colPId', "Pump") },
						{ key: 'duty', title: localize('u3.mep.fireProp.colPDuty', "Duty") },
						{ key: 'story', title: localize('u3.mep.fireProp.colPStory', "Story") },
						{ key: 'flow', title: localize('u3.mep.fireProp.colPFlow', "Flow [L/min]"), type: 'number', align: 'right' },
						{ key: 'head', title: localize('u3.mep.fireProp.colPHead', "Head [m]"), type: 'number', align: 'right' },
						{ key: 'power', title: localize('u3.mep.fireProp.colPPower', "Power [kW]"), type: 'number', align: 'right' },
						{ key: 'operatingWeight', title: localize('u3.mep.fireProp.colPWeight', "Weight [kN]"), type: 'number', align: 'right' },
						{ key: 'size', title: localize('u3.mep.fireProp.colPSize', "Dimensions") },
					],
					rows: pumpRows,
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.fire.requirements',
	title: localize('u3.mep.fireReq.title', "Fire Protection Code Requirements"),
	part: 'mep',
	icon: Codicon.checklist,
	help: localize('u3.mep.fireReq.help', "Evaluates required active fire systems (hydrants, sprinklers, alarm, extinguishers), occupancy hazard classification, and clauses."),
	secondaryActions: openMepSectionAction('fire', localize('u3.mep.fireReq.openSec', "Open MEP Fire")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/fireReport', {
			projectRoot: ctx.project!.root.fsPath,
		}));
		const req = asBag(raw.requirements);
		const systems = asArray(req.systems).map(asBag);
		const rules = asArray(req.rules).map(asBag);
		const stories = asArray(raw.stories).map(asBag);
		const checks = asArray(raw.checks).map(asBag);

		const systemRows: DataPanelRow[] = systems.map(s => ({
			label: str(s.label || s.system),
			status: str(s.status),
			provided: s.provided ? 'Yes' : 'No',
			reasons: asStrings(s.reasons).join(' · ') || '–',
		}));

		const storyRows: DataPanelRow[] = stories.map(s => {
			const spr = asBag(s.sprinklers);
			return {
				story: str(s.story),
				occupancy: str(s.occupancy, '–'),
				group: str(s.group, '–'),
				hazard: str(s.hazard, '–'),
				area: num(s.area) ?? 0,
				sprinklered: s.sprinklered ? 'Yes' : 'No',
				heads: num(spr.heads) ?? '–',
				extinguishers: num(s.extinguishers) ?? '–',
				callPoints: num(s.callPoints) ?? '–',
				detectors: num(s.detectors) ?? '–',
			};
		});

		const ruleRows: DataPanelRow[] = rules.map(r => ({
			group: str(r.group),
			clause: str(r.clause),
			text: str(r.text),
		}));

		const requiredCount = systems.filter(s => s.status === 'required').length;
		const failing = checks.filter(c => c.ok === false).length;
		return {
			metrics: [
				{ label: localize('u3.mep.fireReq.mReq', "Required Systems"), value: String(requiredCount) },
				{ label: localize('u3.mep.fireReq.mHigh', "Building Class"), value: req.highRise ? localize('u3.mep.fireReq.highRise', "High-Rise") : localize('u3.mep.fireReq.standard', "Standard") },
				{ label: localize('u3.mep.fireReq.mStories', "Stories"), value: String(storyRows.length) },
				{ label: localize('u3.mep.fireReq.mFail', "Failing Checks"), value: String(failing), tone: failing ? 'fail' : 'ok' },
			],
			tables: [
				{
					id: 'systems',
					title: localize('u3.mep.fireReq.systemsTab', "Required Fire Protection Systems"),
					columns: [
						{ key: 'label', title: localize('u3.mep.fireReq.colSystem', "System") },
						{ key: 'status', title: localize('u3.mep.fireReq.colStatus', "Requirement") },
						{ key: 'provided', title: localize('u3.mep.fireReq.colProvided', "Designed") },
						{ key: 'reasons', title: localize('u3.mep.fireReq.colReason', "Clauses & Basis") },
					],
					rows: systemRows,
				},
				{
					id: 'stories',
					title: localize('u3.mep.fireReq.storiesTab', "Floor Classifications & Devices"),
					columns: [
						{ key: 'story', title: localize('u3.mep.fireReq.colFStory', "Story") },
						{ key: 'occupancy', title: localize('u3.mep.fireReq.colFOcc', "Occupancy") },
						{ key: 'group', title: localize('u3.mep.fireReq.colFGroup', "Group") },
						{ key: 'hazard', title: localize('u3.mep.fireReq.colFHaz', "Hazard") },
						{ key: 'area', title: localize('u3.mep.fireReq.colFArea', "Area [m²]"), type: 'number', align: 'right' },
						{ key: 'sprinklered', title: localize('u3.mep.fireReq.colFSpr', "Sprinklered") },
						{ key: 'heads', title: localize('u3.mep.fireReq.colFHeads', "Heads"), type: 'number', align: 'right' },
						{ key: 'extinguishers', title: localize('u3.mep.fireReq.colFExt', "Extinguishers"), type: 'number', align: 'right' },
						{ key: 'callPoints', title: localize('u3.mep.fireReq.colFMcp', "Call Points"), type: 'number', align: 'right' },
						{ key: 'detectors', title: localize('u3.mep.fireReq.colFDet', "Detectors"), type: 'number', align: 'right' },
					],
					rows: storyRows,
				},
				{
					id: 'rules',
					title: localize('u3.mep.fireReq.rulesTab', "Applicable Code Clauses"),
					columns: [
						{ key: 'group', title: localize('u3.mep.fireReq.colRGrp', "Group") },
						{ key: 'clause', title: localize('u3.mep.fireReq.colRClause', "Clause") },
						{ key: 'text', title: localize('u3.mep.fireReq.colRText', "Requirement") },
					],
					rows: ruleRows,
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

/** The rows of one of the fire chapter's string tables, keyed as the columns. */
function chapterRows(value: unknown, keys: readonly string[]): DataPanelRow[] {
	return asArray(value).map(row => {
		const cells = asArray(row);
		const out: Record<string, string> = {};
		keys.forEach((key, i) => out[key] = str(cells[i], '–'));
		return out;
	});
}

/** The life-safety part of the fire chapter (checks FP-01 to FP-12): its metrics and tables. */
function lifeSafetyPanel(value: unknown): { metrics: IDataPanelMetric[]; tables: IDataPanelTable[]; notes: string[]; problems: string[] } {
	const ls = asBag(value);
	if (ls.available !== true) {
		const problem = str(ls.problem);
		return { metrics: [], tables: [], notes: [], problems: problem ? [problem] : [] };
	}
	const failed = num(ls.failed) ?? 0;
	const notChecked = num(ls.notChecked) ?? 0;
	const checks = asArray(ls.checks);
	const result = (key: string) => ({ key, title: localize('u3.mep.fireLs.colResult', "Result") });
	const basis = (key: string) => ({ key, title: localize('u3.mep.fireLs.colBasis', "Basis") });
	return {
		metrics: [
			{ label: localize('u3.mep.fireLs.mFail', "Failing Life-Safety Checks"), value: `${failed} / ${checks.length}`, tone: failed ? 'fail' : 'ok' },
			{ label: localize('u3.mep.fireLs.mNotChecked', "Not Checked (Inputs Missing)"), value: String(notChecked), tone: notChecked ? 'warn' : 'ok' },
		],
		tables: [
			{
				id: 'lsClassification',
				title: localize('u3.mep.fireLs.classTab', "Life Safety: Classification"),
				columns: [
					{ key: 'item', title: localize('u3.mep.fireLs.colItem', "Item") },
					{ key: 'value', title: localize('u3.mep.fireLs.colValue', "Value") },
					basis('basis'),
				],
				rows: chapterRows(ls.classification, ['item', 'value', 'basis']),
			},
			{
				id: 'lsSchedule',
				title: localize('u3.mep.fireLs.scheduleTab', "Fire Resistance Schedule"),
				columns: [
					{ key: 'element', title: localize('u3.mep.fireLs.colElement', "Element") },
					{ key: 'required', title: localize('u3.mep.fireLs.colRequired', "Required"), align: 'right' },
					{ key: 'provided', title: localize('u3.mep.fireLs.colProvided', "Provided"), align: 'right' },
					{ key: 'from', title: localize('u3.mep.fireLs.colFrom', "Provided By") },
					result('result'),
					basis('basis'),
				],
				rows: chapterRows(ls.schedule, ['element', 'required', 'provided', 'from', 'result', 'basis']),
			},
			{
				id: 'lsEgress',
				title: localize('u3.mep.fireLs.egressTab', "Means of Escape"),
				columns: [
					{ key: 'story', title: localize('u3.mep.fireLs.colStory', "Storey") },
					{ key: 'use', title: localize('u3.mep.fireLs.colUse', "Use") },
					{ key: 'area', title: localize('u3.mep.fireLs.colArea', "Area [m²]"), align: 'right' },
					{ key: 'load', title: localize('u3.mep.fireLs.colLoad', "Occupants"), align: 'right' },
					{ key: 'exits', title: localize('u3.mep.fireLs.colExits', "Exits Required / Provided"), align: 'right' },
					{ key: 'travel', title: localize('u3.mep.fireLs.colTravel', "Travel / Limit [m]"), align: 'right' },
					{ key: 'stairs', title: localize('u3.mep.fireLs.colStairs', "Stair Width Required / Provided [mm]"), align: 'right' },
					{ key: 'doors', title: localize('u3.mep.fireLs.colDoors', "Door Width Required / Provided [mm]"), align: 'right' },
				],
				rows: chapterRows(ls.egress, ['story', 'use', 'area', 'load', 'exits', 'travel', 'stairs', 'doors']),
			},
			{
				id: 'lsCompartments',
				title: localize('u3.mep.fireLs.compTab', "Compartments"),
				columns: [
					{ key: 'story', title: localize('u3.mep.fireLs.colStory', "Storey") },
					{ key: 'undivided', title: localize('u3.mep.fireLs.colUndivided', "Undivided [m²]"), align: 'right' },
					{ key: 'limit', title: localize('u3.mep.fireLs.colLimit', "Limit [m²]"), align: 'right' },
					result('result'),
					basis('basis'),
				],
				rows: chapterRows(ls.compartments, ['story', 'undivided', 'limit', 'result', 'basis']),
			},
			{
				id: 'lsSystems',
				title: localize('u3.mep.fireLs.systemsTab', "Active Systems"),
				columns: [
					{ key: 'system', title: localize('u3.mep.fireLs.colSystem', "System") },
					{ key: 'status', title: localize('u3.mep.fireLs.colStatus', "Requirement") },
					{ key: 'provided', title: localize('u3.mep.fireLs.colDesigned', "Designed") },
					{ key: 'why', title: localize('u3.mep.fireLs.colWhy', "Clauses & Basis") },
				],
				rows: chapterRows(ls.systems, ['system', 'status', 'provided', 'why']),
			},
			{
				id: 'lsAccess',
				title: localize('u3.mep.fireLs.accessTab', "Fire-Fighting Access"),
				columns: [
					{ key: 'item', title: localize('u3.mep.fireLs.colItem', "Item") },
					{ key: 'required', title: localize('u3.mep.fireLs.colRequired', "Required"), align: 'right' },
					{ key: 'provided', title: localize('u3.mep.fireLs.colProvided', "Provided"), align: 'right' },
					result('result'),
					basis('basis'),
				],
				rows: chapterRows(ls.access, ['item', 'required', 'provided', 'result', 'basis']),
			},
			{
				id: 'lsChecks',
				title: localize('u3.mep.fireLs.checksTab', "Life-Safety Checks"),
				columns: [
					{ key: 'id', title: localize('u3.mep.fireLs.colId', "Id") },
					{ key: 'name', title: localize('u3.mep.fireLs.colCheck', "Check") },
					{ key: 'demand', title: localize('u3.mep.fireLs.colDemand', "Demand"), align: 'right' },
					{ key: 'capacity', title: localize('u3.mep.fireLs.colCapacity', "Capacity"), align: 'right' },
					{ key: 'unit', title: localize('u3.mep.fireLs.colUnit', "Unit") },
					{ key: 'utilisation', title: localize('u3.mep.fireLs.colUtil', "Utilisation"), align: 'right' },
					result('result'),
					{ key: 'clause', title: localize('u3.mep.fireLs.colClause', "Clause") },
					{ key: 'note', title: localize('u3.mep.fireLs.colNote', "Note") },
				],
				rows: chapterRows(ls.checks, ['id', 'name', 'demand', 'capacity', 'unit', 'utilisation', 'result', 'clause', 'note']),
			},
		],
		notes: [...(ls.practice === true && str(ls.regulation) ? [str(ls.regulation)] : []), ...asStrings(ls.notes)],
		problems: [],
	};
}

registerMepPanel({
	id: 'saengine.mep.fire.chapter',
	title: localize('u3.mep.fireChap.title', "Fire Protection Report Chapter"),
	part: 'mep',
	icon: Codicon.fileText,
	help: localize('u3.mep.fireChap.help', "The fire protection chapter as the design report prints it, from the saved MEP: the systems the code pack requires, the floors, the water and reservoir, the pumps, the fire tanks and their loads on the structure, the hanger loads, the sleeves still missing, the test pressures and the checks with their clauses; then the life-safety checks: the building's classification, the fire resistance its elements need against what they have, each storey's means of escape (occupant load, exits, travel distance, exit separation, stair and door widths), the compartments, the active systems and the fire-fighting access, by the code pack in force. Their inputs are in MEP > Fire > Life safety."),
	secondaryActions: openMepSectionAction('fire', localize('u3.mep.fireChap.openSec', "Open MEP Fire")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/fireChapter', {
			projectRoot: ctx.project!.root.fsPath,
		}));
		const life = lifeSafetyPanel(raw.lifeSafety);
		if (raw.available !== true) {
			const problem = str(raw.problem);
			if (life.tables.length) {
				// The code pack gives the life-safety checks without the fire protection design.
				return { ...life, notes: [...life.notes, ...(problem ? [problem] : [])] };
			}
			return {
				metrics: [],
				tables: [],
				notes: asStrings(raw.notes),
				problems: [problem || localize('u3.mep.fireChap.none', "The MEP has no fire section yet: add the fire protection in MEP > Fire first.")],
			};
		}
		const failed = num(raw.failed) ?? 0;
		const checks = asArray(raw.checks);
		const text = (key: string, label: string): DataPanelRow[] => str(raw[key]) ? [{ item: label, value: str(raw[key]) }] : [];
		const general: DataPanelRow[] = [
			...text('highRise', localize('u3.mep.fireChap.highRise', "Building height")),
			...text('firePlan', localize('u3.mep.fireChap.firePlan', "Fire plan")),
			...text('pumpRoom', localize('u3.mep.fireChap.pumpRoom', "Pump room")),
			...chapterRows(raw.water, ['item', 'value']),
		];
		const itemValue = [
			{ key: 'item', title: localize('u3.mep.fireChap.colItem', "Item") },
			{ key: 'value', title: localize('u3.mep.fireChap.colValue', "Value") },
		];
		return {
			metrics: [
				{ label: localize('u3.mep.fireChap.mSystems', "Systems"), value: String(asArray(raw.systems).length) },
				{ label: localize('u3.mep.fireChap.mStories', "Stories"), value: String(asArray(raw.stories).length) },
				{ label: localize('u3.mep.fireChap.mTanks', "Fire Tanks"), value: String(asArray(raw.tanks).length) },
				{ label: localize('u3.mep.fireChap.mFail', "Failing Checks"), value: `${failed} / ${checks.length}`, tone: failed ? 'fail' : 'ok' },
				...life.metrics,
			],
			tables: [
				{
					id: 'summary',
					title: localize('u3.mep.fireChap.summaryTab', "Summary"),
					columns: [
						{ key: 'n', title: '#' },
						{ key: 'line', title: localize('u3.mep.fireChap.colLine', "Finding") },
					],
					rows: chapterRows(raw.summary, ['n', 'line']),
				},
				{
					id: 'systems',
					title: localize('u3.mep.fireChap.systemsTab', "Required Systems"),
					columns: [
						{ key: 'system', title: localize('u3.mep.fireChap.colSystem', "System") },
						{ key: 'status', title: localize('u3.mep.fireChap.colStatus', "Requirement") },
						{ key: 'provided', title: localize('u3.mep.fireChap.colProvided', "Designed") },
						{ key: 'reasons', title: localize('u3.mep.fireChap.colReasons', "Clauses & Basis") },
					],
					rows: chapterRows(raw.systems, ['system', 'status', 'provided', 'reasons']),
				},
				{
					id: 'stories',
					title: localize('u3.mep.fireChap.storiesTab', "Floors"),
					columns: [
						{ key: 'story', title: localize('u3.mep.fireChap.colStory', "Story") },
						{ key: 'occupancy', title: localize('u3.mep.fireChap.colOcc', "Occupancy") },
						{ key: 'hazard', title: localize('u3.mep.fireChap.colHazard', "Hazard") },
						{ key: 'area', title: localize('u3.mep.fireChap.colArea', "Area [m²]"), align: 'right' },
						{ key: 'heads', title: localize('u3.mep.fireChap.colHeads', "Sprinkler Heads"), align: 'right' },
						{ key: 'extinguishers', title: localize('u3.mep.fireChap.colExt', "Extinguishers"), align: 'right' },
						{ key: 'callPoints', title: localize('u3.mep.fireChap.colCall', "Call Points"), align: 'right' },
						{ key: 'detectors', title: localize('u3.mep.fireChap.colDet', "Detectors"), align: 'right' },
					],
					rows: chapterRows(raw.stories, ['story', 'occupancy', 'hazard', 'area', 'heads', 'extinguishers', 'callPoints', 'detectors']),
				},
				{
					id: 'water',
					title: localize('u3.mep.fireChap.waterTab', "Building, Water and Pump Room"),
					columns: itemValue,
					rows: general,
				},
				{
					id: 'pumps',
					title: localize('u3.mep.fireChap.pumpsTab', "Fire Pumps"),
					columns: [
						{ key: 'id', title: localize('u3.mep.fireChap.colPump', "Pump") },
						{ key: 'duty', title: localize('u3.mep.fireChap.colDuty', "Duty") },
						{ key: 'story', title: localize('u3.mep.fireChap.colPStory', "Story") },
						{ key: 'rating', title: localize('u3.mep.fireChap.colRating', "Rating") },
						{ key: 'power', title: localize('u3.mep.fireChap.colPower', "Power [kW]"), align: 'right' },
						{ key: 'size', title: localize('u3.mep.fireChap.colSize', "Size [mm]") },
						{ key: 'load', title: localize('u3.mep.fireChap.colLoad', "Load on the Structure") },
					],
					rows: chapterRows(raw.pumps, ['id', 'duty', 'story', 'rating', 'power', 'size', 'load']),
				},
				{
					id: 'requiredPumps',
					title: localize('u3.mep.fireChap.reqPumpsTab', "Pumps the Demand Needs"),
					columns: [
						{ key: 'duty', title: localize('u3.mep.fireChap.colRDuty', "Duty") },
						{ key: 'rating', title: localize('u3.mep.fireChap.colRRating', "Rating") },
						{ key: 'power', title: localize('u3.mep.fireChap.colRPower', "Power [kW]"), align: 'right' },
						{ key: 'size', title: localize('u3.mep.fireChap.colRSize', "Size [mm]") },
						{ key: 'weight', title: localize('u3.mep.fireChap.colRWeight', "Operating Weight [kN]"), align: 'right' },
					],
					rows: chapterRows(raw.requiredPumps, ['duty', 'rating', 'power', 'size', 'weight']),
				},
				{
					id: 'tanks',
					title: localize('u3.mep.fireChap.tanksTab', "Fire Tanks"),
					columns: [
						{ key: 'id', title: localize('u3.mep.fireChap.colTank', "Tank") },
						{ key: 'kind', title: localize('u3.mep.fireChap.colKind', "Kind") },
						{ key: 'size', title: localize('u3.mep.fireChap.colTSize', "L x W x Water Depth [mm]") },
						{ key: 'design', title: localize('u3.mep.fireChap.colDesign', "Design") },
						{ key: 'load', title: localize('u3.mep.fireChap.colTLoad', "Load on the Structure") },
					],
					rows: chapterRows(raw.tanks, ['id', 'kind', 'size', 'design', 'load']),
				},
				{
					id: 'supports',
					title: localize('u3.mep.fireChap.supportsTab', "Pipe Hangers and Supports"),
					columns: [
						{ key: 'size', title: localize('u3.mep.fireChap.colSSize', "Pipe") },
						{ key: 'kind', title: localize('u3.mep.fireChap.colSKind', "Kind") },
						{ key: 'spacing', title: localize('u3.mep.fireChap.colSpacing', "Spacing [m]"), align: 'right' },
						{ key: 'load', title: localize('u3.mep.fireChap.colSLoad', "Load [kN]"), align: 'right' },
						{ key: 'basis', title: localize('u3.mep.fireChap.colBasis', "Basis") },
					],
					rows: chapterRows(raw.supports, ['size', 'kind', 'spacing', 'load', 'basis']),
				},
				{
					id: 'openings',
					title: localize('u3.mep.fireChap.openingsTab', "Sleeves Still Missing"),
					columns: [
						{ key: 'id', title: localize('u3.mep.fireChap.colOId', "Sleeve") },
						{ key: 'host', title: localize('u3.mep.fireChap.colHost', "Slab or Beam") },
						{ key: 'diameter', title: localize('u3.mep.fireChap.colDia', "Diameter [mm]"), align: 'right' },
						{ key: 'service', title: localize('u3.mep.fireChap.colService', "Service") },
					],
					rows: chapterRows(raw.openings, ['id', 'host', 'diameter', 'service']),
				},
				{
					id: 'tests',
					title: localize('u3.mep.fireChap.testsTab', "Test Pressures"),
					columns: [
						{ key: 'system', title: localize('u3.mep.fireChap.colTSystem', "System") },
						{ key: 'pressure', title: localize('u3.mep.fireChap.colPressure', "Pressure") },
						{ key: 'note', title: localize('u3.mep.fireChap.colTNote', "Note") },
					],
					rows: chapterRows(raw.tests, ['system', 'pressure', 'note']),
				},
				{
					id: 'checks',
					title: localize('u3.mep.fireChap.checksTab', "Checks"),
					columns: [
						{ key: 'name', title: localize('u3.mep.fireChap.colCheck', "Check") },
						{ key: 'demand', title: localize('u3.mep.fireChap.colDemand', "Demand"), align: 'right' },
						{ key: 'capacity', title: localize('u3.mep.fireChap.colCapacity', "Capacity"), align: 'right' },
						{ key: 'unit', title: localize('u3.mep.fireChap.colUnit', "Unit") },
						{ key: 'utilisation', title: localize('u3.mep.fireChap.colUtil', "Utilisation"), align: 'right' },
						{ key: 'result', title: localize('u3.mep.fireChap.colResult', "Result") },
						{ key: 'clause', title: localize('u3.mep.fireChap.colClause', "Clause") },
					],
					rows: chapterRows(raw.checks, ['name', 'demand', 'capacity', 'unit', 'utilisation', 'result', 'clause']),
				},
				{
					id: 'method',
					title: localize('u3.mep.fireChap.methodTab', "Method"),
					columns: [{ key: 'line', title: localize('u3.mep.fireChap.colMethod', "Step") }],
					rows: asStrings(raw.method).map(line => ({ line })),
				},
				...life.tables,
			],
			notes: [...asStrings(raw.notes), ...life.notes],
			problems: life.problems,
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.fire.hydraulics',
	title: localize('u3.mep.fireHyd.title', "Fire Water Demand, Hydraulics & Supports"),
	part: 'mep',
	icon: Codicon.pulse,
	help: localize('u3.mep.fireHyd.help', "Reports fire water demand, reservoir volume, standpipe/sprinkler hydraulic pump duty, hanger support loads, and test pressures."),
	secondaryActions: openMepSectionAction('fire', localize('u3.mep.fireHyd.openSec', "Open MEP Fire")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/fireReport', {
			projectRoot: ctx.project!.root.fsPath,
		}));
		const demand = asBag(raw.demand);
		const hyd = asBag(raw.hydraulics);
		const pumps = asArray(raw.pumps).map(asBag);
		const supports = asArray(raw.supports).map(asBag);
		const tests = asArray(raw.testPressures).map(asBag);
		const checks = asArray(raw.checks).map(asBag);

		const pumpRows: DataPanelRow[] = pumps.map(p => ({
			duty: str(p.duty),
			label: str(p.label || p.duty),
			flow: num(p.flow) ?? 0,
			head: num(p.head) ?? 0,
			power: num(p.power) ?? 0,
			count: num(p.count) ?? 1,
			operatingWeight: num(p.operatingWeight) ?? 0,
		}));

		const supportRows: DataPanelRow[] = supports.map(s => ({
			size: num(s.size) ?? '–',
			kind: str(s.kind),
			spacing: num(s.spacing) ?? '–',
			load: num(s.load) ?? 0,
			basis: str(s.basis, '–'),
		}));

		const testRows: DataPanelRow[] = tests.map(t => ({
			system: str(t.system),
			pressure: num(t.pressure) ?? 0,
			note: str(t.note, '–'),
		}));

		const checkRows: DataPanelRow[] = checks.map(c => ({
			name: str(c.name),
			demand: num(c.demand) ?? '–',
			capacity: num(c.capacity) ?? '–',
			unit: str(c.unit, '-'),
			status: c.ok === false ? 'Fail' : 'Pass',
			clause: str(c.clause, '–'),
			note: str(c.note, '–'),
		}));

		return {
			metrics: [
				{ label: localize('u3.mep.fireHyd.mFlow', "Fire Water Flow"), value: `${num(demand.flow) ?? 0} L/min` },
				{ label: localize('u3.mep.fireHyd.mVol', "Reservoir"), value: `${num(demand.volume) ?? 0} m³` },
				{ label: localize('u3.mep.fireHyd.mHead', "Pump Head"), value: num(hyd.pumpHead) !== undefined ? `${num(hyd.pumpHead)!.toFixed(1)} m` : '–' },
				{ label: localize('u3.mep.fireHyd.mVel', "Max Velocity"), value: num(hyd.maxVelocity) !== undefined ? `${num(hyd.maxVelocity)!.toFixed(2)} m/s` : '–' },
			],
			tables: [
				{
					id: 'pumps',
					title: localize('u3.mep.fireHyd.pumpsTab', "Fire Pump Sets"),
					columns: [
						{ key: 'duty', title: localize('u3.mep.fireHyd.colPDuty', "Duty") },
						{ key: 'label', title: localize('u3.mep.fireHyd.colPLabel', "Description") },
						{ key: 'flow', title: localize('u3.mep.fireHyd.colPFlow', "Flow [L/min]"), type: 'number', align: 'right' },
						{ key: 'head', title: localize('u3.mep.fireHyd.colPHead', "Head [m]"), type: 'number', align: 'right' },
						{ key: 'power', title: localize('u3.mep.fireHyd.colPPow', "Power [kW]"), type: 'number', align: 'right' },
						{ key: 'count', title: localize('u3.mep.fireHyd.colPCount', "Sets"), type: 'number', align: 'right' },
						{ key: 'operatingWeight', title: localize('u3.mep.fireHyd.colPWeight', "Weight [kN]"), type: 'number', align: 'right' },
					],
					rows: pumpRows,
				},
				{
					id: 'supports',
					title: localize('u3.mep.fireHyd.suppTab', "Pipe Hanger & Support Loads"),
					columns: [
						{ key: 'size', title: localize('u3.mep.fireHyd.colSSize', "Pipe [mm]"), type: 'number', align: 'right' },
						{ key: 'kind', title: localize('u3.mep.fireHyd.colSKind', "Kind") },
						{ key: 'spacing', title: localize('u3.mep.fireHyd.colSSpace', "Spacing [m]"), type: 'number', align: 'right' },
						{ key: 'load', title: localize('u3.mep.fireHyd.colSLoad', "Load [kN]"), type: 'number', align: 'right' },
						{ key: 'basis', title: localize('u3.mep.fireHyd.colSBasis', "Basis") },
					],
					rows: supportRows,
				},
				{
					id: 'tests',
					title: localize('u3.mep.fireHyd.testsTab', "Hydrostatic Test Pressures"),
					columns: [
						{ key: 'system', title: localize('u3.mep.fireHyd.colTSys', "System") },
						{ key: 'pressure', title: localize('u3.mep.fireHyd.colTPress', "Pressure [kPa]"), type: 'number', align: 'right' },
						{ key: 'note', title: localize('u3.mep.fireHyd.colTNote', "Note") },
					],
					rows: testRows,
				},
				{
					id: 'checks',
					title: localize('u3.mep.fireHyd.checksTab', "Fire Code Checks"),
					columns: [
						{ key: 'name', title: localize('u3.mep.fireHyd.colCName', "Check") },
						{ key: 'demand', title: localize('u3.mep.fireHyd.colCDem', "Demand"), type: 'number', align: 'right' },
						{ key: 'capacity', title: localize('u3.mep.fireHyd.colCCap', "Capacity"), type: 'number', align: 'right' },
						{ key: 'unit', title: localize('u3.mep.fireHyd.colCUnit', "Unit") },
						{ key: 'status', title: localize('u3.mep.fireHyd.colCStatus', "Status"), type: 'status' },
						{ key: 'clause', title: localize('u3.mep.fireHyd.colCClause', "Clause") },
						{ key: 'note', title: localize('u3.mep.fireHyd.colCNote', "Note") },
					],
					rows: checkRows,
				},
			],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});

registerMepPanel({
	id: 'saengine.mep.fire.openingsCheck',
	title: localize('u3.mep.fireOpen.title', "Fire Sleeves & Penetrations Audit"),
	part: 'mep',
	icon: Codicon.circleLargeOutline,
	help: localize('u3.mep.fireOpen.help', "Lists slab and beam sleeves still missing for fire risers and main runs."),
	secondaryActions: openMepSectionAction('fire', localize('u3.mep.fireOpen.openSec', "Open MEP Fire")),
	run: async ctx => {
		const raw = asBag(await ctx.engineRequest('mep/fireOpenings', {
			projectRoot: ctx.project!.root.fsPath,
		}));
		const openings = asArray(raw.openings).map(asBag);
		const rows: DataPanelRow[] = openings.map(o => ({
			id: str(o.id),
			host: str(o.host),
			kind: str(o.kind, 'sleeve'),
			shape: str(o.shape),
			size: formatOpeningSize(o),
			service: str(o.service, '–'),
		}));

		return {
			metrics: [
				{ label: localize('u3.mep.fireOpen.mMissing', "Missing Sleeves"), value: String(rows.length), tone: rows.length ? 'warn' : 'ok' },
			],
			tables: [{
				id: 'openings',
				title: localize('u3.mep.fireOpen.tab', "Missing Fire Sleeves"),
				columns: [
					{ key: 'id', title: localize('u3.mep.fireOpen.colId', "Sleeve") },
					{ key: 'host', title: localize('u3.mep.fireOpen.colHost', "Host") },
					{ key: 'kind', title: localize('u3.mep.fireOpen.colKind', "Kind") },
					{ key: 'shape', title: localize('u3.mep.fireOpen.colShape', "Shape") },
					{ key: 'size', title: localize('u3.mep.fireOpen.colSize', "Size") },
					{ key: 'service', title: localize('u3.mep.fireOpen.colService', "Service") },
				],
				rows,
				emptyMessage: localize('u3.mep.fireOpen.none', "All fire risers and mains already have sleeves or shafts."),
			}],
			notes: asStrings(raw.notes),
			problems: asStrings(raw.problems),
		};
	},
});
