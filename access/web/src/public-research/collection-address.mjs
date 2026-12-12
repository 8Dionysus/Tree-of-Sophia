// The public catalogue and the interactive book share the same saved material addresses.
export const publicIds={apology:'tos.work.plato.apology',meno:'tos.work.plato.meno',ethics:'tos.work.aristotle.nicomachean-ethics'};
export const materialId=entry=>entry.kind==='passage'?`antiquity:reading:${entry.id}`:entry.kind==='work'&&publicIds[entry.id]?`antiquity:work:${publicIds[entry.id]}`:`antiquity:catalog:${entry.id}`;
