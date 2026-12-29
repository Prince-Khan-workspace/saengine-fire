/*---------------------------------------------------------------------------------------------
 *  Copyright (c) SAEngine contributors. All rights reserved.
 *  Licensed under the AGPL-3.0-only license. See LICENSE in the repository root for license information.
 *--------------------------------------------------------------------------------------------*/

import './fireDataPanels.contribution.js';
import { Codicon } from '../../../../base/common/codicons.js';
import { localize2 } from '../../../../nls.js';
import { registeredMepDisciplines } from './mepDisciplines.js';
import { registerMepEditorCommand } from './mepEditorCommands.js';

registeredMepDisciplines.add('fire');

registerMepEditorCommand('saengine.mep.editor.proposeFire', localize2('mep.rib.proposeFireTitle', "Propose Fire Pumps and Tank"), Codicon.wand, e => e.proposeFire());
