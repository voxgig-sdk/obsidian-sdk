# Obsidian Ruby SDK



The Ruby SDK for the Obsidian API — an entity-oriented client using idiomatic Ruby conventions.

The SDK exposes the API as capitalised, semantic **Entities** — for example `client.Active` — with named operations (`list`/`load`/`create`/`update`/`patch`/`remove`) instead of raw URL paths and query strings. Working with resources and verbs keeps call sites self-describing and reduces cognitive load.

> Other languages, the CLI, and MCP server live alongside this one — see
> the [top-level README](../README.md).


## Install
This package is not yet published to RubyGems. Install it from the
GitHub release tag (`rb/vX.Y.Z`, see [Tags](https://github.com/voxgig-sdk/obsidian-sdk/tags)), or
from a clone:

```bash
git clone https://github.com/voxgig-sdk/obsidian-sdk
```

Then add it to your `Gemfile` by path, and run `bundle install`:

```ruby
gem "voxgig-sdk-obsidian-sdk", path: "./obsidian-sdk/rb"
```


### On Windows

The Makefile's `publish` and `test` recipes run Unix shell commands: on Windows, run
them from Git Bash or WSL. Its other recipes call the toolchain
directly and run from any shell, and each one names the command it runs.

## Set up with a coding agent

To add this SDK to a project with a coding agent, paste this prompt into
the agent in that project:

```text
Add the Local REST API for Obsidian SDK for Ruby to this project.
Install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. Its test client is `ObsidianSDK.test`.
Write one test that builds the test client, which answers from an
in-memory mock with no network or credentials, calls one entity
operation and checks the result. Entity operations return the entity,
not plain data. Run the test until it passes.
Then show me how to build the live client with my API key.
```


## Tutorial: your first API call

This tutorial walks through creating a client and loading a specific record.

### 1. Create a client

```ruby
require_relative "Obsidian_sdk"

client = ObsidianSDK.new({
  "apikey" => ENV["OBSIDIAN_APIKEY"],
})
```

### 2. Load an active

```ruby
begin
  # load returns the ENTITY — call data_get for the Active record (raises on error).
  active = client.Active.load()
  puts active.data_get
rescue => err
  warn "load failed: #{err}"
end
```

### 3. Create, update, patch, and remove

```ruby
# create returns the ENTITY — call data_get for the created Active record.
created = client.Active.create({ "operation" => "example_operation", "target" => "example_target", "targetType" => "example_targetType" })

# Update
client.Active.update({  })

# Patch — sends only the fields given
client.Active.patch({ "content" => "example_content", "createTargetIfMissing" => true })

# Remove
client.Active.remove()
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

### Imperative: `connect()` — the retrofit path

Bind by passing the SDK class to the station:

1. `station = Station.open()` — profile, env, and proxy all defaulted.
2. `client = station.connect(ObsidianSDK)` — replaces direct
   construction; `connect(ObsidianSDK, { as: 'test' })` binds
   a second, tagged instance.

With no `station.json` at all this runs solo with everything
defaulted — the two-line form is how an existing application starts.

Station failures surface through this SDK's own error path
(`err.code`, `station_*`); the codes are catalogued in
[station error codes](https://github.com/voxgig/sdkgen/blob/main/docs/reference/station-errors.md).

## Error handling

Entity operations raise on failure, so rescue them:

```ruby
begin
  search_list = client.Search.list()
rescue => err
  warn "list failed: #{err}"
end
```

`direct` does **not** raise — it returns the result hash. Branch on
`ok`; on failure `status` holds the HTTP status (for error responses) and
`err` holds a transport error, so read both defensively:

```ruby
result = client.direct({
  "path" => "/commands/{commandId}/",
  "method" => "POST",
  "params" => { "commandId" => "example_id" },
})

warn "request failed: #{result["err"] || "HTTP #{result["status"]}"}" unless result["ok"]
```


## How-to guides

### Make a direct HTTP request

For endpoints not covered by entity methods:

```ruby
result = client.direct({
  "path" => "/commands/{commandId}/",
  "method" => "POST",
  "params" => { "commandId" => "example" },
})

if result["ok"]
  puts result["status"]  # 200
  puts result["data"]    # response body
else
  # On an HTTP error status there is no err (only a transport failure sets
  # it), so fall back to the status code.
  warn(result["err"] || "HTTP #{result["status"]}")
end
```

### Prepare a request without sending it

```ruby
begin
  fetchdef = client.prepare({
    "path" => "/commands/{commandId}/",
    "method" => "POST",
    "params" => { "commandId" => "example" },
  })
  puts fetchdef["url"]
  puts fetchdef["method"]
  puts fetchdef["headers"]
rescue => err
  warn "prepare failed: #{err}"
end
```

### Use test mode

Create a mock client for unit testing — no server required:

```ruby
client = ObsidianSDK.test

# list returns an Array of Search entities, one per mock record (raises on
# error); data_get reads each record.
search_list = client.Search.list()
search_list.each { |item| puts item.data_get }
```

### Use a custom fetch function

Replace the HTTP transport with your own function:

```ruby
mock_fetch = ->(url, init) {
  return {
    "status" => 200,
    "statusText" => "OK",
    "headers" => {},
    "json" => ->() { { "id" => "mock01" } },
  }, nil
}

client = ObsidianSDK.new({
  "base" => "http://localhost:8080",
  "system" => {
    "fetch" => mock_fetch,
  },
})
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
cd rb && ruby -Itest -e "Dir['test/*_test.rb'].each { |f| require_relative f }"
```


## Reference

### ObsidianSDK

```ruby
require_relative "Obsidian_sdk"
client = ObsidianSDK.new(options)
```

Creates a new SDK client.

| Option | Type | Description |
| --- | --- | --- |
| `server` | `Hash` | Values for the server-URL variables: `host` (default `127.0.0.1`), `port` (default `27124`). The API base URL is a template over them. |
| `apikey` | `String` | API key for authentication. |
| `base` | `String` | Base URL of the API server. |
| `prefix` | `String` | URL path prefix prepended to all requests. |
| `suffix` | `String` | URL path suffix appended to all requests. |
| `headers` | `Hash` | Headers sent with every request. |
| `feature` | `Hash` | Feature activation flags. |
| `extend` | `Array` | Additional feature instances to load. |
| `system` | `Hash` | System overrides, such as a custom fetch function. |
| `tls` | `Hash` | Trust for the transport's TLS: `fingerprint`, the server certificate's SHA-256, bare or colon-paired, or `ca`, a PEM trusted as the authority. Verification stays on. |

### test

```ruby
client = ObsidianSDK.test(testopts, sdkopts)
```

Creates a test-mode client with mock transport. Both arguments may be `nil`.

### ObsidianSDK methods

| Method | Signature | Description |
| --- | --- | --- |
| `options_map` | `() -> Hash` | Deep copy of current SDK options. |
| `get_utility` | `() -> Utility` | Copy of the SDK utility object. |
| `prepare` | `(fetchargs) -> Hash` | Build an HTTP request definition without sending. Raises on error. |
| `direct` | `(fetchargs) -> Hash` | Build and send an HTTP request. Returns a result hash (`result["ok"]`); does not raise. |
| `Active` | `(data) -> ActiveEntity` | Create an Active entity instance. |
| `Command` | `(data) -> CommandEntity` | Create a Command entity instance. |
| `Mcp` | `(data) -> McpEntity` | Create a Mcp entity instance. |
| `ObsidianLocalRest` | `(data) -> ObsidianLocalRestEntity` | Create an ObsidianLocalRest entity instance. |
| `Open` | `(data) -> OpenEntity` | Create an Open entity instance. |
| `Openapi` | `(data) -> OpenapiEntity` | Create an Openapi entity instance. |
| `Search` | `(data) -> SearchEntity` | Create a Search entity instance. |
| `System` | `(data) -> SystemEntity` | Create a System entity instance. |
| `Tag` | `(data) -> TagEntity` | Create a Tag entity instance. |
| `Vault` | `(data) -> VaultEntity` | Create a Vault entity instance. |

### Entity interface

Each entity has only the operations its model declares; see its section below.

| Method | Signature | Description |
| --- | --- | --- |
| `load` | `(reqmatch, ctrl) -> any` | Load a single entity by match criteria, and return it. Raises on error. |
| `list` | `(reqmatch = nil, ctrl) -> Array` | List entities matching the criteria (call with no argument to list all), one per record. Raises on error. |
| `create` | `(reqdata, ctrl) -> any` | Create a new entity, and return it. Raises on error. |
| `update` | `(reqdata, ctrl) -> any` | Update an existing entity, and return it. Raises on error. |
| `patch` | `(reqdata, ctrl) -> any` | Change part of an existing entity, and return it. Raises on error. |
| `remove` | `(reqmatch, ctrl) -> any` | Remove an entity, and return it marked as deleted. Raises on error. |
| `data_get` | `() -> Hash` | Get entity data. |
| `data_set` | `(data)` | Set entity data. |
| `match_get` | `() -> Hash` | Get entity match criteria. |
| `match_set` | `(match)` | Set entity match criteria. |
| `make` | `() -> Entity` | Create a new instance with the same options. |
| `get_name` | `() -> String` | Return the entity name. |

### Result shape

Entity operations return the entity, and `list` an `Array` of entities, one
per record; an entity's `data_get` reads its record. On failure they raise a
`ObsidianError` (a `StandardError` subclass), so wrap calls in
`begin`/`rescue` where you need to handle errors.

The `direct` escape hatch is the exception: it never raises and instead
returns a result `Hash` with these keys:

| Key | Type | Description |
| --- | --- | --- |
| `ok` | `Boolean` | `true` if the HTTP status is 2xx. |
| `status` | `Integer` | HTTP status code. |
| `headers` | `Hash` | Response headers. |
| `data` | `any` | Parsed JSON response body. |
| `err` | `Error` | Present when `ok` is `false`. |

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

Create an instance: `active = client.Active`

#### Operations

| Method | Description |
| --- | --- |
| `load(match)` | Load a single entity by match criteria. |
| `create(data)` | Create a new entity with the given data. |
| `update(data)` | Update an existing entity. |
| `patch(data)` | Change part of an existing entity. |
| `remove(match)` | Remove the matching entity. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `content` | `String` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `Boolean` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `Hash` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `ifMatch` | `String` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `String` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `Boolean` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `String` | Which part of the target the operation acts on (default `content`). |
| `target` | `Object` | The node to edit. |
| `targetType` | `String` | The kind of node to edit. |
| `value` | `Object` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `Integer` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

#### Example: Load

```ruby
# load returns the ENTITY — call data_get for the Active record (raises on error).
active = client.Active.load()
```

#### Example: Create

```ruby
active = client.Active.create({
  "operation" => "example_operation", # String
  "target" => "example_target", # Object
  "targetType" => "example_targetType", # String
})
```


### Command

Create an instance: `command = client.Command`

#### Operations

| Method | Description |
| --- | --- |
| `list(match)` | List entities matching the criteria. |
| `create(data)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `String` |  |
| `name` | `String` |  |

#### Example: List

```ruby
# list returns an Array of Command entities, one per record (raises on error).
command_list = client.Command.list
command_list.each { |item| puts item.data_get }
```

#### Example: Create

```ruby
command = client.Command.create({
  "id" => "example_id", # String
})
```


### Mcp

Create an instance: `mcp = client.Mcp`

#### Operations

| Method | Description |
| --- | --- |
| `load(match)` | Load a single entity by match criteria. |
| `create(data)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `String` | Request identifier. |
| `jsonrpc` | `String` | JSON-RPC version. |
| `method` | `String` | MCP method to invoke. |
| `params` | `Hash` | Method-specific parameters. |

#### Example: Load

```ruby
# load returns the ENTITY — call data_get for the Mcp record (raises on error).
mcp = client.Mcp.load({ "id" => "mcp_id" })
```

#### Example: Create

```ruby
mcp = client.Mcp.create({
  "jsonrpc" => "example_jsonrpc", # String
  "method" => "example_method", # String
})
```


### ObsidianLocalRest

Create an instance: `obsidian_local_rest = client.ObsidianLocalRest`

#### Operations

| Method | Description |
| --- | --- |
| `load(match)` | Load a single entity by match criteria. |

#### Example: Load

```ruby
# load returns the ENTITY — call data_get for the ObsidianLocalRest record (raises on error).
obsidian_local_rest = client.ObsidianLocalRest.load()
```


### Open

Create an instance: `open = client.Open`

#### Operations

| Method | Description |
| --- | --- |
| `create(data)` | Create a new entity with the given data. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `id` | `String` |  |

#### Example: Create

```ruby
open = client.Open.create({
  "id" => "example_id", # String
})
```


### Openapi

Create an instance: `openapi = client.Openapi`

#### Operations

| Method | Description |
| --- | --- |
| `load(match)` | Load a single entity by match criteria. |

#### Example: Load

```ruby
# load returns the ENTITY — call data_get for the Openapi record (raises on error).
openapi = client.Openapi.load()
```


### Search

Create an instance: `search = client.Search`

#### Operations

| Method | Description |
| --- | --- |
| `list(match)` | List entities matching the criteria. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `filename` | `String` | Path to the matching file |
| `result` | `Object` |  |

#### Example: List

```ruby
# list returns an Array of Search entities, one per record (raises on error).
search_list = client.Search.list
search_list.each { |item| puts item.data_get }
```


### System

Create an instance: `system = client.System`

#### Operations

| Method | Description |
| --- | --- |
| `load(match)` | Load a single entity by match criteria. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `authenticated` | `Boolean` | Is your current request authenticated? |
| `ok` | `String` | 'OK' |
| `service` | `String` | 'Obsidian Local REST API' |
| `versions` | `Hash` |  |

#### Example: Load

```ruby
# load returns the ENTITY — call data_get for the System record (raises on error).
system = client.System.load()
```


### Tag

Create an instance: `tag = client.Tag`

#### Operations

| Method | Description |
| --- | --- |
| `list(match)` | List entities matching the criteria. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `count` | `Float` | Number of times this tag is used across the vault. |
| `name` | `String` | Tag name without the leading `#`. |

#### Example: List

```ruby
# list returns an Array of Tag entities, one per record (raises on error).
tag_list = client.Tag.list
tag_list.each { |item| puts item.data_get }
```


### Vault

Create an instance: `vault = client.Vault`

#### Operations

| Method | Description |
| --- | --- |
| `list(match)` | List entities matching the criteria. |
| `load(match)` | Load a single entity by match criteria. |
| `create(data)` | Create a new entity with the given data. |
| `update(data)` | Update an existing entity. |
| `patch(data)` | Change part of an existing entity. |
| `remove(match)` | Remove the matching entity. |

#### Fields

| Field | Type | Description |
| --- | --- | --- |
| `content` | `String` | String payload: a heading/block body or label, a new block id for a block `marker` rename (letters, numbers, hyphens, and underscores only), or a new frontmatter key name for a frontmatter `marker` rename. |
| `createTargetIfMissing` | `Boolean` | Create the target (heading path, block id, or frontmatter key) if it does not already exist. |
| `destination` | `Hash` | For a heading move (operation `replace`, scope `parent`): where the section is re-parented. |
| `files` | `Array` |  |
| `id` | `String` |  |
| `ifMatch` | `String` | Optimistic-concurrency token (the `version` from a prior document map). |
| `operation` | `String` | What happens to the scoped span: replace it, insert before (`prepend`) or after (`append`), or `delete` it. |
| `rejectIfContentPreexists` | `Boolean` | Fail a `prepend`/`append` when the string content already appears in the target span (makes those operations idempotent on retry). |
| `scope` | `String` | Which part of the target the operation acts on (default `content`). |
| `target` | `Object` | The node to edit. |
| `targetType` | `String` | The kind of node to edit. |
| `value` | `Object` | Structured JSON payload: a frontmatter value (any JSON — string, number, boolean, array, object, null; for `prepend`/`append` this merges: list concat, dict merge, string concat), or table rows on a `block` target's `content` cell (a 2-D… |
| `within` | `Integer` | Refines a heading target to one of the section's direct-body top-level blocks (a paragraph, list, table, code fence, blockquote, …): 0 is the first block in document order, and a negative index counts from the end (-1 = last). |

#### Example: Load

```ruby
# load returns the ENTITY — call data_get for the Vault record (raises on error).
vault = client.Vault.load({ "id" => "vault_id" })
```

#### Example: List

```ruby
# list returns an Array of Vault entities, one per record (raises on error).
vault_list = client.Vault.list
vault_list.each { |item| puts item.data_get }
```

#### Example: Create

```ruby
vault = client.Vault.create({
  "id" => "example_id", # String
  "operation" => "example_operation", # String
  "target" => "example_target", # Object
  "targetType" => "example_targetType", # String
})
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

Features are the extension mechanism. A feature is a Ruby class
with hook methods named after pipeline stages (e.g. `PrePoint`,
`PreSpec`). Each method receives the context.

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

### Data as hashes

The Ruby SDK uses plain Ruby hashes throughout rather than typed
objects. This mirrors the dynamic nature of the API and keeps the
SDK flexible: code that works with the hashes needs no regeneration
when the API schema changes. The typed models in
`Obsidian_types.rb` follow the schema only when the SDK is
regenerated.

The entity classes and the typed models are declared under the
`Obsidian` module, and the vendored struct library is
`ObsidianStruct`, so SDKs generated for different APIs load
into one process side by side.

Use `Helpers.to_map()` to safely validate that a value is a hash.

### Module structure

```
rb/
├── Obsidian_sdk.rb       -- Main SDK module
├── config.rb                  -- Configuration
├── schema.rb                  -- Generated option + entity specs
├── features.rb                -- Feature factory
├── core/                      -- Core types and context
├── entity/                    -- Entity implementations
├── feature/                   -- Feature implementations
├── utility/                   -- Utility functions and struct library
└── test/                      -- Test suites
```

The main module (`Obsidian_sdk`) exports the SDK class
and test helper. Import entity or utility modules directly only
when needed.

### Entity state

Entity instances are stateful. After a successful `list`, the entity
stores the returned data and match criteria internally.

```ruby
search = client.Search
search.list()

# search.data_get now returns the search data from the last list
# search.match_get returns the last match criteria
```

Call `make` to create a fresh instance with the same configuration
but no stored state.

### Direct vs entity access

The entity interface handles URL construction, parameter placement,
and response parsing automatically. Use it for the operations each
entity declares.

`direct` gives full control over the HTTP request. Use it for
non-standard endpoints, bulk operations, or any path not modelled as
an entity. `prepare` builds the request without sending it — useful
for debugging or custom transport.


## Full Reference

See [REFERENCE.md](REFERENCE.md) for complete API reference
documentation including all method signatures, entity field schemas,
and detailed usage examples.
