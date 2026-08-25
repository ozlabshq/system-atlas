import { readFile } from 'node:fs/promises';
import path from 'node:path';

const ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CODE = /^[A-Za-z0-9_-]{1,4}$/;
const KINDS = new Set(['box', 'tall', 'store', 'cards', 'slab', 'screen', 'gate', 'job']);
const EVIDENCE_STATUS = new Set(['verified', 'inferred', 'planned']);
const QUESTION_STATUS = new Set(['open', 'resolved', 'routed']);
const TOP_KEYS = new Set(['schemaVersion', 'meta', 'groups', 'nodes', 'flows', 'chapters', 'decisions', 'howBuilt']);
const META_KEYS = new Set(['title', 'intro', 'oneParagraph', 'outputs', 'sourcePath', 'buildCommand', 'stats', 'costModel', 'platformGives', 'weOwn']);
const LIMITS = { groups: 30, nodes: 300, flows: 100, chapters: 50, hops: 1000, text: 4000, payloadBytes: 16384 };

export class ValidationError extends Error {
  constructor(errors) {
    super(`atlas validation failed:\n${errors.map((e) => `- ${e}`).join('\n')}`);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

const obj = (value) => value !== null && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const pointer = (...parts) => '/' + parts.map((part) => String(part).replaceAll('~', '~0').replaceAll('/', '~1')).join('/');

function inspectJsonValue(value, at, errors, seen = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') { if (!Number.isFinite(value)) errors.push(`${at}: numbers must be finite JSON values`); return; }
  if (typeof value !== 'object') { errors.push(`${at}: unsupported non-JSON value`); return; }
  if (seen.has(value)) { errors.push(`${at}: cyclic values are forbidden`); return; }
  seen.add(value);
  if (Array.isArray(value)) value.forEach((child, index) => inspectJsonValue(child, `${at}/${index}`, errors, seen));
  else if (!obj(value)) errors.push(`${at}: custom object prototypes are forbidden`);
  else {
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== 'string') { errors.push(`${at}: symbol keys are forbidden`); continue; }
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor?.enumerable) errors.push(`${at}/${key}: non-enumerable properties are forbidden`);
      if (descriptor?.get || descriptor?.set) errors.push(`${at}/${key}: accessors are forbidden`);
      else inspectJsonValue(descriptor?.value, `${at}/${key}`, errors, seen);
    }
  }
  seen.delete(value);
}

function checkUnknown(value, allowed, at, errors) {
  if (!obj(value)) return;
  for (const key of Object.keys(value)) if (!allowed.has(key)) errors.push(`${at}: unknown key ${JSON.stringify(key)}`);
}
function reqString(value, at, errors, max = LIMITS.text) {
  if (typeof value !== 'string' || value.length < 1 || value.length > max || value.includes('\0')) errors.push(`${at}: expected non-empty string <= ${max} characters`);
}
function optString(value, at, errors, max = LIMITS.text) {
  if (value !== undefined && (typeof value !== 'string' || value.length > max || value.includes('\0'))) errors.push(`${at}: expected string <= ${max} characters`);
}
function reqArray(value, at, errors, max, min = 0) {
  if (!Array.isArray(value)) { errors.push(`${at}: expected array`); return false; }
  if (value.length < min || value.length > max) errors.push(`${at}: expected ${min}..${max} items`);
  return true;
}
function validId(value, at, errors) { if (typeof value !== 'string' || !ID.test(value)) errors.push(`${at}: expected ID matching ${ID}`); }
function finite(value, at, errors, min, max) { if (!Number.isFinite(value) || value < min || value > max) errors.push(`${at}: expected finite number ${min}..${max}`); }

