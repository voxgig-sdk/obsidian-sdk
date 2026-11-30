

import Path from 'node:path'
import * as Fs from 'node:fs'

import { test, describe, afterEach } from 'node:test'
import assert from 'node:assert'
import { createLiveTransport } from '../../live-runner'
import { runLiveEntity } from '../../live-entity'


import { ObsidianSDK, BaseFeature, config, stdutil } from '../../..'

import {
  envOverride,
  liveClientOptions,
  liveDelay,
  loadEnvLocal,
  makeCtrl,
  makeMatch,
  makeReqdata,
  makeStepData,
  makeValid,
  maybeSkipControl,
} from '../../utility'


loadEnvLocal(__dirname + '/../../../../.env.local')


describe('VaultEntity', async () => {

  // Per-test live pacing. Delay is read from sdk-test-control.json's
  // `test.live.delayMs`; only sleeps when OBSIDIAN_TEST_LIVE=TRUE.
  afterEach(liveDelay('OBSIDIAN_TEST_LIVE'))

  test('instance', async () => {
    const testsdk = ObsidianSDK.test()
    const ent = testsdk.Vault()
    assert(null != ent)
  })


  class FailHook extends BaseFeature {
    name = 'failhook'
    version = '0.0.1'
    active = true
    unexpected = 0
    init() { }
    PreSpec() { throw new Error('vault hook failed') }
    PreUnexpected() { this.unexpected++ }
  }

  test('stream-error', async () => {
    const offline = { net: { offline: true } }
    await assert.rejects(async () => {
      for await (const _item of ObsidianSDK.test(offline).Vault().stream('list')) { }
    }, /offline/)

    for await (const _item of ObsidianSDK.test(offline).Vault()
      .stream('list', undefined, { ctrl: { throw: false } })) { }

    if (null != (config as any).feature?.rbac) {
      const denied = ObsidianSDK.test(undefined, { feature: { rbac: { active: true, deny: true } } })
      await assert.rejects(async () => {
        for await (const _item of denied.Vault().stream('list')) { }
      }, (err: any) => 'rbac_denied' === err.code)
    }
  })

  test('stream-ctrl', async () => {
    const explain: any = {}
    const ctrl: any = { explain }
    for await (const _item of ObsidianSDK.test().Vault().stream('list', undefined, { ctrl })) { }
    assert.deepStrictEqual(Object.keys(ctrl), ['explain'])
    assert(explain === ctrl.explain && 0 < Object.keys(explain).length)
  })

  test('unexpected', async () => {
    const hook = new FailHook()
    const client = new ObsidianSDK({ feature: { test: { active: true } }, extend: [hook] })
    await assert.rejects(client.Vault().list(), /hook failed/)
    assert(0 < hook.unexpected)

    const fired = hook.unexpected
    assert.strictEqual(await client.Vault().list(undefined, { throw: false }), undefined)
    assert(fired < hook.unexpected)
  })

  test('validate', async (t) => {
    if (null == (config as any).feature?.validate) {
      t.skip('feature not present in this SDK: validate')
      return
    }
    const client = ObsidianSDK.test(undefined, { feature: { validate: { active: true } } })
    await assert.rejects(client.Vault().list({"content":1} as any),
      (err: any) => 'validate_failed' === err.code)
  })



  test('basic', async (t) => {

    const live = 'TRUE' === process.env.OBSIDIAN_TEST_LIVE
    for (const op of ['list', 'patch', 'load']) {
      if (!live && maybeSkipControl(t, 'entityOp', 'vault.' + op, live)) return
    }

    
    const setup = basicSetup()
    if (setup.live) {
      return runLiveEntity(setup, {"active":true,"alias":{"field":{}},"fields":{"content":{"a":true,"h":"Content","n":"content","r":false,"sh":"String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename.","t":"`$STRING`","key$":"content","index$":0},"createTargetIfMissing":{"a":true,"h":"Create Target If Missing","n":"createTargetIfMissing","r":false,"sh":"Create the target (heading path, block id, or frontmatter key) if it does not already exist.","t":"`$BOOLEAN`","key$":"createTargetIfMissing","index$":1},"destination":{"a":true,"h":"Destination","n":"destination","r":false,"sh":"For a heading move (operation `replace`, scope `parent`): where the section is re-parented.","t":"`$OBJECT`","union":{"branches":3,"count":1,"depth":2},"key$":"destination","index$":2},"files":{"a":true,"h":"Files","n":"files","r":false,"t":"`$ARRAY`","key$":"files","index$":3},"id":{"a":true,"h":"Id","n":"id","r":false,"syn":true,"t":"`$STRING`","key$":"id","index$":4},"ifMatch":{"a":true,"h":"If Match","n":"ifMatch","r":false,"sh":"Optimistic-concurrency token (the `version` from a prior document map).","t":"`$STRING`","key$":"ifMatch","index$":5},"operation":{"a":true,"h":"Operation","n":"operation","r":true,"sh":"What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it.","t":"`$STRING`","key$":"operation","index$":6},"rejectIfContentPreexists":{"a":true,"h":"Reject If Content Preexists","n":"rejectIfContentPreexists","r":false,"sh":"Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry).","t":"`$BOOLEAN`","key$":"rejectIfContentPreexists","index$":7},"scope":{"a":true,"h":"Scope","n":"scope","r":false,"sh":"Which part of the target the operation acts on (default `content`).","t":"`$STRING`","key$":"scope","index$":8},"target":{"a":true,"h":"Target","n":"target","r":true,"sh":"The node to edit.","t":"`$ANY`","union":{"branches":2,"count":1,"depth":0},"key$":"target","index$":9},"targetType":{"a":true,"h":"Target Type","n":"targetType","r":true,"sh":"The kind of node to edit.","t":"`$STRING`","key$":"targetType","index$":10},"value":{"a":true,"h":"Value","n":"value","r":false,"sh":"Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D…","t":"`$ANY`","key$":"value","index$":11},"within":{"a":true,"h":"Within","n":"within","r":false,"sh":"Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last).","t":"`$INTEGER`","key$":"within","index$":12}},"id":{"field":"id","name":"id"},"name":"vault","op":{"create":{"input":"data","name":"create","points":[{"a":true,"co":{"id":"POST /vault/{filename}","source":"openapi3","version":2},"g":{"header":[{"a":true,"ex":"false","explode":false,"k":"header","n":"create_target_if_missing","or":"Create-Target-If-Missing","r":false,"style":"simple","t":"`$STRING`","index$":0},{"a":true,"ex":"2","explode":false,"k":"header","n":"markdown_patch_version","or":"Markdown-Patch-Version","r":false,"style":"simple","t":"`$STRING`","index$":1},{"a":true,"ex":"false","explode":false,"k":"header","n":"reject_if_content_preexist","or":"Reject-If-Content-Preexists","r":false,"style":"simple","t":"`$STRING`","index$":2}],"params":[{"a":true,"k":"param","n":"id","or":"filename","r":true,"t":"`$STRING`","index$":0}]},"k":"http","m":"POST","o":"/vault/{filename}","q":{"exist":["id"]},"r":{"param":{"filename":"id"}},"rb":{"kind":"raw","media":"text/markdown"},"rs":{"kind":"raw","media":"text/markdown"},"s":[{"lit":"vault"},{"var":"id"}],"t":{"req":"`reqdata`","res":"`body`"},"index$":0}],"key$":"create"},"list":{"input":"data","name":"list","points":[{"a":true,"co":{"id":"GET /vault/","source":"openapi3","version":2},"g":{},"k":"http","m":"GET","o":"/vault/","q":{},"r":{},"rs":{"kind":"json","media":"application/json"},"s":[{"lit":"vault"}],"t":{"req":"`reqdata`","res":"`body.files`"},"index$":0}],"key$":"list"},"load":{"input":"data","name":"load","points":[{"a":true,"co":{"id":"GET /vault/{filename}","source":"openapi3","version":2},"g":{"header":[{"a":true,"ex":"2","explode":false,"k":"header","n":"markdown_patch_version","or":"Markdown-Patch-Version","r":false,"style":"simple","t":"`$STRING`","index$":0},{"a":true,"ex":"content","explode":false,"k":"header","n":"target_scope","or":"Target-Scope","r":false,"style":"simple","t":"`$STRING`","index$":1}],"params":[{"a":true,"k":"param","n":"id","or":"filename","r":true,"t":"`$STRING`","index$":0}]},"k":"http","m":"GET","o":"/vault/{filename}","q":{"exist":["id"]},"r":{"param":{"filename":"id"}},"rs":{"alternatives":[{"kind":"json","media":"application/vnd.olrapi.document-map+json"},{"kind":"json","media":"application/vnd.olrapi.note+json"},{"kind":"raw","media":"text/html"},{"kind":"raw","media":"text/markdown"}],"kind":"json","media":"application/json"},"s":[{"lit":"vault"},{"var":"id"}],"t":{"req":"`reqdata`","res":"`body`"},"index$":0},{"a":true,"co":{"id":"GET /vault/{pathToDirectory}/","source":"openapi3","version":2},"g":{"params":[{"a":true,"k":"param","n":"id","or":"pathToDirectory","r":true,"t":"`$STRING`","index$":0}]},"k":"http","m":"GET","o":"/vault/{pathToDirectory}/","q":{"$action":"vault","exist":["id"]},"r":{"param":{"pathToDirectory":"id"}},"rs":{"kind":"json","media":"application/json"},"s":[{"lit":"vault"},{"var":"id"}],"t":{"req":"`reqdata`","res":"`body`"},"index$":1}],"key$":"load"},"patch":{"input":"data","name":"patch","points":[{"a":true,"bf":["content","createTargetIfMissing","destination","ifMatch","operation","rejectIfContentPreexists","scope","target","targetType","value","within"],"co":{"id":"PATCH /vault/{filename}","source":"openapi3","version":2},"g":{"header":[{"a":true,"ex":"false","explode":false,"k":"header","n":"create_target_if_missing","or":"Create-Target-If-Missing","r":false,"style":"simple","t":"`$STRING`","index$":0},{"a":true,"explode":false,"k":"header","n":"destination","or":"Destination","r":false,"style":"simple","t":"`$STRING`","index$":1},{"a":true,"explode":false,"k":"header","n":"if_match","or":"If-Match","r":false,"style":"simple","t":"`$STRING`","index$":2},{"a":true,"ex":"2","explode":false,"k":"header","n":"markdown_patch_version","or":"Markdown-Patch-Version","r":false,"style":"simple","t":"`$STRING`","index$":3},{"a":true,"explode":false,"k":"header","n":"operation","or":"Operation","r":false,"style":"simple","t":"`$STRING`","index$":4},{"a":true,"ex":"false","explode":false,"k":"header","n":"reject_if_content_preexist","or":"Reject-If-Content-Preexists","r":false,"style":"simple","t":"`$STRING`","index$":5},{"a":true,"explode":false,"k":"header","n":"target","or":"Target","r":false,"style":"simple","t":"`$STRING`","index$":6},{"a":true,"ex":"content","explode":false,"k":"header","n":"target_scope","or":"Target-Scope","r":false,"style":"simple","t":"`$STRING`","index$":7},{"a":true,"explode":false,"k":"header","n":"target_type","or":"Target-Type","r":false,"style":"simple","t":"`$STRING`","index$":8},{"a":true,"explode":false,"k":"header","n":"within","or":"Within","r":false,"style":"simple","t":"`$STRING`","index$":9}],"params":[{"a":true,"k":"param","n":"id","or":"filename","r":true,"t":"`$STRING`","index$":0}]},"k":"http","m":"PATCH","o":"/vault/{filename}","q":{"exist":["id"]},"r":{"param":{"filename":"id"}},"rb":{"alternatives":[{"kind":"json","media":"application/vnd.olrapi.patch-instruction+json"},{"kind":"raw","media":"text/markdown"}],"kind":"json","media":"application/json"},"s":[{"lit":"vault"},{"var":"id"}],"t":{"req":{"content":"`reqdata.content`","createTargetIfMissing":"`reqdata.create_target_if_missing`","destination":"`reqdata.destination`","ifMatch":"`reqdata.if_match`","operation":"`reqdata.operation`","rejectIfContentPreexists":"`reqdata.reject_if_content_preexist`","scope":"`reqdata.scope`","target":"`reqdata.target`","targetType":"`reqdata.target_type`","value":"`reqdata.value`","within":"`reqdata.within`"},"res":"`body`"},"index$":0}],"key$":"patch"},"remove":{"input":"data","name":"remove","points":[{"a":true,"co":{"id":"DELETE /vault/{filename}","source":"openapi3","version":2},"g":{"params":[{"a":true,"k":"param","n":"id","or":"filename","r":true,"t":"`$STRING`","index$":0}],"query":[{"a":true,"ex":"false","explode":true,"k":"query","n":"permanent","or":"permanent","r":false,"style":"form","t":"`$STRING`","index$":0}]},"k":"http","m":"DELETE","o":"/vault/{filename}","q":{"exist":["id"]},"r":{"param":{"filename":"id"}},"s":[{"lit":"vault"},{"var":"id"}],"t":{"req":"`reqdata`","res":"`body`"},"index$":0}],"key$":"remove"},"update":{"input":"data","name":"update","points":[{"a":true,"bf":false,"co":{"id":"PUT /vault/{filename}","source":"openapi3","version":2},"g":{"header":[{"a":true,"ex":"2","explode":false,"k":"header","n":"markdown_patch_version","or":"Markdown-Patch-Version","r":false,"style":"simple","t":"`$STRING`","index$":0},{"a":true,"ex":"false","explode":false,"k":"header","n":"reject_if_content_preexist","or":"Reject-If-Content-Preexists","r":false,"style":"simple","t":"`$STRING`","index$":1}],"params":[{"a":true,"k":"param","n":"id","or":"filename","r":true,"t":"`$STRING`","index$":0}]},"k":"http","m":"PUT","o":"/vault/{filename}","q":{"exist":["id"]},"r":{"param":{"filename":"id"}},"rb":{"alternatives":[{"kind":"raw","media":"text/markdown"}],"kind":"json","media":"application/json"},"rs":{"kind":"raw","media":"text/markdown"},"s":[{"lit":"vault"},{"var":"id"}],"t":{"req":"`reqdata`","res":"`body`"},"index$":0}],"key$":"update"}},"relations":{"ancestors":[]},"fact":{"desc":{"cell":"","code":"","codecell":"","flat":"","inline":"","label":"","link":"","raw":"","text":"","vendor":true}},"key$":"vault","name__orig":"vault","Name":"Vault","name_":"vault","name-":"vault","NAME":"VAULT","index$":9}, {"active":true,"entity":"vault","key$":"BasicVaultFlow","kind":"basic","name":"BasicVaultFlow","param":{},"step":[{"a":false,"d":{},"i":{"ref":"vault_ref01"},"m":{"filename":"filename01"},"o":"create","s":[],"v":[]},{"a":true,"d":{},"i":{},"m":{},"o":"list","s":[],"v":[{"apply":"ItemExists","def":{"ref":"vault_ref01"}}],"index$":0},{"a":false,"d":{},"i":{"ref":"vault_ref01","srcdatavar":"vault_ref01_data","suffix":"_up0","textfield":"content"},"m":{},"o":"update","s":[{"apply":"TextFieldMark","def":{"mark":"Mark01-vault_ref01"}}],"v":[]},{"a":true,"d":{},"i":{"ref":"vault_ref01","srcdatavar":"vault_ref01_data","suffix":"_pt0","textfield":"content"},"m":{},"o":"patch","s":[{"apply":"TextFieldMark","def":{"mark":"Mark01-vault_ref01"}}],"v":[],"index$":1},{"a":true,"d":{},"i":{"ref":"vault_ref01","srcdatavar":"vault_ref01_data","suffix":"_dt0"},"m":{"id":"vault01"},"o":"load","s":[],"v":[{"apply":"TextFieldMark","def":{"mark":"Mark01-vault_ref01"}}],"index$":2,"route":"GET /vault/{filename}","record":{}},{"a":false,"d":{},"i":{"ref":"vault_ref01","suffix":"_rm0"},"m":{"id":"vault01"},"o":"remove","s":[],"v":[]},{"a":false,"d":{},"i":{"suffix":"_rt0"},"m":{},"o":"list","s":[],"v":[{"apply":"ItemNotExists","def":{"ref":"vault_ref01"}}]}]}, 'Vault', {"POST /vault/{filename}":{"protocol":"http","requestBody":{"content":{"text/markdown":{"schema":{"example":"# This is my document\n\nsomething else here\n","type":"string"}}},"description":"Content you would like to append.","required":true},"parameters":[{"description":"Path to the relevant file (relative to your vault root).\n Optionally, you may include a reference to target a sub-part of the document; see \"Targeting a Sub-part of your Document\" for details.","in":"path","name":"filename","required":true,"schema":{"format":"path","type":"string"},"index$":0},{"description":"Selects which markdown-patch format governs this request. You do not normally\nneed to send this header. By default (2.0), a PATCH carries its whole instruction\nin the JSON request body, the document map returns a nested heading tree plus a\n`version` token, and a sub-part of a document is targeted with URL path elements\n(e.g. `.../heading/My%20Section`). Set it to `1` to opt into the deprecated 1.x\nbehavior: the header-driven PATCH format, header-based targeting\n(`Target-Type`/`Target`/`Target-Delimiter`/`Target-Scope`) on GET/PUT/POST, and\nthe `::`-joined document map. Responses served by 1.x carry a\n`Deprecation: true; sunset-version=\"6.0\"` header. Any value other than `1` or `2`\nreturns `400 InvalidPatchVersionHeader`.\n\nOne place an *explicit* `2` matters: PATCH's raw-content mode with header-based\ntargeting. Because `Target-Type`/`Target` headers on a PATCH are ambiguous between\nthe 1.x format and raw-content mode, a PATCH carrying them without this header is\nrejected with `400 PatchHeaderTargetingRequiresExplicitVersion` — send `1` for the\ndeprecated engine or `2` for raw-content mode. On GET/PUT/POST, supplying those\ntargeting headers without `1` is rejected with `400 HeaderTargetingRequiresVersion1`\n(use URL path elements instead), and PATCH URL-element targeting likewise needs no\nversion header.\n","in":"header","name":"Markdown-Patch-Version","required":false,"schema":{"default":"2","enum":["1","2"],"type":"string"},"index$":1},{"description":"If the specified Target does not exist, create it?","in":"header","name":"Create-Target-If-Missing","required":false,"schema":{"default":"false","enum":["true","false"],"type":"string"},"index$":2},{"description":"If patch data already exists in Target, reject the patch?","in":"header","name":"Reject-If-Content-Preexists","required":false,"schema":{"default":"false","enum":["true","false"],"type":"string"},"index$":3}]},"GET /vault/":{"protocol":"http","parameters":[]},"GET /vault/{filename}":{"protocol":"http","parameters":[{"description":"Path to the relevant file (relative to your vault root).\n Optionally, you may include a reference to target a sub-part of the document; see \"Targeting a Sub-part of your Document\" for details.","in":"path","name":"filename","required":true,"schema":{"format":"path","type":"string"},"index$":0},{"description":"Selects which markdown-patch format governs this request. You do not normally\nneed to send this header. By default (2.0), a PATCH carries its whole instruction\nin the JSON request body, the document map returns a nested heading tree plus a\n`version` token, and a sub-part of a document is targeted with URL path elements\n(e.g. `.../heading/My%20Section`). Set it to `1` to opt into the deprecated 1.x\nbehavior: the header-driven PATCH format, header-based targeting\n(`Target-Type`/`Target`/`Target-Delimiter`/`Target-Scope`) on GET/PUT/POST, and\nthe `::`-joined document map. Responses served by 1.x carry a\n`Deprecation: true; sunset-version=\"6.0\"` header. Any value other than `1` or `2`\nreturns `400 InvalidPatchVersionHeader`.\n\nOne place an *explicit* `2` matters: PATCH's raw-content mode with header-based\ntargeting. Because `Target-Type`/`Target` headers on a PATCH are ambiguous between\nthe 1.x format and raw-content mode, a PATCH carrying them without this header is\nrejected with `400 PatchHeaderTargetingRequiresExplicitVersion` — send `1` for the\ndeprecated engine or `2` for raw-content mode. On GET/PUT/POST, supplying those\ntargeting headers without `1` is rejected with `400 HeaderTargetingRequiresVersion1`\n(use URL path elements instead), and PATCH URL-element targeting likewise needs no\nversion header.\n","in":"header","name":"Markdown-Patch-Version","required":false,"schema":{"default":"2","enum":["1","2"],"type":"string"},"index$":1},{"description":"For a URL-path-targeted read: which part of the target to return\n(default `content`), mirroring PATCH's scopes with a round-trip\nguarantee — what a scope returns is exactly what a `replace` at that\nscope consumes.\n\n- `content` (default): the node's body — a heading's body with its\n  levels made relative to the target, a block's text, a frontmatter\n  value.\n- `marker`: the label — a heading's raw text (no `#`s, and without the\n  duplicate-marker suffix its map key may carry), a block's bare id, a\n  frontmatter key.\n- `markerAndContent`: the whole node — a heading's subtree with its own\n  line as `# Title` (levels relative to its parent), a block's full\n  span including its `^id`, or a frontmatter entry as a `{key: value}`\n  JSON object.\n\n`parent` places a section but carries no readable value, and returns\n`400 InvalidTargetScopeHeader`. Only meaningful when the URL path\naddresses a sub-part of the note.\n","in":"header","name":"Target-Scope","required":false,"schema":{"default":"content","enum":["content","marker","markerAndContent"],"type":"string"},"index$":2}]},"GET /vault/{pathToDirectory}/":{"protocol":"http","parameters":[{"description":"Path to list files from (relative to your vault root).  Note that empty directories will not be returned.\n\nNote: this particular interactive tool requires that you provide an argument for this field, but the API itself will allow you to list the root folder of your vault. If you would like to try listing content in the root of your vault using this interactive tool, use the above \"List files that exist in the root of your vault\" form above.\n","in":"path","name":"pathToDirectory","required":true,"schema":{"format":"path","type":"string"},"index$":0}]},"PATCH /vault/{filename}":{"protocol":"http","requestBody":{"content":{"application/json":{"examples":{"addTag":{"summary":"Add a tag (merge into the tags list, creating it if absent)","value":{"createTargetIfMissing":true,"operation":"append","target":"tags","targetType":"frontmatter","value":["project/active"]}},"appendToBlock":{"summary":"Append text to a block addressed by its reference id","value":{"content":"More detail for this block.","operation":"append","target":"2c7cfa","targetType":"block"}},"appendUnderHeading":{"summary":"Append text below a heading","value":{"content":"Hello","operation":"append","target":["Heading 1","Subheading 1:1:1"],"targetType":"heading"}},"continueList":{"summary":"Continue an existing list in place (within: positional block edit)","value":{"content":"\n- new item","operation":"append","target":["Log"],"targetType":"heading","within":-1}},"moveSection":{"summary":"Move a heading section under a new parent","value":{"destination":{"parent":["Appendix"],"place":"last"},"operation":"replace","scope":"parent","target":["Overview","Details"],"targetType":"heading"}},"setFrontmatter":{"summary":"Set a frontmatter field to a JSON value","value":{"operation":"replace","target":"alpha","targetType":"frontmatter","value":2}}},"schema":{"additionalProperties":false,"description":"A single edit expressed as one operation applied to a scope of a target node. The payload rides in exactly one of `content`, `value`, or `destination`, chosen by what it is. Not every operation×scope×targetType combination is valid; invalid ones are rejected.","properties":{"content":{"description":"String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. Heading levels are relative to the edited span (a leading `#` becomes a direct child). For heading writes, whitespace is library-owned: leading/trailing blank lines here are ignored, and the engine supplies the blank line that keeps inserted content a separate block — never add newlines to control spacing. (Block-target `content` is the exception: it is spliced literally for inline edits.) A heading `marker` rename may not contain a line break. Provide exactly one of `content`, `value`, or `destination`.","type":"string","key$":"content"},"createTargetIfMissing":{"default":false,"description":"Create the target (heading path, block id, or frontmatter key) if it does not already exist.","type":"boolean","key$":"createTargetIfMissing"},"destination":{"additionalProperties":false,"description":"For a heading move (operation `replace`, scope `parent`): where the section is re-parented. Provide exactly one of `content`, `value`, or `destination`.","properties":{"parent":{"anyOf":[{}],"description":"The section's new parent heading address, or null/[] for the document root.","nullable":true},"place":{"anyOf":[{},{},{}],"description":"Position among the new parent's children: \"first\", \"last\", or { before } / { after } a sibling heading address."}},"required":["parent","place"],"type":"object","key$":"destination"},"ifMatch":{"description":"Optimistic-concurrency token (the `version` from a prior document map). If set and the document has changed since, the patch fails with a precondition error without modifying the file.","type":"string","key$":"ifMatch"},"operation":{"description":"What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it.","enum":["replace","prepend","append","delete"],"type":"string","key$":"operation"},"rejectIfContentPreexists":{"default":false,"description":"Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry).","type":"boolean","key$":"rejectIfContentPreexists"},"scope":{"default":"content","description":"Which part of the target the operation acts on (default `content`). `content`: the node body — for a heading, its whole subtree below the heading line. `marker`: the label only — a heading line, a block `^id`, or a frontmatter key (`replace` renames it). `markerAndContent`: the whole node/subtree (`prepend`/`append` insert a sibling). `parent`: a heading's place in the tree — only with operation `replace`, carrying a `destination` (a move).","enum":["content","marker","markerAndContent","parent"],"type":"string","key$":"scope"},"target":{"anyOf":[{"items":{"type":"string"},"type":"array"},{"type":"string"}],"description":"The node to edit. For a heading: an array of heading texts from the top level down to the target (e.g. [\"Overview\",\"Details\"]), or null/[] for the document root. If a heading is a duplicate of an earlier sibling under the same parent, its address carries an extra non-printable marker suffix appended by the server — copy that address verbatim from wherever the document's heading structure was discovered, never retype or reconstruct it. For a block: the bare block id, without the leading `^` (letters, numbers, hyphens, and underscores only) — a duplicate block id's later occurrence carries the same kind of marker suffix, copied verbatim the same way. For a frontmatter field: the key.","nullable":true,"key$":"target"},"targetType":{"description":"The kind of node to edit.","enum":["heading","block","frontmatter"],"type":"string","key$":"targetType"},"value":{"description":"Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D array of strings, one row per entry — `replace` swaps the body rows, `prepend`/`append` insert before/after the existing ones; each row's length must match the table's column count). Table cells are content, not table source: a `|` is escaped for you, and a cell containing a line break is rejected, since a row is a single line. Provide exactly one of `content`, `value`, or `destination`.","key$":"value"},"within":{"description":"Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). Isolated `^id` lines are not counted, so indices match the rendered blocks. With scope `content`, the edit is a literal splice into that block — you own the joint, so `append` *continues* the block (e.g. content `\\n- item` extends a list) — and `delete` removes the block. With scope `markerAndContent`, `prepend`/`append` insert a new block immediately before/after it, with library-owned blank-line separators. Heading targets only; cannot be combined with `createTargetIfMissing`.","type":"integer","key$":"within"}},"required":["targetType","target","operation"],"type":"object","x-ref":"#/components/schemas/PatchInstruction"}},"application/vnd.olrapi.patch-instruction+json":{"schema":{"additionalProperties":false,"description":"A single edit expressed as one operation applied to a scope of a target node. The payload rides in exactly one of `content`, `value`, or `destination`, chosen by what it is. Not every operation×scope×targetType combination is valid; invalid ones are rejected.","properties":{"content":{"description":"String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. Heading levels are relative to the edited span (a leading `#` becomes a direct child). For heading writes, whitespace is library-owned: leading/trailing blank lines here are ignored, and the engine supplies the blank line that keeps inserted content a separate block — never add newlines to control spacing. (Block-target `content` is the exception: it is spliced literally for inline edits.) A heading `marker` rename may not contain a line break. Provide exactly one of `content`, `value`, or `destination`.","type":"string","key$":"content"},"createTargetIfMissing":{"default":false,"description":"Create the target (heading path, block id, or frontmatter key) if it does not already exist.","type":"boolean","key$":"createTargetIfMissing"},"destination":{"additionalProperties":false,"description":"For a heading move (operation `replace`, scope `parent`): where the section is re-parented. Provide exactly one of `content`, `value`, or `destination`.","properties":{"parent":{"anyOf":[{}],"description":"The section's new parent heading address, or null/[] for the document root.","nullable":true},"place":{"anyOf":[{},{},{}],"description":"Position among the new parent's children: \"first\", \"last\", or { before } / { after } a sibling heading address."}},"required":["parent","place"],"type":"object","key$":"destination"},"ifMatch":{"description":"Optimistic-concurrency token (the `version` from a prior document map). If set and the document has changed since, the patch fails with a precondition error without modifying the file.","type":"string","key$":"ifMatch"},"operation":{"description":"What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it.","enum":["replace","prepend","append","delete"],"type":"string","key$":"operation"},"rejectIfContentPreexists":{"default":false,"description":"Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry).","type":"boolean","key$":"rejectIfContentPreexists"},"scope":{"default":"content","description":"Which part of the target the operation acts on (default `content`). `content`: the node body — for a heading, its whole subtree below the heading line. `marker`: the label only — a heading line, a block `^id`, or a frontmatter key (`replace` renames it). `markerAndContent`: the whole node/subtree (`prepend`/`append` insert a sibling). `parent`: a heading's place in the tree — only with operation `replace`, carrying a `destination` (a move).","enum":["content","marker","markerAndContent","parent"],"type":"string","key$":"scope"},"target":{"anyOf":[{"items":{"type":"string"},"type":"array"},{"type":"string"}],"description":"The node to edit. For a heading: an array of heading texts from the top level down to the target (e.g. [\"Overview\",\"Details\"]), or null/[] for the document root. If a heading is a duplicate of an earlier sibling under the same parent, its address carries an extra non-printable marker suffix appended by the server — copy that address verbatim from wherever the document's heading structure was discovered, never retype or reconstruct it. For a block: the bare block id, without the leading `^` (letters, numbers, hyphens, and underscores only) — a duplicate block id's later occurrence carries the same kind of marker suffix, copied verbatim the same way. For a frontmatter field: the key.","nullable":true,"key$":"target"},"targetType":{"description":"The kind of node to edit.","enum":["heading","block","frontmatter"],"type":"string","key$":"targetType"},"value":{"description":"Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D array of strings, one row per entry — `replace` swaps the body rows, `prepend`/`append` insert before/after the existing ones; each row's length must match the table's column count). Table cells are content, not table source: a `|` is escaped for you, and a cell containing a line break is rejected, since a row is a single line. Provide exactly one of `content`, `value`, or `destination`.","key$":"value"},"within":{"description":"Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). Isolated `^id` lines are not counted, so indices match the rendered blocks. With scope `content`, the edit is a literal splice into that block — you own the joint, so `append` *continues* the block (e.g. content `\\n- item` extends a list) — and `delete` removes the block. With scope `markerAndContent`, `prepend`/`append` insert a new block immediately before/after it, with library-owned blank-line separators. Heading targets only; cannot be combined with `createTargetIfMissing`.","type":"integer","key$":"within"}},"required":["targetType","target","operation"],"type":"object","x-ref":"#/components/schemas/PatchInstruction"}},"text/markdown":{"schema":{"example":"- A raw markdown line: no JSON escaping needed.\n","type":"string"}}},"description":"Instruction mode: a single patch instruction as JSON (`application/json`, or\n`application/vnd.olrapi.patch-instruction+json` to declare it explicitly).\nRaw-content mode: the raw payload — a `text/markdown` body is the instruction's\n`content` carrier, an `application/json` body its `value` carrier, and no body at\nall carries nothing (a delete, or a move via the `Destination` header). An empty\nraw-mode body never clears content: a `replace` without a payload is rejected as a\nmissing carrier, so an accidentally-empty template cannot wipe a section (use an\ninstruction body with `\"content\": \"\"` to clear deliberately).\n","required":false},"parameters":[{"description":"Path to the relevant file (relative to your vault root).\n Optionally, you may include a reference to target a sub-part of the document; see \"Targeting a Sub-part of your Document\" for details.","in":"path","name":"filename","required":true,"schema":{"format":"path","type":"string"},"index$":0},{"description":"Selects which markdown-patch format governs this request. You do not normally\nneed to send this header. By default (2.0), a PATCH carries its whole instruction\nin the JSON request body, the document map returns a nested heading tree plus a\n`version` token, and a sub-part of a document is targeted with URL path elements\n(e.g. `.../heading/My%20Section`). Set it to `1` to opt into the deprecated 1.x\nbehavior: the header-driven PATCH format, header-based targeting\n(`Target-Type`/`Target`/`Target-Delimiter`/`Target-Scope`) on GET/PUT/POST, and\nthe `::`-joined document map. Responses served by 1.x carry a\n`Deprecation: true; sunset-version=\"6.0\"` header. Any value other than `1` or `2`\nreturns `400 InvalidPatchVersionHeader`.\n\nOne place an *explicit* `2` matters: PATCH's raw-content mode with header-based\ntargeting. Because `Target-Type`/`Target` headers on a PATCH are ambiguous between\nthe 1.x format and raw-content mode, a PATCH carrying them without this header is\nrejected with `400 PatchHeaderTargetingRequiresExplicitVersion` — send `1` for the\ndeprecated engine or `2` for raw-content mode. On GET/PUT/POST, supplying those\ntargeting headers without `1` is rejected with `400 HeaderTargetingRequiresVersion1`\n(use URL path elements instead), and PATCH URL-element targeting likewise needs no\nversion header.\n","in":"header","name":"Markdown-Patch-Version","required":false,"schema":{"default":"2","enum":["1","2"],"type":"string"},"index$":1},{"description":"Raw-content mode: the type of node the instruction targets (`heading`,\n`block`, or `frontmatter`). Must be used together with the `Target`\nheader and an explicit `Markdown-Patch-Version: 2`; alternatively, put\nthe target in the URL path (`.../heading/A/B`) and omit both headers.\nSupplying both is rejected with `422 ConflictingTargetSpecification`.\n","in":"header","name":"Target-Type","required":false,"schema":{"enum":["heading","block","frontmatter"],"type":"string"},"index$":2},{"description":"Raw-content mode: the node the instruction targets. The encoding is\ntype-dependent, mirroring the instruction's `target` field. For a\n`heading`, the value is JSON — an array of heading texts from the top\nlevel down, or `null` for the document root — then percent-encoded:\n`[\"A\",\"B\"]` is sent as `%5B%22A%22%2C%22B%22%5D`. For a `block` or\n`frontmatter` target, the value is the plain id/key, percent-encoded if\nit contains non-ASCII characters. A heading value that does not decode\nto JSON (e.g. a bare 1.x-style `A::B` path) is rejected with\n`400 InvalidTargetHeader`.\n","in":"header","name":"Target","required":false,"schema":{"type":"string"},"index$":3},{"description":"Raw-content mode: the instruction's `within` — a single integer (e.g.\n`-1`) refining a heading target to one of the section's direct-body\ntop-level blocks (0-based document order, negative counting from the\nend; isolated `^id` lines are not counted). With the default `content`\nscope the body is spliced literally into that block — an `append`\n*continues* it — and a bodiless `delete` removes it; with\n`Target-Scope: markerAndContent`, `prepend`/`append` insert the body as\na new block beside it. Heading targets only; cannot be combined with\n`Create-Target-If-Missing`.\n","in":"header","name":"Within","required":false,"schema":{"type":"string"},"index$":4},{"description":"Raw-content mode: the instruction's operation. Required whenever the\ntarget rides in the URL path or the `Target-Type`/`Target` headers.\n","in":"header","name":"Operation","required":false,"schema":{"enum":["replace","prepend","append","delete"],"type":"string"},"index$":5},{"description":"Raw-content mode: the instruction's `scope` — `content` (default),\n`marker`, `markerAndContent`, or `parent` (a move; carries its\ndestination in the `Destination` header). See the instruction-body\ndocumentation for what each scope addresses.\n","in":"header","name":"Target-Scope","required":false,"schema":{"default":"content","enum":["content","marker","markerAndContent","parent"],"type":"string"},"index$":6},{"description":"Raw-content mode: where a moved heading lands (`Target-Scope: parent`).\nThe instruction's `destination` object as JSON, then percent-encoded:\n`{\"parent\":[\"Appendix\"],\"place\":\"last\"}` is sent as\n`%7B%22parent%22%3A%5B%22Appendix%22%5D%2C%22place%22%3A%22last%22%7D`.\nA move carries no body.\n","in":"header","name":"Destination","required":false,"schema":{"type":"string"},"index$":7},{"description":"Raw-content mode: the instruction's `ifMatch` optimistic-concurrency\ntoken — the `version` from a document map, bare or wrapped in one pair\nof double quotes (RFC 9110 ETag style). A mismatch fails with `412` and\nleaves the file untouched.\n","in":"header","name":"If-Match","required":false,"schema":{"type":"string"},"index$":8},{"description":"If the specified Target does not exist, create it?","in":"header","name":"Create-Target-If-Missing","required":false,"schema":{"default":"false","enum":["true","false"],"type":"string"},"index$":9},{"description":"If patch data already exists in Target, reject the patch?","in":"header","name":"Reject-If-Content-Preexists","required":false,"schema":{"default":"false","enum":["true","false"],"type":"string"},"index$":10}]},"DELETE /vault/{filename}":{"protocol":"http","parameters":[{"description":"If \"true\", the file is permanently deleted instead of being moved to trash. Defaults to \"false\", which moves the file to trash following the user's Obsidian \"Deleted files\" preference (either the \".trash\" folder or the system trash).\n","in":"query","name":"permanent","required":false,"schema":{"default":"false","enum":["true","false"],"type":"string"},"index$":0},{"description":"Path to the relevant file (relative to your vault root).\n Optionally, you may include a reference to target a sub-part of the document; see \"Targeting a Sub-part of your Document\" for details.","in":"path","name":"filename","required":true,"schema":{"format":"path","type":"string"},"index$":1}]},"PUT /vault/{filename}":{"protocol":"http","requestBody":{"content":{"*/*":{"schema":{"type":"string"}},"text/markdown":{"schema":{"example":"# This is my document\n\nsomething else here\n","type":"string"}}},"description":"Content of the file you would like to upload.","required":true},"parameters":[{"description":"Path to the relevant file (relative to your vault root).\n Optionally, you may include a reference to target a sub-part of the document; see \"Targeting a Sub-part of your Document\" for details.","in":"path","name":"filename","required":true,"schema":{"format":"path","type":"string"},"index$":0},{"description":"Selects which markdown-patch format governs this request. You do not normally\nneed to send this header. By default (2.0), a PATCH carries its whole instruction\nin the JSON request body, the document map returns a nested heading tree plus a\n`version` token, and a sub-part of a document is targeted with URL path elements\n(e.g. `.../heading/My%20Section`). Set it to `1` to opt into the deprecated 1.x\nbehavior: the header-driven PATCH format, header-based targeting\n(`Target-Type`/`Target`/`Target-Delimiter`/`Target-Scope`) on GET/PUT/POST, and\nthe `::`-joined document map. Responses served by 1.x carry a\n`Deprecation: true; sunset-version=\"6.0\"` header. Any value other than `1` or `2`\nreturns `400 InvalidPatchVersionHeader`.\n\nOne place an *explicit* `2` matters: PATCH's raw-content mode with header-based\ntargeting. Because `Target-Type`/`Target` headers on a PATCH are ambiguous between\nthe 1.x format and raw-content mode, a PATCH carrying them without this header is\nrejected with `400 PatchHeaderTargetingRequiresExplicitVersion` — send `1` for the\ndeprecated engine or `2` for raw-content mode. On GET/PUT/POST, supplying those\ntargeting headers without `1` is rejected with `400 HeaderTargetingRequiresVersion1`\n(use URL path elements instead), and PATCH URL-element targeting likewise needs no\nversion header.\n","in":"header","name":"Markdown-Patch-Version","required":false,"schema":{"default":"2","enum":["1","2"],"type":"string"},"index$":1},{"description":"If patch data already exists in Target, reject the patch?","in":"header","name":"Reject-If-Content-Preexists","required":false,"schema":{"default":"false","enum":["true","false"],"type":"string"},"index$":2}]}}, { strict: LIVE_STRICT, t }, 'TRUE' === process.env.VOXGIG_GETONLY_GUARD ? {"vault.patch.1":"GET-only live run: needs PATCH /vault/{filename}"} : {})
    }
    const client = setup.client
    const struct = setup.struct

    const isempty = struct.isempty
    const select = struct.select

    let vault_ref01_data = Object.values(setup.data.existing.vault)[0] as any

    // LIST
    const vault_ref01_ent = client.Vault()
    const vault_ref01_match: any = {}

    const vault_ref01_list = (await vault_ref01_ent.list(vault_ref01_match)).map((e: any) => e.data())


    // PATCH
    const vault_ref01_data_pt0: any = {}
    vault_ref01_data_pt0.id = vault_ref01_data.id

    const vault_ref01_markdef_pt0 = { name: 'content', value: 'Mark01-vault_ref01_' + setup.now }
    ;(vault_ref01_data_pt0 as any)[vault_ref01_markdef_pt0.name] = vault_ref01_markdef_pt0.value

    const vault_ref01_resdata_pt0 = (await vault_ref01_ent.patch(vault_ref01_data_pt0)).data()
    assert(vault_ref01_resdata_pt0.id === vault_ref01_data_pt0.id)

    assert((vault_ref01_resdata_pt0 as any)[vault_ref01_markdef_pt0.name] === vault_ref01_markdef_pt0.value)


    // LOAD
    const vault_ref01_match_dt0: any = {}
    vault_ref01_match_dt0.id = vault_ref01_data.id
    const vault_ref01_data_dt0 = (await vault_ref01_ent.load(vault_ref01_match_dt0)).data()
    assert(vault_ref01_data_dt0.id === vault_ref01_data.id)


  })
})



