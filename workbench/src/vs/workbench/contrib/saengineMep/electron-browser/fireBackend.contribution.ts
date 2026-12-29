/*---------------------------------------------------------------------------------------------
 *  Copyright (c) SAEngine contributors. All rights reserved.
 *  Licensed under the AGPL-3.0-only license. See LICENSE in the repository root for license information.
 *--------------------------------------------------------------------------------------------*/

import { registerMepService } from '../../saengineProject/electron-browser/engineRequests.js';

registerMepService('saengine.fire.report', 'mep/fireReport', ['requirements', 'checks']);
registerMepService('saengine.fire.proposals', 'mep/fireProposals', ['tanks', 'pumps']);
registerMepService('saengine.fire.openings', 'mep/fireOpenings', ['openings']);
