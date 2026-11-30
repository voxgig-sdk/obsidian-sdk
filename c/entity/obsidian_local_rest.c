// ObsidianLocalRest entity client (generated — mirrors the rust Entity fragment).

#include "api.h"

#include <stdlib.h>
#include <string.h>

typedef struct obsidian_local_rest_entity {
  Entity base;            // vtable pointer (first member)
  char* name;
  ObsidianSDK* client;
  Utility* utility;
  voxgig_value* entopts;
  voxgig_value* data;     // Map
  voxgig_value* mtch;     // Map
  Context* entctx;
  // Set when a remove marks this instance deleted.
  bool deleted;
} obsidian_local_rest_entity;

typedef void (*obsidian_local_rest_postdone_fn)(obsidian_local_rest_entity* self, Context* ctx);

// Forward declarations.
static const EntityVT obsidian_local_rest_VT;
static const char* obsidian_local_rest_get_name(Entity* e);
static Entity* obsidian_local_rest_make(Entity* e);
static voxgig_value* obsidian_local_rest_data(Entity* e, voxgig_value* args);
static voxgig_value* obsidian_local_rest_matchv(Entity* e, voxgig_value* args);
// Ops resolve to the ENTITY (`list` to a NULL-terminated array of them).
static Entity* obsidian_local_rest_load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err);
static Entity** obsidian_local_rest_list(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err);
static Entity* obsidian_local_rest_create(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err);
static Entity* obsidian_local_rest_update(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err);
static Entity* obsidian_local_rest_patch(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err);
static Entity* obsidian_local_rest_remove(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err);
static void obsidian_local_rest_mark_deleted(Entity* e);
static bool obsidian_local_rest_deleted(Entity* e);

static Context* obsidian_local_rest_ent_ctx(obsidian_local_rest_entity* self) {
  return self->entctx;
}

Entity* obsidian_local_rest_entity_new(ObsidianSDK* client, voxgig_value* entopts) {
  entopts = voxgig_is_map(entopts) ? entopts : voxgig_new_map();

  bool act;
  if (!get_bool(entopts, "active", &act)) {
    setp(entopts, "active", v_bool(true));
  } else if (act != false) {
    setp(entopts, "active", v_bool(true));
  }

  obsidian_local_rest_entity* self = (obsidian_local_rest_entity*)calloc(1, sizeof(obsidian_local_rest_entity));
  self->base.vt = &obsidian_local_rest_VT;
  self->name = strdup("obsidian_local_rest");
  self->client = client;
  self->utility = sdk_get_utility(client);
  self->entopts = entopts;
  self->data = voxgig_new_map();
  self->mtch = voxgig_new_map();
  self->entctx = NULL;

  CtxSpec cs;
  memset(&cs, 0, sizeof(cs));
  cs.entity = (Entity*)self;
  cs.entopts = entopts;
  Context* entctx = make_context_util(cs, sdk_get_root_ctx(client));

  feature_hook_util(entctx, "PostConstructEntity");

  self->entctx = entctx;
  return (Entity*)self;
}

// A failed step leaves through make_error, then PreDone, which it skipped.
static voxgig_value* obsidian_local_rest_failed(Context* ctx, PNError* e, PNError** err) {
  voxgig_value* out = make_error_util(ctx, e, err);
  feature_hook_util(ctx, "PreDone");
  return out;
}

// Pipeline: make_point -> make_spec -> make_request -> make_response ->
// make_result -> post_done -> done. Feature hooks fire between stages.
static voxgig_value* obsidian_local_rest_run_op(obsidian_local_rest_entity* self, Context* ctx,
                                    obsidian_local_rest_postdone_fn post_done, PNError** err) {
  Utility* utility = self->utility;
  (void)utility;
  PNError* e = NULL;

  feature_hook_util(ctx, "PrePoint");
  voxgig_value* point = make_point_util(ctx, &e);
  if (e) return obsidian_local_rest_failed(ctx, e, err);
  ctx_out_set_point_val(ctx, point);

  feature_hook_util(ctx, "PreSpec");
  Spec* spec = make_spec_util(ctx, &e);
  if (e) return obsidian_local_rest_failed(ctx, e, err);
  ctx->out_spec = spec;

  feature_hook_util(ctx, "PreRequest");
  Response* resp = make_request_util(ctx, &e);
  if (e) return obsidian_local_rest_failed(ctx, e, err);
  ctx->out_request = resp;

  feature_hook_util(ctx, "PreResponse");
  Response* resp2 = make_response_util(ctx, &e);
  if (e) return obsidian_local_rest_failed(ctx, e, err);
  ctx->out_response = resp2;

  feature_hook_util(ctx, "PreResult");
  SdkResult* result = make_result_util(ctx, &e);
  if (e) return obsidian_local_rest_failed(ctx, e, err);
  ctx->out_result = result;

  feature_hook_util(ctx, "PreDone");
  post_done(self, ctx);

  return done_util(ctx, err);
}

