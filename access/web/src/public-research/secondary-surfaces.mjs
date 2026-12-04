import {mountResearchTrail} from './research-trail.mjs';
import {mountMediaWall} from './media-wall.mjs';
import {mountWorkplaces} from './workplaces.mjs';
import {mountDeviceHandoff} from './device-handoff.mjs';
import {mountCollect} from './collect.mjs';
import {mountAgentsBoard} from './agents-board.mjs';
import {mountOffline} from './offline.mjs';
import {mountAgentField} from './agent-field.mjs';
import {mountSkyWindow} from './sky-window.mjs';
import {mountHeld} from './held-view.mjs';
import {mountHighlight} from './highlight-categories.mjs';
import {mountSkyAgents} from './sky-agents.mjs';
import {mountReturnGateway} from './return-gateway.mjs';
import {mountTalk} from './talk-at-place.mjs';
import {mountResearchBranches} from './research-branch.mjs';
import {loadResearchVersion,retainedResearchVersions} from './research-history.mjs';

/** Mount the secondary tools once the complete map has produced its first frame. */
export function mountSecondaryResearchSurfaces({shell,actionLayer,acts,actDesk,space,registry,experience,api,locale,profile,getSession,exportWork}) {
  const researchTrail=mountResearchTrail({shell,actionLayer,space,acts,actDesk,experience,registry,locale,profile,
    versions:profile==='zarathustra'?{list:retainedResearchVersions,load:loadResearchVersion}:null});
  const mediaWall=mountMediaWall({shell,actionLayer,actDesk,space,locale,profile});
  const workplaces=mountWorkplaces({shell,actionLayer,space,experience,registry,locale,profile});
  const deviceHandoff=mountDeviceHandoff({shell,actionLayer,acts,exportWork,locale});
  const collector=mountCollect({shell,actionLayer,acts,actDesk,space,locale,profile});
  const agentsBoard=mountAgentsBoard({shell,actionLayer,acts,actDesk,space,locale});
  const offline=mountOffline({shell,actionLayer,locale,profile});
  const agentField=mountAgentField({shell,actionLayer,acts,actDesk,space,registry,locale});
  const skyWindow=mountSkyWindow({shell,actionLayer,space,locale});
  const heldView=mountHeld({shell,actionLayer,space,locale,profile});
  const highlight=mountHighlight({actionLayer,acts,space,locale});
  const skyAgents=mountSkyAgents({actionLayer,acts,space,locale});
  const returnGateway=mountReturnGateway({shell,actionLayer,acts,space,experience,locale});
  const talk=mountTalk({shell,actionLayer,acts,space,locale});
  const branches=mountResearchBranches({shell,actionLayer,acts,api,space,locale,
    getSession:()=>{try{return getSession?.()??null;}catch{return null;}}});
  return {researchTrail,mediaWall,workplaces,deviceHandoff,collector,agentsBoard,offline,agentField,skyWindow,heldView,highlight,skyAgents,returnGateway,talk,branches};
}
