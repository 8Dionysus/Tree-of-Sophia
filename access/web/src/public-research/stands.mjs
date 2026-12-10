// The site's bonsai: each stand of the Tree at its own address (/<id>/). The world of the site's own address, every
// stand's bar and the build list them from the bonsai themselves (access/web/tools/world/stands.mjs, TOS-D-0100), so a
// new bonsai with its page joins all three with no list to edit.
import world from 'virtual:tos-world';

/** The world as the build read it: each stand with its titles, summary, graft day and graft rings. */
export const WORLD=world;
export const STANDS=Object.freeze(world.stands.map(stand=>Object.freeze({id:stand.id,title:Object.freeze({...stand.title})})));