export function validateRelativePath(value, at = '/path') {
  const errors = [];
  if (typeof value !== 'string' || !value || value.length > 240) errors.push(`${at}: expected non-empty relative path <= 240 characters`);
  else {
    if (value.includes('\0') || value.includes('\\')) errors.push(`${at}: NUL and backslashes are forbidden`);
    if (value.startsWith('/') || value.startsWith('~') || /^[A-Za-z]:/.test(value)) errors.push(`${at}: absolute/home/drive paths are forbidden`);
    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value) || value.includes('://')) errors.push(`${at}: URL schemes are forbidden`);
    const parts = value.split('/');
    if (parts.some((part) => part === '..' || part === '.' || part === '')) errors.push(`${at}: traversal, dot, and empty segments are forbidden`);
    if (path.posix.normalize(value) !== value) errors.push(`${at}: path must already be normalized`);
  }
  return errors;
}

function checkUnique(items, key, at, errors) {
  const seen = new Set();
  items.forEach((item, i) => {
    const value = item?.[key];
    if (seen.has(value)) errors.push(`${pointer(at, i, key)}: duplicate ${key} ${JSON.stringify(value)}`);
    seen.add(value);
  });
}
function payloadDepth(value, depth = 0) {
  if (depth > 8) return depth;
  if (Array.isArray(value)) return Math.max(depth, ...value.map((v) => payloadDepth(v, depth + 1)));
  if (obj(value)) return Math.max(depth, ...Object.values(value).map((v) => payloadDepth(v, depth + 1)));
  return depth;
}
function inspectPayload(value, at, errors) {
  let encoded;
  try { encoded = JSON.stringify(value); } catch { errors.push(`${at}: payload must be JSON-serializable`); return; }
  if (encoded === undefined || encoded.length > LIMITS.payloadBytes) errors.push(`${at}: payload must be JSON and <= ${LIMITS.payloadBytes} bytes`);
  if (payloadDepth(value) > 8) errors.push(`${at}: payload nesting exceeds 8 levels`);
  const secretKey = /(^|_)(password|passwd|token|secret|api_?key|private_?key|authorization|cookie)($|_)/i;
  const secretValue = /(?:\b(?:gh[oprsu]_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,})\b|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
  const localPath = /(?:^|[\s"'])(?:\/Users\/|\/home\/|[A-Za-z]:\\Users\\)/;
  const remoteUrl = /\b(?:https?|ftp|file|data|javascript):\/\//i;
  const visit = (v, p) => {
    if (obj(v)) for (const [key, child] of Object.entries(v)) { if (secretKey.test(key)) errors.push(`${p}/${key}: credential-like payload keys are forbidden`); visit(child, `${p}/${key}`); }
    else if (Array.isArray(v)) v.forEach((child, i) => visit(child, `${p}/${i}`));
    else if (typeof v === 'string') {
      if (secretValue.test(v)) errors.push(`${p}: credential-shaped payload values are forbidden`);
      if (localPath.test(v)) errors.push(`${p}: local user paths are forbidden`);
      if (remoteUrl.test(v)) errors.push(`${p}: URL-bearing payload values are forbidden`);
    }
  };
  visit(value, at);
}

export function validateAtlas(data) {
  const errors = [];
  inspectJsonValue(data, '/', errors);
  if (errors.length) throw new ValidationError(errors);
  if (!obj(data)) throw new ValidationError(['/ expected object']);
  checkUnknown(data, TOP_KEYS, '/', errors);
  if (data.schemaVersion !== '1.0') errors.push('/schemaVersion: only "1.0" is supported');
  if (!obj(data.meta)) errors.push('/meta: expected object');
  else {
    checkUnknown(data.meta, META_KEYS, '/meta', errors);
    reqString(data.meta.title, '/meta/title', errors, 120);
    reqString(data.meta.intro, '/meta/intro', errors, 2000);
    reqString(data.meta.oneParagraph, '/meta/oneParagraph', errors, 3000);
    reqString(data.meta.buildCommand, '/meta/buildCommand', errors, 300);
    errors.push(...validateRelativePath(data.meta.sourcePath, '/meta/sourcePath'));
    if (!obj(data.meta.outputs)) errors.push('/meta/outputs: expected object');
    else {
      checkUnknown(data.meta.outputs, new Set(['html', 'markdown']), '/meta/outputs', errors);
      errors.push(...validateRelativePath(data.meta.outputs.html, '/meta/outputs/html'));
      errors.push(...validateRelativePath(data.meta.outputs.markdown, '/meta/outputs/markdown'));
      if (data.meta.outputs.html === data.meta.outputs.markdown) errors.push('/meta/outputs: html and markdown paths must differ');
    }
    if (data.meta.stats !== undefined && reqArray(data.meta.stats, '/meta/stats', errors, 8)) data.meta.stats.forEach((s, i) => {
      if (!obj(s)) errors.push(`${pointer('meta','stats',i)}: expected object`);
      else { checkUnknown(s, new Set(['label','value']), pointer('meta','stats',i), errors); reqString(s.label, pointer('meta','stats',i,'label'), errors, 40); reqString(s.value, pointer('meta','stats',i,'value'), errors, 80); }
    });
    if (data.meta.costModel !== undefined && reqArray(data.meta.costModel, '/meta/costModel', errors, 30)) data.meta.costModel.forEach((s,i)=>optString(s,pointer('meta','costModel',i),errors,500));
    optString(data.meta.platformGives, '/meta/platformGives', errors, 2000); optString(data.meta.weOwn, '/meta/weOwn', errors, 2000);
  }

  const groups = Array.isArray(data.groups) ? data.groups : [];
  const nodes = Array.isArray(data.nodes) ? data.nodes : [];
  const flows = Array.isArray(data.flows) ? data.flows : [];
  const chapters = Array.isArray(data.chapters) ? data.chapters : [];
  reqArray(data.groups, '/groups', errors, LIMITS.groups, 1); reqArray(data.nodes, '/nodes', errors, LIMITS.nodes, 1);
  reqArray(data.flows, '/flows', errors, LIMITS.flows); reqArray(data.chapters, '/chapters', errors, LIMITS.chapters, 2);
  reqArray(data.decisions, '/decisions', errors, 100); reqArray(data.howBuilt, '/howBuilt', errors, 40);
  checkUnique(groups, 'id', 'groups', errors); checkUnique(nodes, 'id', 'nodes', errors); checkUnique(nodes, 'code', 'nodes', errors); checkUnique(flows, 'id', 'flows', errors); checkUnique(chapters, 'id', 'chapters', errors);
  const groupIds = new Set(groups.map((g) => g?.id)); const nodeIds = new Set(nodes.map((n) => n?.id)); const flowIds = new Set(flows.map((f) => f?.id));

  groups.forEach((g,i)=>{ const at=pointer('groups',i); if(!obj(g)){errors.push(`${at}: expected object`);return;} checkUnknown(g,new Set(['id','title']),at,errors);validId(g.id,`${at}/id`,errors);reqString(g.title,`${at}/title`,errors,80); });
  nodes.forEach((n,i)=>{ const at=pointer('nodes',i); if(!obj(n)){errors.push(`${at}: expected object`);return;} checkUnknown(n,new Set(['id','code','name','short','group','geometry','kind','ghost','one','what','how','steps','questions']),at,errors);
    validId(n.id,`${at}/id`,errors); if(typeof n.code!=='string'||!CODE.test(n.code))errors.push(`${at}/code: expected 1..4 safe characters`); reqString(n.name,`${at}/name`,errors,100);reqString(n.short,`${at}/short`,errors,24);
    if(!groupIds.has(n.group))errors.push(`${at}/group: unknown group ${JSON.stringify(n.group)}`); if(!KINDS.has(n.kind))errors.push(`${at}/kind: unsupported kind ${JSON.stringify(n.kind)}`); if(n.ghost!==undefined&&typeof n.ghost!=='boolean')errors.push(`${at}/ghost: expected boolean`);
    if(!obj(n.geometry))errors.push(`${at}/geometry: expected object`); else {checkUnknown(n.geometry,new Set(['x','y','width','depth','height']),`${at}/geometry`,errors);finite(n.geometry.x,`${at}/geometry/x`,errors,-100,100);finite(n.geometry.y,`${at}/geometry/y`,errors,-100,100);finite(n.geometry.width,`${at}/geometry/width`,errors,.5,20);finite(n.geometry.depth,`${at}/geometry/depth`,errors,.5,20);finite(n.geometry.height,`${at}/geometry/height`,errors,8,160);}
    reqString(n.one,`${at}/one`,errors,500);reqString(n.what,`${at}/what`,errors,3000);reqString(n.how,`${at}/how`,errors,3000);
    if(reqArray(n.steps,`${at}/steps`,errors,30))n.steps.forEach((s,j)=>{const p=`${at}/steps/${j}`;if(!obj(s))errors.push(`${p}: expected object`);else{checkUnknown(s,new Set(['name','description']),p,errors);reqString(s.name,`${p}/name`,errors,100);reqString(s.description,`${p}/description`,errors,1000);}});
    if(reqArray(n.questions,`${at}/questions`,errors,30))n.questions.forEach((q,j)=>{const p=`${at}/questions/${j}`;if(!obj(q)){errors.push(`${p}: expected object`);return;}checkUnknown(q,new Set(['id','text','status','answer','date','route']),p,errors);validId(q.id,`${p}/id`,errors);reqString(q.text,`${p}/text`,errors,1000);if(!QUESTION_STATUS.has(q.status))errors.push(`${p}/status: invalid question status`);if(q.status==='resolved'){reqString(q.answer,`${p}/answer`,errors,2000);if(typeof q.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(q.date))errors.push(`${p}/date: expected YYYY-MM-DD`);}if(q.status==='routed')reqString(q.route,`${p}/route`,errors,300);});
  });
  const allQuestionIds=nodes.flatMap(n=>Array.isArray(n?.questions)?n.questions:[]);checkUnique(allQuestionIds,'id','questions',errors);
  const hopIds=[]; let hopCount=0;
  flows.forEach((f,i)=>{const at=pointer('flows',i);if(!obj(f)){errors.push(`${at}: expected object`);return;}checkUnknown(f,new Set(['id','name','hops']),at,errors);validId(f.id,`${at}/id`,errors);reqString(f.name,`${at}/name`,errors,100);if(reqArray(f.hops,`${at}/hops`,errors,LIMITS.hops)){hopCount+=f.hops.length;f.hops.forEach((h,j)=>{const p=`${at}/hops/${j}`;if(!obj(h)){errors.push(`${p}: expected object`);return;}checkUnknown(h,new Set(['id','from','to','label','bend','payload','evidence']),p,errors);validId(h.id,`${p}/id`,errors);hopIds.push(h);if(!nodeIds.has(h.from))errors.push(`${p}/from: unknown node ${JSON.stringify(h.from)}`);if(!nodeIds.has(h.to))errors.push(`${p}/to: unknown node ${JSON.stringify(h.to)}`);if(h.from===h.to)errors.push(`${p}: self hops are forbidden`);reqString(h.label,`${p}/label`,errors,160);if(!['xy','yx'].includes(h.bend))errors.push(`${p}/bend: expected xy or yx`);inspectPayload(h.payload,`${p}/payload`,errors);
      if(reqArray(h.evidence,`${p}/evidence`,errors,8,1))h.evidence.forEach((e,k)=>{const ep=`${p}/evidence/${k}`;if(!obj(e)){errors.push(`${ep}: expected object`);return;}checkUnknown(e,new Set(['path','symbol','lineRange','status','endpoint','event','table','note']),ep,errors);errors.push(...validateRelativePath(e.path,`${ep}/path`));reqString(e.symbol,`${ep}/symbol`,errors,200);if(!obj(e.lineRange))errors.push(`${ep}/lineRange: expected object`);else{checkUnknown(e.lineRange,new Set(['start','end']),`${ep}/lineRange`,errors);if(!Number.isInteger(e.lineRange.start)||e.lineRange.start<1)errors.push(`${ep}/lineRange/start: expected positive integer`);if(!Number.isInteger(e.lineRange.end)||e.lineRange.end<e.lineRange.start)errors.push(`${ep}/lineRange/end: expected integer >= start`);}if(!EVIDENCE_STATUS.has(e.status))errors.push(`${ep}/status: expected verified, inferred, or planned`);if(!e.endpoint&&!e.event&&!e.table)errors.push(`${ep}: one of endpoint, event, or table is required`);optString(e.endpoint,`${ep}/endpoint`,errors,200);optString(e.event,`${ep}/event`,errors,200);optString(e.table,`${ep}/table`,errors,200);optString(e.note,`${ep}/note`,errors,600);});});}});
  if(hopCount>LIMITS.hops)errors.push(`/flows: total hop count ${hopCount} exceeds ${LIMITS.hops}`);checkUnique(hopIds,'id','hops',errors);
  const revealed=new Set();chapters.forEach((c,i)=>{const at=pointer('chapters',i);if(!obj(c)){errors.push(`${at}: expected object`);return;}checkUnknown(c,new Set(['id','title','reveal','lede','story','flowIds']),at,errors);validId(c.id,`${at}/id`,errors);reqString(c.title,`${at}/title`,errors,120);reqString(c.lede,`${at}/lede`,errors,1000);if(reqArray(c.story,`${at}/story`,errors,8,1))c.story.forEach((s,j)=>reqString(s,`${at}/story/${j}`,errors,1200));
    if(reqArray(c.reveal,`${at}/reveal`,errors,3)){const local=new Set();c.reveal.forEach((id,j)=>{if(!nodeIds.has(id))errors.push(`${at}/reveal/${j}: unknown node ${JSON.stringify(id)}`);if(local.has(id)||revealed.has(id))errors.push(`${at}/reveal/${j}: node ${id} is revealed more than once`);local.add(id);revealed.add(id);});}
    if(reqArray(c.flowIds,`${at}/flowIds`,errors,LIMITS.flows)){c.flowIds.forEach((id,j)=>{if(!flowIds.has(id))errors.push(`${at}/flowIds/${j}: unknown flow ${JSON.stringify(id)}`);const flow=flows.find(f=>f.id===id);for(const h of flow?.hops||[])if(!revealed.has(h.from)||!revealed.has(h.to))errors.push(`${at}/flowIds/${j}: flow ${id} touches unrevealed node in hop ${h.id}`);});}
  });
  const last=chapters.at(-1);if(last){if(last.reveal?.length!==0)errors.push('/chapters: final chapter must have empty reveal');if(new Set(last.flowIds||[]).size!==flowIds.size||![...flowIds].every(id=>(last.flowIds||[]).includes(id)))errors.push('/chapters: final chapter must reference every flow');}
  if(revealed.size!==nodeIds.size)for(const id of nodeIds)if(!revealed.has(id))errors.push(`/chapters: node ${id} is never revealed`);
  data.decisions?.forEach((d,i)=>{const at=pointer('decisions',i);if(!obj(d)){errors.push(`${at}: expected object`);return;}checkUnknown(d,new Set(['axis','decision','adrPath']),at,errors);reqString(d.axis,`${at}/axis`,errors,100);reqString(d.decision,`${at}/decision`,errors,1000);errors.push(...validateRelativePath(d.adrPath,`${at}/adrPath`));});
  data.howBuilt?.forEach((s,i)=>reqString(s,pointer('howBuilt',i),errors,1000));
  if(errors.length)throw new ValidationError(errors);
  return structuredClone(data);
}

export async function loadAndValidate(inputPath) {
  let data;
  try { data = JSON.parse(await readFile(inputPath, 'utf8')); }
  catch (error) { throw new ValidationError([`/ input is not valid JSON: ${error.message}`]); }
  return validateAtlas(data);
}