// The items of what done or make_error hands back: NULL with *err set, or
// under `throw: false` the data there is, as a List.
static voxgig_value* obsidian_local_rest_stream_items(voxgig_value* data, PNError** err) {
  if (*err) return NULL;
  voxgig_value* out = voxgig_new_list();
  if (voxgig_is_list(data)) {
    voxgig_list* l = voxgig_as_list(data);
    for (size_t i = 0; i < l->len; i++) {
      voxgig_list_push(voxgig_as_list(out), voxgig_retain(l->items[i]));
    }
  } else if (data && !v_is_noval(data) && !v_is_null(data)) {
    voxgig_list_push(voxgig_as_list(out), voxgig_retain(data));
  }
  return out;
}

// Streaming operation. Runs `action` through the full pipeline and returns a
// List of the result items, so the `streaming` feature's incremental output,
// when that feature is active, is reachable from a generated entity (a
// normal op call materialises the whole result). This runtime is synchronous
// and C has no lazy iterators, so the returned value is a List cursor the
// caller walks (voxgig_as_list). `callopts` parameterises the call:
//   - inbound (download): the items/chunks the streaming feature produces when
//     active, else the materialised items;
//   - `ctrl` (pipeline control) threads pipeline options.
voxgig_value* obsidian_local_rest_stream(Entity* e, const char* action, voxgig_value* args,
                             voxgig_value* callopts, PNError** err) {
  obsidian_local_rest_entity* self = (obsidian_local_rest_entity*)e;
  *err = NULL;

  voxgig_value* stream_opts = voxgig_is_map(callopts) ? callopts : voxgig_new_map();

  // A copy: the caller's ctrl gains no key, and explain stays its own record.
  voxgig_value* ctrl = voxgig_new_map();
  voxgig_value* given = to_map(getp(stream_opts, "ctrl"));
  if (voxgig_is_map(given)) {
    voxgig_map* gm = voxgig_as_map(given);
    for (size_t i = 0; i < gm->len; i++) {
      setp(ctrl, gm->entries[i].key, voxgig_retain(gm->entries[i].value));
    }
  }
  setp(ctrl, "stream", v_share(stream_opts));

  voxgig_value* reqmatch = to_map(args);
  if (!voxgig_is_map(reqmatch)) reqmatch = voxgig_new_map();

  CtxSpec cs;
  memset(&cs, 0, sizeof(cs));
  cs.opname = action;
  cs.ctrl = ctrl;
  cs.mtch = self->mtch;
  cs.data = self->data;
  cs.reqmatch = reqmatch;
  Context* ctx = make_context_util(cs, obsidian_local_rest_ent_ctx(self));

  PNError* pe = NULL;

  feature_hook_util(ctx, "PrePoint");
  voxgig_value* point = make_point_util(ctx, &pe);
  if (pe) return obsidian_local_rest_stream_items(obsidian_local_rest_failed(ctx, pe, err), err);
  ctx_out_set_point_val(ctx, point);

  feature_hook_util(ctx, "PreSpec");
  Spec* spec = make_spec_util(ctx, &pe);
  if (pe) return obsidian_local_rest_stream_items(obsidian_local_rest_failed(ctx, pe, err), err);
  ctx->out_spec = spec;

  feature_hook_util(ctx, "PreRequest");
  Response* resp = make_request_util(ctx, &pe);
  if (pe) return obsidian_local_rest_stream_items(obsidian_local_rest_failed(ctx, pe, err), err);
  ctx->out_request = resp;

  feature_hook_util(ctx, "PreResponse");
  Response* resp2 = make_response_util(ctx, &pe);
  if (pe) return obsidian_local_rest_stream_items(obsidian_local_rest_failed(ctx, pe, err), err);
  ctx->out_response = resp2;

  feature_hook_util(ctx, "PreResult");
  SdkResult* result = make_result_util(ctx, &pe);
  if (pe) return obsidian_local_rest_stream_items(obsidian_local_rest_failed(ctx, pe, err), err);
  ctx->out_result = result;

  feature_hook_util(ctx, "PreDone");

  // Inbound: prefer the streaming feature's incremental producer; else fall
  // back to the materialised items so `stream` always yields.
  SdkResult* res = ctx->result;
  if (res && res->stream) {
    // done() does not run on this path, so its record is cleaned here.
    clean_explain_util(ctx);
    return res->stream(res->stream_ud);
  }

  return obsidian_local_rest_stream_items(done_util(ctx, err), err);
}

static const char* obsidian_local_rest_get_name(Entity* e) {
  return ((obsidian_local_rest_entity*)e)->name;
}

static Entity* obsidian_local_rest_make(Entity* e) {
  obsidian_local_rest_entity* self = (obsidian_local_rest_entity*)e;
  voxgig_value* opts = voxgig_new_map();
  if (voxgig_is_map(self->entopts)) {
    voxgig_map* m = voxgig_as_map(self->entopts);
    for (size_t i = 0; i < m->len; i++) {
      setp(opts, m->entries[i].key, voxgig_retain(m->entries[i].value));
    }
  }
  return obsidian_local_rest_entity_new(self->client, opts);
}

