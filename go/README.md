# Obsidian Go SDK



The Go SDK for the Obsidian API — an entity-oriented client using standard Go conventions. No generics required; data flows as `map[string]any`.

It exposes the API as capitalised, semantic **Entities** — e.g. `client.Active(nil)` — each with the same small set of operations (`List`, `Load`, `Create`, `Update`, `Patch`, `Remove`) instead of raw URL paths and query strings. You call meaning, not endpoints, which keeps the cognitive load low.

> Other languages, the CLI, and MCP server live alongside this one — see
> the [top-level README](../README.md).


## Install
```bash
go get github.com/voxgig-sdk/obsidian-sdk/go@latest
```

The Go module proxy resolves the version from the `go/vX.Y.Z` GitHub
release tag — see [Tags](https://github.com/voxgig-sdk/obsidian-sdk/tags) for the available versions.

To vendor from a local checkout instead, clone this repo alongside your
project and add a `replace` directive pointing at the checked-out
`go/` directory:

```bash
go mod edit -replace github.com/voxgig-sdk/obsidian-sdk/go=../obsidian-sdk/go
```


### On Windows

The Makefile's `publish` recipe runs Unix shell commands: on Windows, run
it from Git Bash or WSL. Its other recipes call the toolchain
directly and run from any shell, and each one names the command it runs.

## Set up with a coding agent

To add this SDK to a project with a coding agent, paste this prompt into
the agent in that project:

```text
Add the Local REST API for Obsidian SDK for Go to this project.
Install it with `go get github.com/voxgig-sdk/obsidian-sdk/go@latest`. Its test client is `sdk.Test()`.
Write one test that builds the test client, which answers from an
in-memory mock with no network or credentials, calls one entity
operation and checks the result. Entity operations return the entity,
not plain data. Run the test until it passes.
Then show me how to build the live client with my API key.
```


## Tutorial: your first API call

This tutorial walks through creating a client and loading a specific record.

### Quickstart

A complete program: create a client, then call the entity operations.
Each operation returns `(value, error)` — the value is the entity (there is no `{ok, data}`
wrapper), so check `err` and read a record through the entity's
`Data()`.

```go
package main

import (
    "fmt"
    "os"
    sdk "github.com/voxgig-sdk/obsidian-sdk/go"
)

func main() {
    client, err := sdk.NewObsidianSDK(map[string]any{
        "apikey": os.Getenv("OBSIDIAN_APIKEY"),
    })
    if err != nil {
        panic(err)
    }

    // Load a single active — the value is the entity; Data() reads its record.
    active, err := client.Active(nil).Load(nil, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(active.(sdk.Entity).Data())

    // Create a active.
    created, err := client.Active(nil).Create(map[string]any{"operation": "example_operation", "target": "example_target", "targetType": "example_targetType"}, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(created.(sdk.Entity).Data())

    // Update a active.
    updated, err := client.Active(nil).Update(map[string]any{}, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(updated.(sdk.Entity).Data())

    // Patch a active: only the fields given are sent.
    patched, err := client.Active(nil).Patch(map[string]any{"content": "example_content", "createTargetIfMissing": true}, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(patched.(sdk.Entity).Data())

    // Remove a active.
    removed, err := client.Active(nil).Remove(nil, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(removed.(sdk.Entity).Data())
}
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

Every entity operation returns `(value, error)`. Check `err` before
using the value — there is no exception to catch:

```go
searchList, err := client.Search(nil).List(nil, nil)
if err != nil {
    // handle err
    return
}
_ = searchList
```

`Direct` follows the same `(value, error)` convention:

```go
result, err := client.Direct(map[string]any{
    "path":   "/commands/{commandId}/",
    "method": "POST",
    "params": map[string]any{"commandId": "example_id"},
})
if err != nil {
    // handle err
}
_ = result
```


## How-to guides

### Make a direct HTTP request

For endpoints not covered by entity methods:

```go
result, err := client.Direct(map[string]any{
    "path":   "/commands/{commandId}/",
    "method": "POST",
    "params": map[string]any{"commandId": "example"},
})
if err != nil {
    panic(err)
}

if result["ok"] == true {
    fmt.Println(result["status"]) // 200
    fmt.Println(result["data"])   // response body
}
```

### Prepare a request without sending it

```go
fetchdef, err := client.Prepare(map[string]any{
    "path":   "/commands/{commandId}/",
    "method": "POST",
    "params": map[string]any{"commandId": "example"},
})
if err != nil {
    panic(err)
}

fmt.Println(fetchdef["url"])
fmt.Println(fetchdef["method"])
fmt.Println(fetchdef["headers"])
```

### Use test mode

Create a mock client for unit testing — no server required:

```go
client := sdk.Test()

searchList, err := client.Search(nil).List(
    nil, nil,
)
if err != nil {
    panic(err)
}
// A []any of entities, one per mock record.
for _, item := range searchList.([]any) {
    fmt.Println(item.(sdk.Entity).Data())
}
```

### Use a custom fetch function

Replace the HTTP transport with your own function:

```go
mockFetch := func(url string, init map[string]any) (map[string]any, error) {
    return map[string]any{
        "status":     200,
        "statusText": "OK",
        "headers":    map[string]any{},
        "json": (func() any)(func() any {
            return map[string]any{"id": "mock01"}
        }),
    }, nil
}

client, err := sdk.NewObsidianSDK(map[string]any{
    "base": "http://localhost:8080",
    "system": map[string]any{
        "fetch": (func(string, map[string]any) (map[string]any, error))(mockFetch),
    },
})
if err != nil {
    panic(err)
}
```

### Run live tests

Create a `.env.local` file at the project root:

```
OBSIDIAN_TEST_LIVE=TRUE
OBSIDIAN_APIKEY=<your-key>
```

`OBSIDIAN_SERVER_HOST`, `OBSIDIAN_SERVER_PORT`, when set, replace their server variables' defaults.
Each entity's tests also read `OBSIDIAN_TEST_<ENTITY>_ENTID`, with the
entity's name in capitals: a JSON object of the ids of existing records, for
the tests that do not create their own.

Then run:

```bash
cd go && go test ./test/...
```


## Reference

### NewObsidianSDK

```go
func NewObsidianSDK(options map[string]any) (*ObsidianSDK, error)
```

Creates a new SDK client.

| Option | Type | Description |
| --- | --- | --- |
| `"server"` | `map[string]any` | Values for the server-URL variables: `host` (default `127.0.0.1`), `port` (default `27124`). The API base URL is a template over them. |
| `"apikey"` | `string` | API key for authentication. |
| `"base"` | `string` | Base URL of the API server. |
| `"prefix"` | `string` | URL path prefix prepended to all requests. |
| `"suffix"` | `string` | URL path suffix appended to all requests. |
| `"headers"` | `map[string]any` | Headers sent with every request. |
| `"feature"` | `map[string]any` | Feature activation flags. |
| `"extend"` | `[]any` | Additional feature instances to load. |
| `"system"` | `map[string]any` | System overrides, such as a custom fetch function. |
| `"tls"` | `map[string]any` | Trust for the transport's TLS: `fingerprint`, the server certificate's SHA-256, bare or colon-paired, or `ca`, a PEM trusted as the authority. Verification stays on. |

### TestSDK

```go
func TestSDK(testopts map[string]any, sdkopts map[string]any) *ObsidianSDK
```

Creates a test-mode client with mock transport. Both arguments may be `nil`.

### ObsidianSDK methods

| Method | Signature | Description |
| --- | --- | --- |
| `OptionsMap` | `() map[string]any` | Deep copy of current SDK options. |
| `GetUtility` | `() *Utility` | Copy of the SDK utility object. |
| `Prepare` | `(fetchargs map[string]any) (map[string]any, error)` | Build an HTTP request definition without sending. |
| `Direct` | `(fetchargs map[string]any) (map[string]any, error)` | Build and send an HTTP request. |
| `Active` | `(data map[string]any) ObsidianEntityBase` | Create an Active entity instance. |
| `Command` | `(data map[string]any) ObsidianEntityBase` | Create a Command entity instance. |
| `Mcp` | `(data map[string]any) ObsidianEntityBase` | Create a Mcp entity instance. |
| `ObsidianLocalRest` | `(data map[string]any) ObsidianEntityBase` | Create an ObsidianLocalRest entity instance. |
| `Open` | `(data map[string]any) ObsidianEntityBase` | Create an Open entity instance. |
| `Openapi` | `(data map[string]any) ObsidianEntityBase` | Create an Openapi entity instance. |
| `Search` | `(data map[string]any) ObsidianEntityBase` | Create a Search entity instance. |
| `System` | `(data map[string]any) ObsidianEntityBase` | Create a System entity instance. |
| `Tag` | `(data map[string]any) ObsidianEntityBase` | Create a Tag entity instance. |
| `Vault` | `(data map[string]any) ObsidianEntityBase` | Create a Vault entity instance. |

### Entity interface (ObsidianEntityBase)

All entities implement the `ObsidianEntityBase` interface.

| Method | Signature | Description |
| --- | --- | --- |
| `Load` | `(reqmatch, ctrl map[string]any) (any, error)` | Load a single entity by match criteria, and return it. |
| `List` | `(reqmatch, ctrl map[string]any) (any, error)` | List entities matching the criteria, one per record. |
| `Create` | `(reqdata, ctrl map[string]any) (any, error)` | Create a new entity, and return it. |
| `Update` | `(reqdata, ctrl map[string]any) (any, error)` | Update an existing entity, and return it. |
| `Patch` | `(reqdata, ctrl map[string]any) (any, error)` | Change part of an existing entity, and return it. |
| `Remove` | `(reqmatch, ctrl map[string]any) (any, error)` | Remove an entity, and return it marked as deleted. |
| `Data` | `(args ...any) any` | Get or set entity data. |
| `Match` | `(args ...any) any` | Get or set entity match criteria. |
| `Make` | `() Entity` | Create a new instance with the same options. |
| `GetName` | `() string` | Return the entity name. |

### Result shape

Entity operations return `(value, error)`. The `value` is the entity
itself — there is no wrapper:

| Operation | `value` |
| --- | --- |
| `Load` / `Create` / `Update` / `Patch` / `Remove` | the entity, whose `Data()` reads its record (`map[string]any`) |
| `List` | a `[]any` of entities, one per record |

Check `err` first, then use the value directly (or the typed
`...Typed` variants, which return the entity's model struct and a typed
slice):

    active, err := client.Active(nil).Load(nil, nil)
    if err != nil { /* handle */ }
    // active is the entity; active.(sdk.Entity).Data() reads its record

Only `Direct()` returns a response envelope — a `map[string]any` with
`"ok"`, `"status"`, `"headers"`, and `"data"` keys.

### Entities

#### Active

| Field | Description |
| --- | --- |
| `"content"` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `"createTargetIfMissing"` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `"destination"` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `"ifMatch"` | Optimistic-concurrency token (the `version` from a prior document map). |
| `"operation"` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `"rejectIfContentPreexists"` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `"scope"` | Which part of the target the operation acts on (default `content`). |
| `"target"` | The node to edit. |
| `"targetType"` | The kind of node to edit. |
| `"value"` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `"within"` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

Operations: Load, Create, Update, Patch, Remove.

API path: `/active/`

#### Command

| Field | Description |
| --- | --- |
| `"id"` |  |
| `"name"` |  |

Operations: List, Create.

API path: `/commands/`

#### Mcp

| Field | Description |
| --- | --- |
| `"id"` | Request identifier. |
| `"jsonrpc"` | JSON-RPC version. |
| `"method"` | MCP method to invoke. |
| `"params"` | Method-specific parameters. |

Operations: Load, Create.

API path: `/mcp/`

#### ObsidianLocalRest


Operations: Load.

API path: `/obsidian-local-rest-api.crt`

#### Open

| Field | Description |
| --- | --- |
| `"id"` |  |

Operations: Create.

API path: `/open/{filename}`

#### Openapi


Operations: Load.

API path: `/openapi.yaml`

#### Search

| Field | Description |
| --- | --- |
| `"filename"` | Path to the matching file |
| `"result"` |  |

Operations: List.

API path: `/search/`

#### System

| Field | Description |
| --- | --- |
| `"authenticated"` | Is your current request authenticated? |
| `"ok"` | 'OK' |
| `"service"` | 'Obsidian Local REST API' |
| `"versions"` |  |

Operations: Load.

API path: `/`

#### Tag

| Field | Description |
| --- | --- |
| `"count"` | Number of times this tag is used across the vault. |
| `"name"` | Tag name without the leading `#`. |

Operations: List.

API path: `/tags/`

#### Vault

| Field | Description |
| --- | --- |
| `"content"` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `"createTargetIfMissing"` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `"destination"` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `"files"` |  |
| `"id"` |  |
| `"ifMatch"` | Optimistic-concurrency token (the `version` from a prior document map). |
| `"operation"` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `"rejectIfContentPreexists"` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `"scope"` | Which part of the target the operation acts on (default `content`). |
| `"target"` | The node to edit. |
| `"targetType"` | The kind of node to edit. |
| `"value"` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `"within"` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

Operations: List, Load, Create, Update, Patch, Remove.

API path: `/vault/`



## Entities


### Active

Create an instance: `active := client.Active(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `Load(match, ctrl)` | Load a single entity by match criteria. |
| `Create(data, ctrl)` | Create a new entity with the given data. |
| `Update(data, ctrl)` | Update an existing entity. |
| `Patch(data, ctrl)` | Change part of an existing entity. |
| `Remove(match, ctrl)` | Remove the matching entity. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `content` | `string` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `bool` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `map[string]any` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `ifMatch` | `string` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `string` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `bool` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `string` | Which part of the target the operation acts on (default `content`). |
| `target` | `any` | The node to edit. |
| `targetType` | `string` | The kind of node to edit. |
| `value` | `any` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `int` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

#### Example: Load

```go
active, err := client.Active(nil).Load(nil, nil)
if err != nil {
    panic(err)
}
fmt.Println(active.(sdk.Entity).Data()) // the loaded entity's record
```

#### Example: Create

```go
result, err := client.Active(nil).Create(map[string]any{
    "operation": "example_operation",
    "target": "example_target",
    "targetType": "example_targetType",
}, nil)
if err != nil {
    panic(err)
}
fmt.Println(result.(sdk.Entity).Data()) // the created entity's record
```


### Command

Create an instance: `command := client.Command(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `List(match, ctrl)` | List entities matching the criteria. |
| `Create(data, ctrl)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `name` | `string` |  |

#### Example: List

```go
commandList, err := client.Command(nil).List(nil, nil)
if err != nil {
    panic(err)
}
// A []any of entities, one per record.
for _, item := range commandList.([]any) {
    fmt.Println(item.(sdk.Entity).Data())
}
```

#### Example: Create

```go
result, err := client.Command(nil).Create(map[string]any{
    "id": "example_id",
}, nil)
if err != nil {
    panic(err)
}
fmt.Println(result.(sdk.Entity).Data()) // the created entity's record
```


### Mcp

Create an instance: `mcp := client.Mcp(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `Load(match, ctrl)` | Load a single entity by match criteria. |
| `Create(data, ctrl)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Request identifier. |
| `jsonrpc` | `string` | JSON-RPC version. |
| `method` | `string` | MCP method to invoke. |
| `params` | `map[string]any` | Method-specific parameters. |

#### Example: Load

```go
mcp, err := client.Mcp(nil).Load(map[string]any{"id": "mcp_id"}, nil)
if err != nil {
    panic(err)
}
fmt.Println(mcp.(sdk.Entity).Data()) // the loaded entity's record
```

#### Example: Create

```go
result, err := client.Mcp(nil).Create(map[string]any{
    "jsonrpc": "example_jsonrpc",
    "method": "example_method",
}, nil)
if err != nil {
    panic(err)
}
fmt.Println(result.(sdk.Entity).Data()) // the created entity's record
```


### ObsidianLocalRest

Create an instance: `obsidianLocalRest := client.ObsidianLocalRest(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `Load(match, ctrl)` | Load a single entity by match criteria. |

#### Example: Load

```go
obsidianLocalRest, err := client.ObsidianLocalRest(nil).Load(nil, nil)
if err != nil {
    panic(err)
}
fmt.Println(obsidianLocalRest.(sdk.Entity).Data()) // the loaded entity's record
```


### Open

Create an instance: `open := client.Open(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `Create(data, ctrl)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |

#### Example: Create

```go
result, err := client.Open(nil).Create(map[string]any{
    "id": "example_id",
}, nil)
if err != nil {
    panic(err)
}
fmt.Println(result.(sdk.Entity).Data()) // the created entity's record
```


### Openapi

Create an instance: `openapi := client.Openapi(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `Load(match, ctrl)` | Load a single entity by match criteria. |

#### Example: Load

```go
openapi, err := client.Openapi(nil).Load(nil, nil)
if err != nil {
    panic(err)
}
fmt.Println(openapi.(sdk.Entity).Data()) // the loaded entity's record
```


### Search

Create an instance: `search := client.Search(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `List(match, ctrl)` | List entities matching the criteria. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `filename` | `string` | Path to the matching file |
| `result` | `any` |  |

#### Example: List

```go
searchList, err := client.Search(nil).List(nil, nil)
if err != nil {
    panic(err)
}
// A []any of entities, one per record.
for _, item := range searchList.([]any) {
    fmt.Println(item.(sdk.Entity).Data())
}
```


### System

Create an instance: `system := client.System(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `Load(match, ctrl)` | Load a single entity by match criteria. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `authenticated` | `bool` | Is your current request authenticated? |
| `ok` | `string` | 'OK' |
| `service` | `string` | 'Obsidian Local REST API' |
| `versions` | `map[string]any` |  |

#### Example: Load

```go
system, err := client.System(nil).Load(nil, nil)
if err != nil {
    panic(err)
}
fmt.Println(system.(sdk.Entity).Data()) // the loaded entity's record
```


### Tag

Create an instance: `tag := client.Tag(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `List(match, ctrl)` | List entities matching the criteria. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `count` | `float64` | Number of times this tag is used across the vault. |
| `name` | `string` | Tag name without the leading `#`. |

#### Example: List

```go
tagList, err := client.Tag(nil).List(nil, nil)
if err != nil {
    panic(err)
}
// A []any of entities, one per record.
for _, item := range tagList.([]any) {
    fmt.Println(item.(sdk.Entity).Data())
}
```


### Vault

Create an instance: `vault := client.Vault(nil)`

#### Operations

| Method | Description |
| --- | --- |
| `List(match, ctrl)` | List entities matching the criteria. |
| `Load(match, ctrl)` | Load a single entity by match criteria. |
| `Create(data, ctrl)` | Create a new entity with the given data. |
| `Update(data, ctrl)` | Update an existing entity. |
| `Patch(data, ctrl)` | Change part of an existing entity. |
| `Remove(match, ctrl)` | Remove the matching entity. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `content` | `string` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `bool` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `map[string]any` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `files` | `[]any` |  |
| `id` | `string` |  |
| `ifMatch` | `string` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `string` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `bool` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `string` | Which part of the target the operation acts on (default `content`). |
| `target` | `any` | The node to edit. |
| `targetType` | `string` | The kind of node to edit. |
| `value` | `any` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `int` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

#### Example: Load

```go
vault, err := client.Vault(nil).Load(map[string]any{"id": "vault_id"}, nil)
if err != nil {
    panic(err)
}
fmt.Println(vault.(sdk.Entity).Data()) // the loaded entity's record
```

#### Example: List

```go
vaultList, err := client.Vault(nil).List(nil, nil)
if err != nil {
    panic(err)
}
// A []any of entities, one per record.
for _, item := range vaultList.([]any) {
    fmt.Println(item.(sdk.Entity).Data())
}
```

#### Example: Create

```go
result, err := client.Vault(nil).Create(map[string]any{
    "id": "example_id",
    "operation": "example_operation",
    "target": "example_target",
    "targetType": "example_targetType",
}, nil)
if err != nil {
    panic(err)
}
fmt.Println(result.(sdk.Entity).Data()) // the created entity's record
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

Features are the extension mechanism. A feature implements the
`Feature` interface and provides hooks — functions keyed by pipeline
stage names.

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

### Data as maps

The Go SDK uses `map[string]any` throughout rather than typed structs.
This mirrors the dynamic nature of the API and keeps the SDK
flexible: code that works with the maps needs no regeneration when the
API schema changes. The typed models in `entity/types.go` follow the
schema only when the SDK is regenerated.

An operation returns the entity, and its `Data()` returns the record. Use
`core.ToMapAny()` to safely cast that record, or data nested in it, to
`map[string]any`: it returns `nil` for anything else, an entity included.

### Package structure

```
github.com/voxgig-sdk/obsidian-sdk/go/
├── obsidian.go        # Root package — type aliases and constructors
├── core/               # SDK core — client, types, pipeline
├── entity/             # Entity implementations
├── feature/            # Feature implementations
├── utility/            # Utility functions and struct library
└── test/               # Test suites
```

The root package (`github.com/voxgig-sdk/obsidian-sdk/go`) re-exports everything needed
for normal use. Import sub-packages only when you need specific types
like `core.ToMapAny`.

### Entity state

Entity instances are stateful. After a successful `List`, the entity
stores the returned data and match criteria internally.

```go
search := client.Search(nil)
search.List(nil, nil)

// search.Data() now returns the search data from the last list
// search.Match() returns the last match criteria
```

Call `Make()` to create a fresh instance with the same configuration
but no stored state.

### Direct vs entity access

The entity interface handles URL construction, parameter placement,
and response parsing automatically. Use it for the operations each
entity declares.

`Direct()` gives full control over the HTTP request. Use it for
non-standard endpoints, bulk operations, or any path not modelled as
an entity. `Prepare()` builds the request without sending it — useful
for debugging or custom transport.


## Full Reference

See [REFERENCE.md](REFERENCE.md) for complete API reference
documentation including all method signatures, entity field schemas,
and detailed usage examples.