// main.kit.test.live.strict is true (the default is true): a live
// request that fails, or a live test missing an input it needs,
// fails the test.
// An account with no record for a test to read skips it either way.
const LIVE_STRICT = true

function basicSetup(extra?: any) {
  // TODO: fix test def options
  const options: any = {} // null

  // TODO: needs test utility to resolve path
  const entityDataFile =
    Path.resolve(__dirname, 
      '../../../../.sdk/test/entity/vault/VaultTestData.json')

  // TODO: file ready util needed?
  const entityDataSource = Fs.readFileSync(entityDataFile).toString('utf8')

  // TODO: need a xlang JSON parse utility in voxgig/struct with better error msgs
  const entityData = JSON.parse(entityDataSource)

  options.entity = entityData.existing

  let client = ObsidianSDK.test(options, extra)
  const struct = client.utility().struct
  const merge = struct.merge
  const transform = struct.transform

  let idmap = transform(
    ['vault01','vault02','vault03'],
    {
      '`$PACK`': ['', {
        '`$KEY`': '`$COPY`',
        '`$VAL`': ['`$FORMAT`', 'upper', '`$COPY`']
      }]
    })

  const env = envOverride({
    'OBSIDIAN_TEST_VAULT_ENTID': idmap,
    'OBSIDIAN_TEST_LIVE': 'FALSE',
    'OBSIDIAN_TEST_EXPLAIN': 'FALSE',
    'OBSIDIAN_APIKEY': '',
    'OBSIDIAN_SERVER_HOST': "127.0.0.1",
    'OBSIDIAN_SERVER_PORT': "27124",
  })

  idmap = env['OBSIDIAN_TEST_VAULT_ENTID']

  const live = 'TRUE' === env.OBSIDIAN_TEST_LIVE

  const transport = createLiveTransport()
  if (live) {
    const rawIds = process.env['OBSIDIAN_TEST_VAULT_ENTID']
    idmap = rawIds && rawIds.trim() ? JSON.parse(rawIds) : {}
    if (!idmap || Array.isArray(idmap) || typeof idmap !== 'object') {
      throw new Error('Live ENTID must be a JSON object')
    }
    client = new ObsidianSDK(merge([
      // FIRST, so the generated fields below win: sdk-test-control.json's
      // test.client.options adds to the live client, it does not redirect it.
      liveClientOptions(),
      {
        apikey: env.OBSIDIAN_APIKEY,
        server: {
          host: env.OBSIDIAN_SERVER_HOST,
          port: env.OBSIDIAN_SERVER_PORT,
        },
      },
      // 'extra || {}', not a bare 'extra': struct.merge returns UNDEFINED when the
      // last entry is undefined, and basicSetup is normally called with no
      // argument at all - so a bare 'extra' silently discarded the apikey
      // and server values above and handed the SDK undefined. Harmless
      // while there was nothing in that object; not harmless now.
      extra || {},
      { system: { fetch: transport.fetch } }
    ]))
  }

  const setup = {
    idmap,
    env,
    options,
    client,
    struct,
    data: entityData,
    explain: 'TRUE' === env.OBSIDIAN_TEST_EXPLAIN,
    live,
    transport,
    now: Date.now(),
  }

  return setup
}
  
