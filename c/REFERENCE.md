# Obsidian C SDK Reference

Complete API reference for the Obsidian C SDK.


## ObsidianSDK

### Constructor

```c
#include "core/api.h"

PNError* err = NULL;
ObsidianSDK* client = obsidian_sdk_new(options, &err);
```

Create a new SDK client instance. `options` is a `voxgig_value*` map
(`NULL` for none).

**Parameters (`options` map keys):**

| Key | Value type | Description |
| --- | --- | --- |
| `server` | `map` | Values for the server-URL variables: `host` (default `127.0.0.1`), `port` (default `27124`). The API base URL is a template over them. |
| `apikey` | `string` | API key for authentication. |
| `base` | `string` | Base URL of the API server. |
| `prefix` | `string` | URL path prefix prepended to all requests. |
| `suffix` | `string` | URL path suffix appended to all requests. |
| `headers` | `map` | Headers sent with every request. |
| `feature` | `map` | Feature activation flags. |
| `system` | `map` | System overrides, such as a custom fetch function. |
| `tls` | `map` | Trust for the transport's TLS: `fingerprint`, the server certificate's SHA-256, bare or colon-paired, or `ca`, a PEM trusted as the authority. Verification stays on. |


### Test Constructor

#### `ObsidianSDK* test_sdk(voxgig_value* testopts, voxgig_value* sdkopts)`

Create a test client with mock features active. Both arguments may be
`NULL`.

```c
ObsidianSDK* client = test_sdk(NULL, NULL);
```


### Entity Accessors

#### `Entity* obsidian_active(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Active` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_command(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Command` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_mcp(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Mcp` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_obsidian_local_rest(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `ObsidianLocalRest` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_open(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Open` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_openapi(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Openapi` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_search(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Search` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_system(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `System` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_tag(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Tag` entity instance. Pass `NULL` for no initial
options.

#### `Entity* obsidian_vault(ObsidianSDK* client, voxgig_value* entopts)`

Create a new `Vault` entity instance. Pass `NULL` for no initial
options.

#### `voxgig_value* sdk_direct(ObsidianSDK* client, voxgig_value* fetchargs, PNError** err)`

Make a direct HTTP request to any API endpoint. Returns a result map with
`ok`, `status`, `headers`, and `data` (or `err` on failure). This escape
hatch never sets `*err` for a non-2xx response — branch on
`getp(result, "ok")`.

**Parameters (`fetchargs` map keys):**

| Key | Value type | Description |
| --- | --- | --- |
| `path` | `string` | URL path with optional `{param}` placeholders. |
| `method` | `string` | HTTP method (default: `"GET"`). |
| `params` | `map` | Path parameter values. |
| `query` | `map` | Query string parameters. |
| `headers` | `map` | Request headers (merged with defaults). |
| `body` | `any` | Request body (maps are JSON-serialized). |

#### `voxgig_value* sdk_prepare(ObsidianSDK* client, voxgig_value* fetchargs, PNError** err)`

Prepare a fetch definition without sending. Returns the fetchdef and sets
`*err` on failure.


---

## Active

```c
Entity* active = obsidian_active(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `content` | `char*` | No | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `bool` | No | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `voxgig_value* (map)` | No | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `ifMatch` | `char*` | No | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `char*` | Yes | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `bool` | No | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `char*` | No | Which part of the target the operation acts on (default `content`). |
| `target` | `voxgig_value*` | Yes | The node to edit. |
| `targetType` | `char*` | Yes | The kind of node to edit. |
| `value` | `voxgig_value*` | No | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `int64_t` | No | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

### Operations

#### `Entity* vt->load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Load a single entity matching the given criteria. Returns the entity, whose record `vt->data` reads, or `NULL` with `*err` set on failure.

