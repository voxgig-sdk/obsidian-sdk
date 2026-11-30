// Typed models for the Obsidian SDK.
//
// GENERATED from the API model: main.kit.entity.<e>.fields{} and per-op
// params (op.<name>.points[].g.params[]). Field/param types are mapped
// from the canonical type sentinels. Do not edit by hand.
//
// These are DOCUMENTARY: the SDK runtime is dynamic (ops take/return
// `voxgig_value*`), so nothing consumes these structs yet — they mirror the
// entity/op shapes for reference and IDE support. This header is standalone
// and is not #included by any generated .c.

#ifndef OBSIDIAN_ENTITY_TYPES_H
#define OBSIDIAN_ENTITY_TYPES_H

#include "sdk.h"

// Active is the typed data model for the active entity.
typedef struct {
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  char*ifmatch;  // optional
  char*operation;
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;
  char*targettype;
  voxgig_value*value;  // optional
  int64_t within;  // optional
} Active;

// ActiveLoadMatch is the typed request payload for Active.load.
typedef struct {
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  char*ifmatch;  // optional
  char*operation;  // optional
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;  // optional
  char*targettype;  // optional
  voxgig_value*value;  // optional
  int64_t within;  // optional
} ActiveLoadMatch;

// ActiveCreateData is the typed request payload for Active.create.
typedef struct {
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  char*ifmatch;  // optional
  char*operation;
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;
  char*targettype;
  voxgig_value*value;  // optional
  int64_t within;  // optional
} ActiveCreateData;

// ActiveUpdateData is the typed request payload for Active.update.
typedef struct {
  char _unused;  // placeholder: no modelled members
} ActiveUpdateData;

// ActivePatchData is the typed request payload for Active.patch.
typedef struct {
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  char*ifmatch;  // optional
  char*operation;  // optional
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;  // optional
  char*targettype;  // optional
  voxgig_value*value;  // optional
  int64_t within;  // optional
} ActivePatchData;

// ActiveRemoveMatch is the typed request payload for Active.remove.
typedef struct {
  char*permanent;  // optional
} ActiveRemoveMatch;

// Command is the typed data model for the command entity.
typedef struct {
  char*id;  // optional
  char*name;  // optional
} Command;

// CommandListMatch is the typed request payload for Command.list.
typedef struct {
  char*id;  // optional
  char*name;  // optional
} CommandListMatch;

// CommandCreateData is the typed request payload for Command.create.
typedef struct {
  char*id;
  char*name;  // optional
} CommandCreateData;

// Mcp is the typed data model for the mcp entity.
typedef struct {
  char*id;  // optional
  char*jsonrpc;
  char*method;
  voxgig_value*params;  // optional
} Mcp;

// McpLoadMatch is the typed request payload for Mcp.load.
typedef struct {
  char*id;  // optional
  char*jsonrpc;  // optional
  char*method;  // optional
  voxgig_value*params;  // optional
} McpLoadMatch;

// McpCreateData is the typed request payload for Mcp.create.
typedef struct {
  char*id;  // optional
  char*jsonrpc;
  char*method;
  voxgig_value*params;  // optional
} McpCreateData;

// ObsidianLocalRest is the typed data model for the obsidian_local_rest entity.
typedef struct {
  char _unused;  // placeholder: no modelled members
} ObsidianLocalRest;

// ObsidianLocalRestLoadMatch is the typed request payload for ObsidianLocalRest.load.
typedef struct {
  char _unused;  // placeholder: no modelled members
} ObsidianLocalRestLoadMatch;

// Open is the typed data model for the open entity.
typedef struct {
  char*id;  // optional
} Open;

// OpenCreateData is the typed request payload for Open.create.
typedef struct {
  char*id;
  bool new_leaf;  // optional
} OpenCreateData;

// Openapi is the typed data model for the openapi entity.
typedef struct {
  char _unused;  // placeholder: no modelled members
} Openapi;

// OpenapiLoadMatch is the typed request payload for Openapi.load.
typedef struct {
  char _unused;  // placeholder: no modelled members
} OpenapiLoadMatch;

// Search is the typed data model for the search entity.
typedef struct {
  char*filename;
  voxgig_value*result;
} Search;

// SearchListMatch is the typed request payload for Search.list.
typedef struct {
  char*filename;  // optional
  voxgig_value*result;  // optional
} SearchListMatch;

// SearchCreateData is the typed request payload for Search.create.
typedef struct {
  double context_length;  // optional
  char*query;
  char*filename;
  voxgig_value*result;
} SearchCreateData;

// System is the typed data model for the system entity.
typedef struct {
  bool authenticated;  // optional
  char*ok;  // optional
  char*service;  // optional
  voxgig_value*versions;  // optional
} System;

// SystemLoadMatch is the typed request payload for System.load.
typedef struct {
  bool authenticated;  // optional
  char*ok;  // optional
  char*service;  // optional
  voxgig_value*versions;  // optional
} SystemLoadMatch;

// Tag is the typed data model for the tag entity.
typedef struct {
  double count;  // optional
  char*name;  // optional
} Tag;

// TagListMatch is the typed request payload for Tag.list.
typedef struct {
  double count;  // optional
  char*name;  // optional
} TagListMatch;

// Vault is the typed data model for the vault entity.
typedef struct {
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  voxgig_value*files;  // optional
  char*id;  // optional
  char*ifmatch;  // optional
  char*operation;
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;
  char*targettype;
  voxgig_value*value;  // optional
  int64_t within;  // optional
} Vault;

// VaultLoadMatch is the typed request payload for Vault.load.
typedef struct {
  char*id;
} VaultLoadMatch;

// VaultListMatch is the typed request payload for Vault.list.
typedef struct {
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  voxgig_value*files;  // optional
  char*id;  // optional
  char*ifmatch;  // optional
  char*operation;  // optional
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;  // optional
  char*targettype;  // optional
  voxgig_value*value;  // optional
  int64_t within;  // optional
} VaultListMatch;

// VaultCreateData is the typed request payload for Vault.create.
typedef struct {
  char*id;
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  voxgig_value*files;  // optional
  char*ifmatch;  // optional
  char*operation;
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;
  char*targettype;
  voxgig_value*value;  // optional
  int64_t within;  // optional
} VaultCreateData;

// VaultUpdateData is the typed request payload for Vault.update.
typedef struct {
  char*id;
} VaultUpdateData;

// VaultPatchData is the typed request payload for Vault.patch.
typedef struct {
  char*id;
  char*content;  // optional
  bool createtargetifmissing;  // optional
  voxgig_value*destination;  // optional
  char*ifmatch;  // optional
  char*operation;  // optional
  bool rejectifcontentpreexists;  // optional
  char*scope;  // optional
  voxgig_value*target;  // optional
  char*targettype;  // optional
  voxgig_value*value;  // optional
  int64_t within;  // optional
} VaultPatchData;

// VaultRemoveMatch is the typed request payload for Vault.remove.
typedef struct {
  char*id;
  char*permanent;  // optional
} VaultRemoveMatch;

#endif // OBSIDIAN_ENTITY_TYPES_H
