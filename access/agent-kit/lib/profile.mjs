// The kit's limits live in the deployment profile (AGENTS.md: a new limit goes to profile data after measurement).
// Selected like the executable's: TOS_DEPLOYMENT_PROFILE, else the default profile of this checkout. Missing fields
// inherit the default, as in rust/crates/tos-foundation/src/deployment_profile.rs.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const FIELDS = ['window_min_width_px', 'window_min_height_px', 'window_max_width_px', 'window_max_height_px',
  'record_min_fps', 'record_max_fps', 'record_default_fps', 'page_tools_wait_ms'];

export function agentKitProfile(repo, selected = process.env.TOS_DEPLOYMENT_PROFILE) {
  const read = path => JSON.parse(readFileSync(path, 'utf8'));
  const base = read(join(repo, 'access', 'profiles', 'deployment-profile.default.v1.json')).agent_kit;
  const chosen = selected ? read(selected) : {};
  if (selected && chosen.schema_version !== 'tos_deployment_profile_v1') throw new Error(`${selected}: не профиль развёртывания tos_deployment_profile_v1`);
  const own = chosen.agent_kit ?? {};
  const extra = Object.keys(own).filter(key => !FIELDS.includes(key));
  if (extra.length) throw new Error(`${selected}: agent_kit не знает ${extra.join(', ')}`);
  const out = {};
  for (const key of FIELDS) {
    const value = own[key] ?? base[key];
    if (!Number.isSafeInteger(value) || value < 1) throw new Error(`agent_kit.${key}: нужно целое ≥ 1`);
    out[key] = value;
  }
  if (out.window_min_width_px > out.window_max_width_px || out.window_min_height_px > out.window_max_height_px)
    throw new Error('agent_kit: наименьшее окно больше наибольшего');
  if (!(out.record_min_fps <= out.record_default_fps && out.record_default_fps <= out.record_max_fps))
    throw new Error('agent_kit: record_default_fps вне [record_min_fps, record_max_fps]');
  return out;
}