```c
Entity* active = obsidian_active(client, NULL);
Entity* result = active->vt->load(active, NULL, NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

#### `Entity* vt->create(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Create a new entity with the given data. Returns the created entity, or `NULL` with `*err` set on failure.

```c
Entity* active = obsidian_active(client, NULL);
Entity* result = active->vt->create(active, cmap(3,
    "operation", v_str("example_operation"),  // char*
    "target", v_str("example_target"),  // voxgig_value*
    "targetType", v_str("example_targetType"))  // char*
, NULL, &err);
```

Sends its body unencoded, as `text/markdown`: pass it as `$body`, a string value holding the bytes, such as `voxgig_new_string_n`.

#### `Entity* vt->update(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Update an existing entity. Returns the updated entity, or `NULL` with `*err` set on failure.

```c
Entity* active = obsidian_active(client, NULL);
Entity* result = active->vt->update(active, NULL, NULL, &err);
```

#### `Entity* vt->patch(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Change part of an existing entity: only the fields given are sent. Returns the patched entity, or `NULL` with `*err` set on failure.

```c
Entity* active = obsidian_active(client, NULL);
Entity* result = active->vt->patch(active, NULL, NULL, &err);
```

#### `Entity* vt->remove(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Remove the entity matching the given criteria. Returns the entity, marked as deleted, or `NULL` with `*err` set on failure.

```c
Entity* active = obsidian_active(client, NULL);
Entity* result = active->vt->remove(active, NULL, NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Active` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Command

```c
Entity* command = obsidian_command(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `char*` | No |  |
| `name` | `char*` | No |  |

### Operations

#### `Entity** vt->list(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

List entities matching the given criteria. The match is optional — pass `NULL` to list all records. Returns a `NULL`-terminated array of entities, one per record, or `NULL` with `*err` set on failure.

```c
Entity* command = obsidian_command(client, NULL);
Entity** results = command->vt->list(command, NULL, NULL, &err);
for (size_t i = 0; results && results[i]; i++) {
    printf("%s\n", voxgig_to_json(results[i]->vt->data(results[i], NULL)));
}
```

#### `Entity* vt->create(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Create a new entity with the given data. Returns the created entity, or `NULL` with `*err` set on failure.

```c
Entity* command = obsidian_command(client, NULL);
Entity* result = command->vt->create(command, cmap(1,
    "id", v_str("example_id"))  // char*
, NULL, &err);
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Command` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Mcp

```c
Entity* mcp = obsidian_mcp(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `char*` | No | Request identifier. |
| `jsonrpc` | `char*` | Yes | JSON-RPC version. |
| `method` | `char*` | Yes | MCP method to invoke. |
| `params` | `voxgig_value* (map)` | No | Method-specific parameters. |

### Operations

#### `Entity* vt->load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Load a single entity matching the given criteria. Returns the entity, whose record `vt->data` reads, or `NULL` with `*err` set on failure.

```c
Entity* mcp = obsidian_mcp(client, NULL);
Entity* result = mcp->vt->load(mcp, cmap(1, "id", v_str("mcp_id")), NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

#### `Entity* vt->create(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Create a new entity with the given data. Returns the created entity, or `NULL` with `*err` set on failure.

```c
Entity* mcp = obsidian_mcp(client, NULL);
Entity* result = mcp->vt->create(mcp, cmap(2,
    "jsonrpc", v_str("example_jsonrpc"),  // char*
    "method", v_str("example_method"))  // char*
, NULL, &err);
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Mcp` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## ObsidianLocalRest

```c
Entity* obsidian_local_rest = obsidian_obsidian_local_rest(client, NULL);
```

### Operations

#### `Entity* vt->load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Load a single entity matching the given criteria. Returns the entity, whose record `vt->data` reads, or `NULL` with `*err` set on failure.

```c
Entity* obsidian_local_rest = obsidian_obsidian_local_rest(client, NULL);
Entity* result = obsidian_local_rest->vt->load(obsidian_local_rest, NULL, NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `ObsidianLocalRest` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Open

```c
Entity* open = obsidian_open(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `char*` | No |  |

### Operations

#### `Entity* vt->create(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Create a new entity with the given data. Returns the created entity, or `NULL` with `*err` set on failure.

```c
Entity* open = obsidian_open(client, NULL);
Entity* result = open->vt->create(open, cmap(1,
    "id", v_str("example_id"))  // char*
, NULL, &err);
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Open` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Openapi

```c
Entity* openapi = obsidian_openapi(client, NULL);
```

### Operations

#### `Entity* vt->load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Load a single entity matching the given criteria. Returns the entity, whose record `vt->data` reads, or `NULL` with `*err` set on failure.

```c
Entity* openapi = obsidian_openapi(client, NULL);
Entity* result = openapi->vt->load(openapi, NULL, NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Openapi` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Search

```c
Entity* search = obsidian_search(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `filename` | `char*` | Yes | Path to the matching file |
| `result` | `voxgig_value*` | Yes |  |

### Operations

#### `Entity** vt->list(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

List entities matching the given criteria. The match is optional — pass `NULL` to list all records. Returns a `NULL`-terminated array of entities, one per record, or `NULL` with `*err` set on failure.

```c
Entity* search = obsidian_search(client, NULL);
Entity** results = search->vt->list(search, NULL, NULL, &err);
for (size_t i = 0; results && results[i]; i++) {
    printf("%s\n", voxgig_to_json(results[i]->vt->data(results[i], NULL)));
}
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Search` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## System

```c
Entity* system = obsidian_system(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `authenticated` | `bool` | No | Is your current request authenticated? |
| `ok` | `char*` | No | 'OK' |
| `service` | `char*` | No | 'Obsidian Local REST API' |
| `versions` | `voxgig_value* (map)` | No |  |

### Operations

#### `Entity* vt->load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Load a single entity matching the given criteria. Returns the entity, whose record `vt->data` reads, or `NULL` with `*err` set on failure.

```c
Entity* system = obsidian_system(client, NULL);
Entity* result = system->vt->load(system, NULL, NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `System` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Tag

```c
Entity* tag = obsidian_tag(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `count` | `double` | No | Number of times this tag is used across the vault. |
| `name` | `char*` | No | Tag name without the leading `#`. |

### Operations

#### `Entity** vt->list(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

List entities matching the given criteria. The match is optional — pass `NULL` to list all records. Returns a `NULL`-terminated array of entities, one per record, or `NULL` with `*err` set on failure.

```c
Entity* tag = obsidian_tag(client, NULL);
Entity** results = tag->vt->list(tag, NULL, NULL, &err);
for (size_t i = 0; results && results[i]; i++) {
    printf("%s\n", voxgig_to_json(results[i]->vt->data(results[i], NULL)));
}
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Tag` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Vault

```c
Entity* vault = obsidian_vault(client, NULL);
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `content` | `char*` | No | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `bool` | No | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `voxgig_value* (map)` | No | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `files` | `voxgig_value* (list)` | No |  |
| `id` | `char*` | No |  |
| `ifMatch` | `char*` | No | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `char*` | Yes | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `bool` | No | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `char*` | No | Which part of the target the operation acts on (default `content`). |
| `target` | `voxgig_value*` | Yes | The node to edit. |
| `targetType` | `char*` | Yes | The kind of node to edit. |
| `value` | `voxgig_value*` | No | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `int64_t` | No | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

### Operations

#### `Entity** vt->list(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

List entities matching the given criteria. The match is optional — pass `NULL` to list all records. Returns a `NULL`-terminated array of entities, one per record, or `NULL` with `*err` set on failure.

```c
Entity* vault = obsidian_vault(client, NULL);
Entity** results = vault->vt->list(vault, NULL, NULL, &err);
for (size_t i = 0; results && results[i]; i++) {
    printf("%s\n", voxgig_to_json(results[i]->vt->data(results[i], NULL)));
}
```

#### `Entity* vt->load(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Load a single entity matching the given criteria. Returns the entity, whose record `vt->data` reads, or `NULL` with `*err` set on failure.

```c
Entity* vault = obsidian_vault(client, NULL);
Entity* result = vault->vt->load(vault, cmap(1, "id", v_str("vault_id")), NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

#### `Entity* vt->create(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Create a new entity with the given data. Returns the created entity, or `NULL` with `*err` set on failure.

```c
Entity* vault = obsidian_vault(client, NULL);
Entity* result = vault->vt->create(vault, cmap(4,
    "id", v_str("example_id"),  // char*
    "operation", v_str("example_operation"),  // char*
    "target", v_str("example_target"),  // voxgig_value*
    "targetType", v_str("example_targetType"))  // char*
, NULL, &err);
```

Sends its body unencoded, as `text/markdown`: pass it as `$body`, a string value holding the bytes, such as `voxgig_new_string_n`.

#### `Entity* vt->update(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Update an existing entity. The data must include the entity `id`. Returns the updated entity, or `NULL` with `*err` set on failure.

```c
Entity* vault = obsidian_vault(client, NULL);
Entity* result = vault->vt->update(vault, cmap(1, "id", v_str("vault_id")), NULL, &err);
```

#### `Entity* vt->patch(Entity* e, voxgig_value* reqdata, voxgig_value* ctrl, PNError** err)`

Change part of an existing entity: only the fields given are sent. The data must include the entity `id`. Returns the patched entity, or `NULL` with `*err` set on failure.

```c
Entity* vault = obsidian_vault(client, NULL);
Entity* result = vault->vt->patch(vault, cmap(1, "id", v_str("vault_id")), NULL, &err);
```

#### `Entity* vt->remove(Entity* e, voxgig_value* reqmatch, voxgig_value* ctrl, PNError** err)`

Remove the entity matching the given criteria. Returns the entity, marked as deleted, or `NULL` with `*err` set on failure.

```c
Entity* vault = obsidian_vault(client, NULL);
Entity* result = vault->vt->remove(vault, cmap(1, "id", v_str("vault_id")), NULL, &err);
if (result) {
    printf("%s\n", voxgig_to_json(result->vt->data(result, NULL)));
}
```

### Common Methods

#### `voxgig_value* vt->data(Entity* e, voxgig_value* args)`

Get the entity data. Pass a map to set it.

#### `voxgig_value* vt->matchv(Entity* e, voxgig_value* args)`

Get the entity match criteria. Pass a map to set it.

#### `Entity* vt->make(Entity* e)`

Create a new `Vault` entity instance with the same options.

#### `const char* vt->get_name(Entity* e)`

Return the entity name.


---

## Features

| Feature | Version | Description |
| --- | --- | --- |
| `debug` | 0.0.1 | Debug capture |
| `idempotency` | 0.0.1 | Idempotency |
| `metrics` | 0.0.1 | Metrics |
| `paging` | 0.0.1 | Paging |
| `ratelimit` | 0.0.1 | Rate limiting |
| `retry` | 0.0.1 | Retry |
| `station` | 0.0.1 | Station control surface binding for outbound integrations |
| `test` | 0.0.1 | Test transport |
| `timeout` | 0.0.1 | Timeout |


Features are activated via the `feature` option:

```c
PNError* err = NULL;
ObsidianSDK* client = obsidian_sdk_new(cmap(1,
    "feature", cmap(9,
        "debug", cmap(1, "active", v_bool(true)),
        "idempotency", cmap(1, "active", v_bool(true)),
        "metrics", cmap(1, "active", v_bool(true)),
        "paging", cmap(1, "active", v_bool(true)),
        "ratelimit", cmap(1, "active", v_bool(true)),
        "retry", cmap(1, "active", v_bool(true)),
        "station", cmap(1, "active", v_bool(true)),
        "test", cmap(1, "active", v_bool(true)),
        "timeout", cmap(1, "active", v_bool(true)))
), &err);
```


### Configuring features

Each feature is inactive until switched on, and an SDK with no feature
configured does no feature work at all.
Every option below keeps its default unless you name it.

The array form of `feature` is significant: several features wrap the
transport, and the order you list them in is the order they nest.

#### Ordering

`ratelimit`, `retry`, `station`, `timeout` wrap the transport. Each
wraps whatever is already installed, so **activation order is nesting order**:
a feature activated later sits OUTSIDE one activated earlier, and sees the call
first.

That decides behaviour, not just sequence: a feature that short-circuits the
call stops every feature nested inside it from
ever seeing that call.

`debug`, `idempotency`, `metrics`, `paging` attach to pipeline hooks
rather than the transport, so their order does not affect what they observe.

#### `debug`

Debug capture.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |
| `max` | `100` |
| `redact` | `['authorization', 'cookie', 'set-cookie', 'api-key', 'apikey', 'x-api-key', 'idempotency-key']` |

| Option | Type |
|---|---|
| `now` | function |
| `onEntry` | function |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.debug.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Attaches to pipeline hooks, not the transport, so activation order does
  not change what it observes.
- Inactive by default: leaving it out costs nothing at runtime.

#### `idempotency`

Idempotency.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |
| `header` | `'Idempotency-Key'` |
| `methods` | `['POST', 'PUT', 'PATCH', 'DELETE']` |
| `ops` | `['create', 'update', 'remove']` |

| Option | Type |
|---|---|
| `keygen` | function |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.idempotency.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Attaches to pipeline hooks, not the transport, so activation order does
  not change what it observes.
- Inactive by default: leaving it out costs nothing at runtime.

#### `metrics`

Metrics.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |

| Option | Type |
|---|---|
| `now` | function |
| `sink` | function |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.metrics.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Attaches to pipeline hooks, not the transport, so activation order does
  not change what it observes.
- Inactive by default: leaving it out costs nothing at runtime.

#### `paging`

Paging.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |
| `afterVar` | `'after'` |
| `cursorParam` | `'cursor'` |
| `firstVar` | `'first'` |
| `limitParam` | `'limit'` |
| `next` | `'auto'` |
| `pageParam` | `'page'` |
| `startPage` | `1` |

| Option | Type |
|---|---|
| `limit` | number |
| `ops` | list |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.paging.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Attaches to pipeline hooks, not the transport, so activation order does
  not change what it observes.
- Inactive by default: leaving it out costs nothing at runtime.

#### `ratelimit`

Rate limiting.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |
| `rate` | `5` |

| Option | Type |
|---|---|
| `burst` | number |
| `now` | function |
| `sleep` | function |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.ratelimit.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Wraps the transport: its place in the activation order decides what it
  sees. See [Ordering](#ordering) above.
- Inactive by default: leaving it out costs nothing at runtime.

#### `retry`

Retry.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |
| `factor` | `2` |
| `maxDelay` | `2000` |
| `minDelay` | `50` |
| `retries` | `2` |
| `statuses` | `[408, 425, 429, 500, 502, 503, 504]` |

| Option | Type |
|---|---|
| `jitter` | boolean |
| `sleep` | function |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.retry.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Wraps the transport: its place in the activation order decides what it
  sees. See [Ordering](#ordering) above.
- Inactive by default: leaving it out costs nothing at runtime.

#### `station`

Station control surface binding for outbound integrations.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |
| `capture` | `'meta'` |
| `fromEnv` | `true` |
| `instance` | `''` |
| `profile` | `''` |
| `register` | `true` |
| `secret` | `''` |
| `url` | `''` |

| Option | Type |
|---|---|
| `as` | string |
| `calleropts` | map |
| `station` | any |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.station.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Wraps the transport: its place in the activation order decides what it
  sees. See [Ordering](#ordering) above.
- Also attaches to pipeline hooks.
- Inactive by default: leaving it out costs nothing at runtime.

#### `test`

Test transport.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |

| Option | Type |
|---|---|
| `entity` | map |
| `net` | map |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.test.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Installs the BASE transport that the wrapping features wrap, so it must be
  activated before them.
- Also attaches to pipeline hooks.
- Inactive by default: leaving it out costs nothing at runtime.

#### `timeout`

Timeout.

**Configuration**

| Option | Default |
|---|---|
| `active` | `false` |
| `ms` | `30000` |

| Option | Type |
|---|---|
| `clearTimer` | function |
| `now` | function |
| `setTimer` | function |

These take no default: the feature behaves one way when you supply them and
another when you do not.

**Usage**

Set `feature.timeout.active` to true in the client options, and override any option above in the same entry. Every option keeps
its default unless you name it.

**Considerations**

- Wraps the transport: its place in the activation order decides what it
  sees. See [Ordering](#ordering) above.
- Inactive by default: leaving it out costs nothing at runtime.

