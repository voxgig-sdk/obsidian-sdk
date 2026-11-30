# Obsidian C SDK



The C SDK for the Obsidian API — an entity-oriented client following idiomatic C conventions (explicit structs, function-pointer vtables, and a trailing `PNError**` out-param for errors).

The SDK exposes the API as semantic **Entities** — for example `obsidian_active(client, NULL)` — each
carrying a small, uniform set of operations (`list`, `load`, `create`, `update`, `patch`, `remove`) instead of raw URL
paths and query strings. You work with named resources and verbs, which
keeps the cognitive load low.

> Other languages, the CLI, and MCP server live alongside this one — see
> the [top-level README](../README.md).


## Install
C has no central package registry — a release is the git tag
(`c/vX.Y.Z`, see [Tags](https://github.com/voxgig-sdk/obsidian-sdk/tags)). Build from a
source checkout with the bundled `Makefile`; the voxgig struct library is
vendored under `utility/struct`, so there are no external dependencies to
fetch:

```bash
cd c && make          # builds libsdk.a
cd c && make test     # builds + runs the test binaries
```

Link your program against `libsdk.a` and the libraries `make -s ldlibs`
prints, and include `core/api.h`:

```bash
cc -I c/core -I c/utility/struct \
   myapp.c c/libsdk.a $(make -s -C c ldlibs) -o myapp
```

Every global name in `libsdk.a` carries this SDK's prefix
(`obsidian_sdk_prepare`, `obsidian_cmap`, ...), so one program can link several
generated SDKs. `make` maps each short name to its prefixed one in
`c/core/prefix.h`, which the SDK is compiled with, and each name its
headers declare in `c/core/prefix_api.h`, which `core/api.h` includes,
so your code keeps the short names and the SDK's private names never rename
your own. Include `core/api.h` before any other SDK header, and give each SDK
a source file of its own: the headers of two SDKs declare the same type names.


### On Windows

The Makefile's `all`, `build`, `check-tls`, `clean`, and `test` recipes run Unix shell commands: on Windows, run
them from Git Bash or WSL. Its other recipes call the toolchain
directly and run from any shell, and each one names the command it runs.

## Set up with a coding agent

To add this SDK to a project with a coding agent, paste this prompt into
the agent in that project:

```text
Add the Local REST API for Obsidian SDK for C to this project.
Install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. Its test client is `test_sdk(NULL, NULL)`.
Write one test that builds the test client, which answers from an
in-memory mock with no network or credentials, calls one entity
operation and checks the result. Entity operations return the entity,
not plain data. Run the test until it passes.
Then show me how to build the live client with my API key.
```


## Tutorial: your first API call

This tutorial walks through creating a client and loading a specific record.

### 1. Create a client

```c
#include <stdio.h>
#include <stdlib.h>
#include "core/api.h"

PNError* err = NULL;
ObsidianSDK* client = obsidian_sdk_new(cmap(1,
    "apikey", v_str(getenv("OBSIDIAN_APIKEY"))), &err);
if (NULL == client) {
    fprintf(stderr, "%s\n", err->msg);
    exit(1);
}
```

### 2. Load an active

`load()` returns the entity and sets `*err` on failure; `vt->data` reads
its record.

```c
Entity* active = obsidian_active(client, NULL);
Entity* loaded = active->vt->load(active, NULL, NULL, &err);
if (err) {
    fprintf(stderr, "load failed: %s\n", err->msg);
} else {
    printf("%s\n", voxgig_to_json(loaded->vt->data(loaded, NULL)));
}
```

### 3. Create, update, patch, and remove

```c
// Create — returns the created entity, or NULL with *err set
Entity* created = active->vt->create(active, cmap(3, "operation", v_str("example_operation"), "target", v_str("example_target"), "targetType", v_str("example_targetType")), NULL, &err);

// Update
active->vt->update(active, NULL, NULL, &err);

// Patch — sends only the fields given
active->vt->patch(active, cmap(2, "content", v_str("example_content"), "createTargetIfMissing", v_bool(true)), NULL, &err);

// Remove
active->vt->remove(active, NULL, NULL, &err);
```


## Use with Station

This SDK ships as a [voxgig/station](https://github.com/voxgig/station)
plugin: bind it to a local `Station` and outbound configuration,
credentials, and observability move to one place. The feature is
present but **off by default** — nothing changes until you bind.

### Declarative: `station.json` + `station.sdk()`

Declare an instance in `station.json` at the repo root (committable —
names and stores, never values):

```json
{ "station": 1,
  "profiles": { "default": {
    "sdk": { "obsidian": { } } } } }
```

Then get the client where you need it:

1. `station = Station.open()` — reads and validates `station.json`;
   constructs nothing.
2. `client = station.sdk('obsidian')` — built on first ask and cached,
   so the same name returns the same client.

Loading this package does not register it with the station
library, so register the factory once at startup —
`Station.provide('obsidian', ...)`, one line — and every other line of
configuration stays in `station.json`.

A second instance of the same API is one more key — `"obsidian$test"`
beside `"obsidian"` — and `station.sdk('obsidian$test')` returns it.
SDK features are configured in the same file too: fleet-wide, per api,
or per instance. `station.check()` resolves and constructs every
active instance without sending a request — run it in CI.

### The secret name derives from the instance

The credential comes from [sekreto](https://github.com/voxgig/sekreto)
under a name derived from the **instance** name — the instance token
lowercased, plus `.apikey`. The untagged instance `obsidian` derives
`obsidian.apikey` — by default the `OBSIDIAN_APIKEY` environment
variable this README already documents, unchanged. A tagged instance
derives its own: `obsidian$test` → `obsidian_test.apikey` →
`OBSIDIAN_TEST_APIKEY` — each instance is a separate credentialed use
of the API, and its env var is derivable from the name you chose. To
pin a name instead, set `secret` on the instance block, or at the
api level for several instances sharing one key. Point a profile at a
vault later and application code does not change; sekreto's own
documentation covers the stores. The key stays out of `options()` and
`prepare()` output; `station.tap(...)` shows live traffic.

### Imperative: inverted binding — the retrofit path

Bind through the constructor this SDK already has (inverted
binding): open a station, then construct with station-built options —
`station.options()` merges the handle, the activation entry, and the
correct feature order into the plain options the constructor accepts.

With no `station.json` at all this runs solo with everything
defaulted — the two-line form is how an existing application starts.

Station failures surface through this SDK's own error path
(`err.code`, `station_*`); the codes are catalogued in
[station error codes](https://github.com/voxgig/sdkgen/blob/main/docs/reference/station-errors.md).

## Error handling

Entity operations set `*err` on failure, so check `err` after each call:

```c
Entity* search = obsidian_search(client, NULL);
PNError* err = NULL;
Entity** search_list = search->vt->list(search, NULL, NULL, &err);
if (err) {
    fprintf(stderr, "list failed: %s\n", err->msg);
} else {
    for (size_t i = 0; search_list[i]; i++) {
        printf("%s\n", voxgig_to_json(search_list[i]->vt->data(search_list[i], NULL)));
    }
}
```

`sdk_direct()` does **not** set `*err` for an error response — it
returns the result map. Branch on `ok`; on failure `status` holds the HTTP
status (for error responses) and `err` holds a transport error:

```c
PNError* err = NULL;
voxgig_value* result = sdk_direct(client, cmap(3,
    "path", v_str("/commands/{commandId}/"),
    "method", v_str("POST"),
    "params", cmap(1, "commandId", v_str("example_id"))), &err);

if (!voxgig_as_bool(getp(result, "ok"))) {
    fprintf(stderr, "request failed: %lld %s\n",
        (long long)to_int(getp(result, "status")), voxgig_to_json(getp(result, "err")));
}
```


## How-to guides

### Make a direct HTTP request

For endpoints not covered by entity operations:

```c
PNError* err = NULL;
voxgig_value* result = sdk_direct(client, cmap(3,
    "path", v_str("/commands/{commandId}/"),
    "method", v_str("POST"),
    "params", cmap(1, "commandId", v_str("example"))), &err);

if (voxgig_as_bool(getp(result, "ok"))) {
    printf("%lld\n", (long long)to_int(getp(result, "status")));  // 200
    printf("%s\n", voxgig_to_json(getp(result, "data")));         // response body
} else {
    // A non-2xx response carries status + data (the error body); a
    // transport-level failure carries err instead. Only one is present.
    printf("%s\n", voxgig_to_json(getp(result, "err")));
}
```

`sdk_direct()` never sets `*err` for a non-2xx response — it always returns
a result map you branch on via `getp(result, "ok")`.

### Prepare a request without sending it

```c
PNError* err = NULL;
voxgig_value* fetchdef = sdk_prepare(client, cmap(3,
    "path", v_str("/commands/{commandId}/"),
    "method", v_str("POST"),
    "params", cmap(1, "commandId", v_str("example"))), &err);

printf("%s\n", get_str(fetchdef, "url"));
printf("%s\n", get_str(fetchdef, "method"));
printf("%s\n", voxgig_to_json(getp(fetchdef, "headers")));
```

### Use test mode

Create a mock client for unit testing — no server required:

```c
ObsidianSDK* client = test_sdk(NULL, NULL);
PNError* err = NULL;

// list returns one entity per mock record, and sets *err on failure.
Entity* search = obsidian_search(client, NULL);
Entity** search_list = search->vt->list(search, NULL, NULL, &err);
// search_list[i]->vt->data(search_list[i], NULL) is a mock record
```

### Send requests over HTTP and HTTPS

On a POSIX system the SDK sends each request itself: HTTP/1.1 on a
socket, one request per connection. It reads a response framed by
`Content-Length`, by chunks or by the connection closing, gives up on an
exchange 30 seconds after it starts to connect, refuses a response larger
than 32 MiB, and follows no redirect. Looking up the host comes before those
30 seconds, and is bounded by the system resolver alone. A failure to
connect, send or read is a `fetch_transport` error. On Windows there is no
default transport: supply `options.system.fetch`, described next.

`https://` binds the platform's OpenSSL: `make` uses it wherever its headers
are installed (`make TLS=openssl` insists on it), and a program linking
`libsdk.a` links what `make -s ldlibs` prints. The server's certificate is
verified against the system's trust store and its name against the host, and
nothing turns that off. A build made with `TLS=none` links no TLS library and
refuses every `https://` request. The `tls` client option changes what is
trusted, for a local service with a self-signed certificate:

- `tls.fingerprint` is the SHA-256 fingerprint of the one certificate to
  trust in place of any store, bare or colon-paired.
  `openssl x509 -noout -fingerprint -sha256 -in cert.pem` prints it, and the
  host name is still checked against that certificate.
- `tls.ca` is PEM text, the only authority trusted; with a fingerprint
  beside it, both must hold.

Where the option sets neither, two environment variables do:
`OBSIDIAN_CA_BUNDLE` names a PEM file of roots added to the system's, and
`OBSIDIAN_TLS_PIN` is a fingerprint, as `tls.fingerprint` is.


### Use a custom fetch function

Replace the HTTP transport with your own function (the same shape the test
transport uses). A response is read through its `json` only when it carries
a `body`:

```c
static voxgig_value* mock_fetch(void* ud, voxgig_value* args) {
    (void)ud; (void)args;
    return cmap(5,
        "status", v_num(200),
        "statusText", v_str("OK"),
        "headers", v_map(),
        "body", v_str("{\"id\":\"mock01\"}"),
        "json", json_thunk(cmap(1, "id", v_str("mock01"))));
}

PNError* err = NULL;
ObsidianSDK* client = obsidian_sdk_new(cmap(2,
    "base", v_str("http://localhost:8080"),
    "system", cmap(1, "fetch", vfn(mock_fetch, NULL))), &err);
if (NULL == client) fprintf(stderr, "%s\n", err->msg);
```

### Point at a different server

Override the base URL to reach a local or staging server:

```c
PNError* err = NULL;
ObsidianSDK* client = obsidian_sdk_new(cmap(1,
    "base", v_str("http://localhost:8080")), &err);
if (NULL == client) fprintf(stderr, "%s\n", err->msg);
```

### Run the test suite

The generated suite runs offline, against the mock transport. This SDK
has no live tests.

```bash
cd c && make test
```


## Reference

### ObsidianSDK

```c
#include "core/api.h"

PNError* err = NULL;
ObsidianSDK* client = obsidian_sdk_new(options, &err);
```

Creates a new SDK client. `options` is a `voxgig_value*` map (`NULL` for
none) carrying any of the following keys:

| Option | Value type | Description |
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

### test_sdk

```c
ObsidianSDK* client = test_sdk(testopts, sdkopts);
```

Creates a test-mode client with mock transport. Both arguments may be
`NULL`.

### ObsidianSDK functions

| Function | Signature | Description |
| --- | --- | --- |
| `sdk_prepare` | `(ObsidianSDK*, fetchargs, PNError**) -> voxgig_value*` | Build an HTTP request definition without sending. |
| `sdk_direct` | `(ObsidianSDK*, fetchargs, PNError**) -> voxgig_value*` | Build and send an HTTP request. Returns a result map (branch on `ok`). |
| `obsidian_active` | `(ObsidianSDK*, entopts) -> Entity*` | Create an Active entity instance. |
| `obsidian_command` | `(ObsidianSDK*, entopts) -> Entity*` | Create a Command entity instance. |
| `obsidian_mcp` | `(ObsidianSDK*, entopts) -> Entity*` | Create a Mcp entity instance. |
| `obsidian_obsidian_local_rest` | `(ObsidianSDK*, entopts) -> Entity*` | Create an ObsidianLocalRest entity instance. |
| `obsidian_open` | `(ObsidianSDK*, entopts) -> Entity*` | Create an Open entity instance. |
| `obsidian_openapi` | `(ObsidianSDK*, entopts) -> Entity*` | Create an Openapi entity instance. |
| `obsidian_search` | `(ObsidianSDK*, entopts) -> Entity*` | Create a Search entity instance. |
| `obsidian_system` | `(ObsidianSDK*, entopts) -> Entity*` | Create a System entity instance. |
| `obsidian_tag` | `(ObsidianSDK*, entopts) -> Entity*` | Create a Tag entity instance. |
| `obsidian_vault` | `(ObsidianSDK*, entopts) -> Entity*` | Create a Vault entity instance. |

### Entity interface (vtable)

All entities share the same `EntityVT` vtable, reached via `e->vt->...`.

| Method | Signature | Description |
| --- | --- | --- |
| `load` | `(Entity*, reqmatch, ctrl, PNError**) -> Entity*` | Load a single entity by match criteria. |
| `list` | `(Entity*, reqmatch, ctrl, PNError**) -> Entity**` | List entities matching the criteria: a `NULL`-terminated array, one per record. |
| `create` | `(Entity*, reqdata, ctrl, PNError**) -> Entity*` | Create a new entity. |
| `update` | `(Entity*, reqdata, ctrl, PNError**) -> Entity*` | Update an existing entity. |
| `patch` | `(Entity*, reqdata, ctrl, PNError**) -> Entity*` | Change part of an existing entity. |
| `remove` | `(Entity*, reqmatch, ctrl, PNError**) -> Entity*` | Remove an entity, which is returned marked as deleted. |
| `data` | `(Entity*, args) -> voxgig_value*` | Get entity data (pass a map to set). |
| `matchv` | `(Entity*, args) -> voxgig_value*` | Get entity match criteria (pass a map to set). |
| `make` | `(Entity*) -> Entity*` | Create a new instance with the same options. |
| `get_name` | `(Entity*) -> const char*` | Return the entity name. |

### Result shape

Entity operations return the entity, and `list` a `NULL`-terminated array
of entities, one per record; `vt->data` reads an entity's record. On
failure they return `NULL` and set `*err` to a `PNError*`. Always
initialise `PNError* err = NULL;` and check it after the call.

The `sdk_direct()` escape hatch never sets `*err` for a non-2xx response —
it returns a result map you branch on via `getp(result, "ok")`:

| Key | Type | Description |
| --- | --- | --- |
| `ok` | `bool` | `true` if the HTTP status is 2xx. |
| `status` | `number` | HTTP status code. |
| `headers` | `map` | Response headers. |
| `data` | `any` | Parsed JSON response body. |

On error, `ok` is `false` and `err` carries the error value.

### Entities

#### Active

| Field | Description |
| --- | --- |
| `content` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `ifMatch` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | Which part of the target the operation acts on (default `content`). |
| `target` | The node to edit. |
| `targetType` | The kind of node to edit. |
| `value` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

Operations: load, create, update, patch, remove.

API path: `/active/`

#### Command

| Field | Description |
| --- | --- |
| `id` |  |
| `name` |  |

Operations: list, create.

API path: `/commands/`

#### Mcp

| Field | Description |
| --- | --- |
| `id` | Request identifier. |
| `jsonrpc` | JSON-RPC version. |
| `method` | MCP method to invoke. |
| `params` | Method-specific parameters. |

Operations: load, create.

API path: `/mcp/`

#### ObsidianLocalRest


Operations: load.

API path: `/obsidian-local-rest-api.crt`

#### Open

| Field | Description |
| --- | --- |
| `id` |  |

Operations: create.

API path: `/open/{filename}`

#### Openapi


Operations: load.

API path: `/openapi.yaml`

#### Search

| Field | Description |
| --- | --- |
| `filename` | Path to the matching file |
| `result` |  |

Operations: list.

API path: `/search/`

#### System

| Field | Description |
| --- | --- |
| `authenticated` | Is your current request authenticated? |
| `ok` | 'OK' |
| `service` | 'Obsidian Local REST API' |
| `versions` |  |

Operations: load.

API path: `/`

#### Tag

| Field | Description |
| --- | --- |
| `count` | Number of times this tag is used across the vault. |
| `name` | Tag name without the leading `#`. |

Operations: list.

API path: `/tags/`

#### Vault

| Field | Description |
| --- | --- |
| `content` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `files` |  |
| `id` |  |
| `ifMatch` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | Which part of the target the operation acts on (default `content`). |
| `target` | The node to edit. |
| `targetType` | The kind of node to edit. |
| `value` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

Operations: list, load, create, update, patch, remove.

API path: `/vault/`



## Entities


### Active

Create an instance: `Entity* active = obsidian_active(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity* vt->load(e, reqmatch, ctrl, &err)` | Load a single entity by match criteria. |
| `Entity* vt->create(e, reqdata, ctrl, &err)` | Create a new entity with the given data. |
| `Entity* vt->update(e, reqdata, ctrl, &err)` | Update an existing entity. |
| `Entity* vt->patch(e, reqdata, ctrl, &err)` | Change part of an existing entity. |
| `Entity* vt->remove(e, reqmatch, ctrl, &err)` | Remove the matching entity, which is returned marked as deleted. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `content` | `char*` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `bool` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `voxgig_value* (map)` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `ifMatch` | `char*` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `char*` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `bool` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `char*` | Which part of the target the operation acts on (default `content`). |
| `target` | `voxgig_value*` | The node to edit. |
| `targetType` | `char*` | The kind of node to edit. |
| `value` | `voxgig_value*` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `int64_t` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

#### Example: Load

```c
Entity* active = obsidian_active(client, NULL);
Entity* loaded = active->vt->load(active, NULL, NULL, &err);
if (loaded) {
    printf("%s\n", voxgig_to_json(loaded->vt->data(loaded, NULL)));
}
```

#### Example: Create

```c
Entity* active = obsidian_active(client, NULL);
Entity* created = active->vt->create(active, cmap(3,
    "operation", v_str("example_operation"),  // char*
    "target", v_str("example_target"),  // voxgig_value*
    "targetType", v_str("example_targetType"))  // char*
, NULL, &err);
```


### Command

Create an instance: `Entity* command = obsidian_command(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity** vt->list(e, reqmatch, ctrl, &err)` | List entities, optionally matching the given criteria: a `NULL`-terminated array, one per record. |
| `Entity* vt->create(e, reqdata, ctrl, &err)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `char*` |  |
| `name` | `char*` |  |

#### Example: List

```c
Entity* command = obsidian_command(client, NULL);
Entity** command_list = command->vt->list(command, NULL, NULL, &err);
for (size_t i = 0; command_list && command_list[i]; i++) {
    printf("%s\n", voxgig_to_json(command_list[i]->vt->data(command_list[i], NULL)));
}
```

#### Example: Create

```c
Entity* command = obsidian_command(client, NULL);
Entity* created = command->vt->create(command, cmap(1,
    "id", v_str("example_id"))  // char*
, NULL, &err);
```


### Mcp

Create an instance: `Entity* mcp = obsidian_mcp(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity* vt->load(e, reqmatch, ctrl, &err)` | Load a single entity by match criteria. |
| `Entity* vt->create(e, reqdata, ctrl, &err)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `char*` | Request identifier. |
| `jsonrpc` | `char*` | JSON-RPC version. |
| `method` | `char*` | MCP method to invoke. |
| `params` | `voxgig_value* (map)` | Method-specific parameters. |

#### Example: Load

```c
Entity* mcp = obsidian_mcp(client, NULL);
Entity* loaded = mcp->vt->load(mcp, cmap(1, "id", v_str("mcp_id")), NULL, &err);
if (loaded) {
    printf("%s\n", voxgig_to_json(loaded->vt->data(loaded, NULL)));
}
```

#### Example: Create

```c
Entity* mcp = obsidian_mcp(client, NULL);
Entity* created = mcp->vt->create(mcp, cmap(2,
    "jsonrpc", v_str("example_jsonrpc"),  // char*
    "method", v_str("example_method"))  // char*
, NULL, &err);
```


### ObsidianLocalRest

Create an instance: `Entity* obsidian_local_rest = obsidian_obsidian_local_rest(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity* vt->load(e, reqmatch, ctrl, &err)` | Load a single entity by match criteria. |

#### Example: Load

```c
Entity* obsidian_local_rest = obsidian_obsidian_local_rest(client, NULL);
Entity* loaded = obsidian_local_rest->vt->load(obsidian_local_rest, NULL, NULL, &err);
if (loaded) {
    printf("%s\n", voxgig_to_json(loaded->vt->data(loaded, NULL)));
}
```


### Open

Create an instance: `Entity* open = obsidian_open(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity* vt->create(e, reqdata, ctrl, &err)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `char*` |  |

#### Example: Create

```c
Entity* open = obsidian_open(client, NULL);
Entity* created = open->vt->create(open, cmap(1,
    "id", v_str("example_id"))  // char*
, NULL, &err);
```


### Openapi

Create an instance: `Entity* openapi = obsidian_openapi(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity* vt->load(e, reqmatch, ctrl, &err)` | Load a single entity by match criteria. |

#### Example: Load

```c
Entity* openapi = obsidian_openapi(client, NULL);
Entity* loaded = openapi->vt->load(openapi, NULL, NULL, &err);
if (loaded) {
    printf("%s\n", voxgig_to_json(loaded->vt->data(loaded, NULL)));
}
```


### Search

Create an instance: `Entity* search = obsidian_search(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity** vt->list(e, reqmatch, ctrl, &err)` | List entities, optionally matching the given criteria: a `NULL`-terminated array, one per record. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `filename` | `char*` | Path to the matching file |
| `result` | `voxgig_value*` |  |

#### Example: List

```c
Entity* search = obsidian_search(client, NULL);
Entity** search_list = search->vt->list(search, NULL, NULL, &err);
for (size_t i = 0; search_list && search_list[i]; i++) {
    printf("%s\n", voxgig_to_json(search_list[i]->vt->data(search_list[i], NULL)));
}
```


### System

Create an instance: `Entity* system = obsidian_system(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity* vt->load(e, reqmatch, ctrl, &err)` | Load a single entity by match criteria. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `authenticated` | `bool` | Is your current request authenticated? |
| `ok` | `char*` | 'OK' |
| `service` | `char*` | 'Obsidian Local REST API' |
| `versions` | `voxgig_value* (map)` |  |

#### Example: Load

```c
Entity* system = obsidian_system(client, NULL);
Entity* loaded = system->vt->load(system, NULL, NULL, &err);
if (loaded) {
    printf("%s\n", voxgig_to_json(loaded->vt->data(loaded, NULL)));
}
```


### Tag

Create an instance: `Entity* tag = obsidian_tag(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity** vt->list(e, reqmatch, ctrl, &err)` | List entities, optionally matching the given criteria: a `NULL`-terminated array, one per record. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `count` | `double` | Number of times this tag is used across the vault. |
| `name` | `char*` | Tag name without the leading `#`. |

#### Example: List

```c
Entity* tag = obsidian_tag(client, NULL);
Entity** tag_list = tag->vt->list(tag, NULL, NULL, &err);
for (size_t i = 0; tag_list && tag_list[i]; i++) {
    printf("%s\n", voxgig_to_json(tag_list[i]->vt->data(tag_list[i], NULL)));
}
```


### Vault

Create an instance: `Entity* vault = obsidian_vault(client, NULL);`

#### Operations

| Method | Description |
| --- | --- |
| `Entity** vt->list(e, reqmatch, ctrl, &err)` | List entities, optionally matching the given criteria: a `NULL`-terminated array, one per record. |
| `Entity* vt->load(e, reqmatch, ctrl, &err)` | Load a single entity by match criteria. |
| `Entity* vt->create(e, reqdata, ctrl, &err)` | Create a new entity with the given data. |
| `Entity* vt->update(e, reqdata, ctrl, &err)` | Update an existing entity. |
| `Entity* vt->patch(e, reqdata, ctrl, &err)` | Change part of an existing entity. |
| `Entity* vt->remove(e, reqmatch, ctrl, &err)` | Remove the matching entity, which is returned marked as deleted. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `content` | `char*` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `bool` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `voxgig_value* (map)` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `files` | `voxgig_value* (list)` |  |
| `id` | `char*` |  |
| `ifMatch` | `char*` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `char*` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `bool` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `char*` | Which part of the target the operation acts on (default `content`). |
| `target` | `voxgig_value*` | The node to edit. |
| `targetType` | `char*` | The kind of node to edit. |
| `value` | `voxgig_value*` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `int64_t` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

#### Example: Load

```c
Entity* vault = obsidian_vault(client, NULL);
Entity* loaded = vault->vt->load(vault, cmap(1, "id", v_str("vault_id")), NULL, &err);
if (loaded) {
    printf("%s\n", voxgig_to_json(loaded->vt->data(loaded, NULL)));
}
```

#### Example: List

```c
Entity* vault = obsidian_vault(client, NULL);
Entity** vault_list = vault->vt->list(vault, NULL, NULL, &err);
for (size_t i = 0; vault_list && vault_list[i]; i++) {
    printf("%s\n", voxgig_to_json(vault_list[i]->vt->data(vault_list[i], NULL)));
}
```

#### Example: Create

```c
Entity* vault = obsidian_vault(client, NULL);
Entity* created = vault->vt->create(vault, cmap(4,
    "id", v_str("example_id"),  // char*
    "operation", v_str("example_operation"),  // char*
    "target", v_str("example_target"),  // voxgig_value*
    "targetType", v_str("example_targetType"))  // char*
, NULL, &err);
```

## Features

This SDK ships 9 optional features.
Each is **inactive until you switch it on**, so an SDK you have not
configured behaves exactly as if none of them existed, with no measurable overhead.

Activate a feature by name in the `feature` client option:

| Feature | What it does |
|---|---|
| [`debug`](#debug) | Debug capture |
| [`idempotency`](#idempotency) | Idempotency |
| [`metrics`](#metrics) | Metrics |
| [`paging`](#paging) | Paging |
| [`ratelimit`](#ratelimit) | Rate limiting |
| [`retry`](#retry) | Retry |
| [`station`](#station) | Station control surface binding for outbound integrations |
| [`test`](#test) | Test transport |
| [`timeout`](#timeout) | Timeout |

> **Order matters for `ratelimit`, `retry`, `station`, `timeout`.** These wrap the
> transport, so each one wraps whatever is already installed: the order you
> activate them in IS the nesting order. Activating them as an ordered list
> rather than a map is what fixes that order.

### debug

Debug capture.

| Option | Default |
|---|---|
| `active` | `false` |
| `max` | `100` |
| `redact` | `['authorization', 'cookie', 'set-cookie', 'api-key', 'apikey', 'x-api-key', 'idempotency-key']` |

| Option | Type |
|---|---|
| `now` | function |
| `onEntry` | function |

Set `feature.debug.active` to enable it, then override any of the options above.

### idempotency

Idempotency.

| Option | Default |
|---|---|
| `active` | `false` |
| `header` | `'Idempotency-Key'` |
| `methods` | `['POST', 'PUT', 'PATCH', 'DELETE']` |
| `ops` | `['create', 'update', 'remove']` |

| Option | Type |
|---|---|
| `keygen` | function |

Set `feature.idempotency.active` to enable it, then override any of the options above.

### metrics

Metrics.

| Option | Default |
|---|---|
| `active` | `false` |

| Option | Type |
|---|---|
| `now` | function |
| `sink` | function |

Set `feature.metrics.active` to enable it, then override any of the options above.

### paging

Paging.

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

Set `feature.paging.active` to enable it, then override any of the options above.

### ratelimit

Rate limiting.

| Option | Default |
|---|---|
| `active` | `false` |
| `rate` | `5` |

| Option | Type |
|---|---|
| `burst` | number |
| `now` | function |
| `sleep` | function |

Set `feature.ratelimit.active` to enable it, then override any of the options above.

`ratelimit` wraps the transport, so its position among the other
transport features decides what it sees. A feature activated later wraps one
activated earlier.

### retry

Retry.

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

Set `feature.retry.active` to enable it, then override any of the options above.

`retry` wraps the transport, so its position among the other
transport features decides what it sees. A feature activated later wraps one
activated earlier.

### station

Station control surface binding for outbound integrations.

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

Set `feature.station.active` to enable it, then override any of the options above.

`station` wraps the transport, so its position among the other
transport features decides what it sees. A feature activated later wraps one
activated earlier.

### test

Test transport.

| Option | Default |
|---|---|
| `active` | `false` |

| Option | Type |
|---|---|
| `entity` | map |
| `net` | map |

Set `feature.test.active` to enable it, then override any of the options above.

### timeout

Timeout.

| Option | Default |
|---|---|
| `active` | `false` |
| `ms` | `30000` |

| Option | Type |
|---|---|
| `clearTimer` | function |
| `now` | function |
| `setTimer` | function |

Set `feature.timeout.active` to enable it, then override any of the options above.

`timeout` wraps the transport, so its position among the other
transport features decides what it sees. A feature activated later wraps one
activated earlier.


## Open types

3 fields are carried as open values rather than typed structures.
This follows from the API definition, not from a gap in this SDK: the
definition describes them with untagged unions —
`oneOf`/`anyOf` branches with no `discriminator` — so it never states which
variant a given value is. Nothing can select a branch reliably, so the SDK
passes the value through unchanged rather than assert a shape the API does not
guarantee.

| Entity | Field | Variants | Nesting |
| --- | --- | --- | --- |
| `search` | `result` | 5 | 0 levels |
| `active` | `destination` | 3 | 2 levels |
| `vault` | `destination` | 3 | 2 levels |

These values round-trip unchanged — read them, modify them, send them back. If
the API adds a `discriminator` to the definition, regenerating will type them.
A field with two variants is an open value here too; every other field is
typed normally.

## Advanced

> The sections above cover everyday use. The material below explains the
> SDK's internals — useful when extending it with custom features, but not
> needed for normal use.

### The operation pipeline

Every entity operation follows a six-stage pipeline. Each stage fires a
feature hook before executing:

```
PrePoint → PreSpec → PreRequest → PreResponse → PreResult → PreDone
```

- **PrePoint**: Resolves which API endpoint to call based on the operation name and entity configuration.
- **PreSpec**: Builds the HTTP spec — URL, method, headers, body — from the resolved point and the caller's parameters.
- **PreRequest**: Sends the HTTP request. Features can intercept here to replace the transport.
- **PreResponse**: Parses the raw HTTP response.
- **PreResult**: Extracts the business data from the parsed response.
- **PreDone**: Final stage before returning to the caller. Entity state (match, data) is updated here.

If any stage errors, the pipeline short-circuits and the error surfaces
to the caller — see [Error handling](#error-handling) for how that looks
in this language.

### Features and hooks

Features are the extension mechanism. A feature is a struct whose first
member is a `Feature` holding its vtable. The vtable's `hook` function
receives each pipeline stage's name and the context.

The SDK ships with built-in features:

- **DebugFeature**: Debug capture
- **IdempotencyFeature**: Idempotency
- **MetricsFeature**: Metrics
- **PagingFeature**: Paging
- **RatelimitFeature**: Rate limiting
- **RetryFeature**: Retry
- **StationFeature**: Station control surface binding for outbound integrations
- **TestFeature**: Test transport
- **TimeoutFeature**: Timeout

Features are initialized in order. Hooks fire in the order features
were added, so later features can override earlier ones.

### Data as `voxgig_value*`

The C SDK uses a single dynamic `voxgig_value*` type throughout rather than
a typed struct per entity. `voxgig_value` is the vendored voxgig struct
port (a JSON-shaped tagged union: string, number, bool, list, map, null,
undef). This mirrors the dynamic nature of the API and keeps the SDK
flexible: code that works with `voxgig_value` needs no regeneration when
the API schema changes. The typed models in `entity/types.h` follow the
schema only when the SDK is regenerated.

Build request maps with the `cmap` / `clist` / `v_str` / `v_num` /
`v_bool` helper builders, and read fields back with `getp` (or the typed
`get_str` / `get_bool` / `to_int`); use `to_map` to safely coerce a
value to a map.

Memory follows a retain-heavy, never-free discipline — pipeline values are
never released. This is safe (no use-after-free) and leaks are acceptable
for the short-lived SDK and test binaries.

### Error handling

Fallible functions return a `voxgig_value*` (or a struct pointer) and take a
trailing `PNError** err` out-param. On success `*err` is left `NULL`; on
failure `*err` points to a heap `PNError` carrying `code` and `msg`.
Always initialise `PNError* err = NULL;` and branch on it after each call.

### Project structure

```
c/
├── core/          -- Pipeline types, config, client (client.c), api.h + sdk.h
├── entity/        -- Per-entity implementations (one .c each)
├── feature/       -- Feature implementations
├── utility/       -- Utilities + the vendored voxgig struct port (utility/struct)
├── tests/         -- Test binaries (each a standalone main())
└── Makefile       -- Builds libsdk.a and runs every tests/*.c
```

The public entry header is `core/api.h` — it includes `core/sdk.h` (the
umbrella runtime header) and declares each entity's constructor and SDK
accessor. Include it and link against `libsdk.a`.

### Entity state

Entity instances are stateful. After a successful `list`, the entity
stores the returned data and match criteria internally.

```c
Entity* search = obsidian_search(client, NULL);
PNError* err = NULL;
search->vt->list(search, NULL, NULL, &err);

// search->vt->data(search, NULL) now returns the search data from the last list
// search->vt->matchv(search, NULL) returns the last match criteria
```

Call `vt->make` to create a fresh instance with the same configuration
but no stored state.

### Direct vs entity access

The entity interface handles URL construction, parameter placement,
and response parsing automatically. Use it for the operations each
entity declares.

`sdk_direct()` gives full control over the HTTP request. Use it for
non-standard endpoints, bulk operations, or any path not modelled as
an entity. `sdk_prepare()` builds the request without sending it — useful
for debugging or custom transport.


## Full Reference

See [REFERENCE.md](REFERENCE.md) for complete API reference
documentation including all method signatures, entity field schemas,
and detailed usage examples.