static voxgig_value* obsidian_local_rest_data(Entity* e, voxgig_value* args) {
  obsidian_local_rest_entity* self = (obsidian_local_rest_entity*)e;
  if (args && !v_is_noval(args) && !v_is_null(args)) {
    self->data = voxgig_clone(args);
    feature_hook_util(obsidian_local_rest_ent_ctx(self), "SetData");
  }
  feature_hook_util(obsidian_local_rest_ent_ctx(self), "GetData");
  return voxgig_clone(self->data);
}

static voxgig_value* obsidian_local_rest_matchv(Entity* e, voxgig_value* args) {
  obsidian_local_rest_entity* self = (obsidian_local_rest_entity*)e;
  if (args && !v_is_noval(args) && !v_is_null(args)) {
    voxgig_value* cloned = to_map(voxgig_clone(args));
    self->mtch = voxgig_is_map(cloned) ? cloned : voxgig_new_map();
    feature_hook_util(obsidian_local_rest_ent_ctx(self), "SetMatch");
  }
  feature_hook_util(obsidian_local_rest_ent_ctx(self), "GetMatch");
  return voxgig_clone(self->mtch);
}


static void obsidian_local_rest_load_postdone(obsidian_local_rest_entity* self, Context* ctx) {
  SdkResult* result = ctx->result;
  if (result) {
    voxgig_value* resmatch = result->resmatch;
    voxgig_value* resdata = result->resdata;
    if (voxgig_is_map(resmatch)) self->mtch = resmatch;
    if (!v_is_noval(resdata) && !v_is_null(resdata)) {
      voxgig_value* m = to_map(voxgig_clone(resdata));
      self->data = voxgig_is_map(m) ? m : voxgig_new_map();
    }
  }
}

static Entity* obsidian_local_rest_load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err) {
  obsidian_local_rest_entity* self = (obsidian_local_rest_entity*)e;
  CtxSpec cs;
  memset(&cs, 0, sizeof(cs));
  cs.opname = "load";
  cs.ctrl = ctrl;
  cs.mtch = self->mtch;
  cs.data = self->data;
  cs.reqmatch = reqmatch;
  Context* ctx = make_context_util(cs, obsidian_local_rest_ent_ctx(self));
  obsidian_local_rest_run_op(self, ctx, obsidian_local_rest_load_postdone, err);
  if (*err) return NULL;

  // The operation resolves to THIS entity: run_op has just absorbed the
  // result into it, and the caller reaches the record through vt->data.

  return e;
}


static Entity** obsidian_local_rest_list(Entity* e, voxgig_value* reqarg, voxgig_value* ctrl, PNError** err) {
  (void)e; (void)reqarg; (void)ctrl;
  *err = unsupported_op("list", "obsidian_local_rest");
  return NULL;
}

static Entity* obsidian_local_rest_create(Entity* e, voxgig_value* reqarg, voxgig_value* ctrl, PNError** err) {
  (void)e; (void)reqarg; (void)ctrl;
  *err = unsupported_op("create", "obsidian_local_rest");
  return NULL;
}

static Entity* obsidian_local_rest_update(Entity* e, voxgig_value* reqarg, voxgig_value* ctrl, PNError** err) {
  (void)e; (void)reqarg; (void)ctrl;
  *err = unsupported_op("update", "obsidian_local_rest");
  return NULL;
}

static Entity* obsidian_local_rest_patch(Entity* e, voxgig_value* reqarg, voxgig_value* ctrl, PNError** err) {
  (void)e; (void)reqarg; (void)ctrl;
  *err = unsupported_op("patch", "obsidian_local_rest");
  return NULL;
}

static Entity* obsidian_local_rest_remove(Entity* e, voxgig_value* reqarg, voxgig_value* ctrl, PNError** err) {
  (void)e; (void)reqarg; (void)ctrl;
  *err = unsupported_op("remove", "obsidian_local_rest");
  return NULL;
}

// A remove resolves to the entity, marked deleted. The instance KEEPS the
// data it held - a caller can still read what was deleted - but it is no
// longer a live record.
static void obsidian_local_rest_mark_deleted(Entity* e) {
  ((obsidian_local_rest_entity*)e)->deleted = true;
}

static bool obsidian_local_rest_deleted(Entity* e) {
  return ((obsidian_local_rest_entity*)e)->deleted;
}

static const EntityVT obsidian_local_rest_VT = {
  obsidian_local_rest_get_name,
  obsidian_local_rest_make,
  obsidian_local_rest_data,
  obsidian_local_rest_matchv,
  obsidian_local_rest_mark_deleted,
  obsidian_local_rest_deleted,
  obsidian_local_rest_load,
  obsidian_local_rest_list,
  obsidian_local_rest_create,
  obsidian_local_rest_update,
  obsidian_local_rest_patch,
  obsidian_local_rest_remove,
};
