---
name: obsidian-sdk
description: "Call the Local REST API for Obsidian API through its generated SDK in C, Go, Lua, PHP, Python, Ruby, TypeScript: build a client, test offline with the mock client, and use its entities (Active, Command, Mcp, ObsidianLocalRest, Open, Openapi, Search, System, Tag, Vault). Use when writing or changing code that calls this API."
---

# Obsidian SDK

The Obsidian Local REST API with MCP plugin gives you two ways to interact with your Obsidian vault programmatically:

## Set up

- C (`c/`): install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. The test client is `test_sdk(NULL, NULL)`.
- Go (`go/`): install it with `go get github.com/voxgig-sdk/obsidian-sdk/go@latest`. The test client is `sdk.Test()`.
- Lua (`lua/`): install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. The test client is `sdk.test()`.
- PHP (`php/`): install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. The test client is `ObsidianSDK::test()`.
- Python (`py/`): install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. The test client is `ObsidianSDK.test()`.
- Ruby (`rb/`): install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. The test client is `ObsidianSDK.test`.
- TypeScript (`ts/`): install it from the release tag at https://github.com/voxgig-sdk/obsidian-sdk/tags. The test client is `ObsidianSDK.test()`.

## Rules

- Every entity operation returns the entity, not plain data: `list`
  returns one entity per record, and the record is read through the
  entity's data accessor.
- The test client answers from an in-memory mock, with no network and no
  credentials, so a first test needs neither.
- The client's direct method sends a request to a route no entity
  covers, and its prepare method builds the request without sending it.

## Entities

### Active

| Operation | Method | Route |
| --- | --- | --- |
| `load` | GET | `/active/` |
| `create` | POST | `/active/` |
| `update` | PUT | `/active/` |
| `patch` | PATCH | `/active/` |
| `remove` | DELETE | `/active/` |

### Command

| Operation | Method | Route |
| --- | --- | --- |
| `list` | GET | `/commands/` |
| `create` | POST | `/commands/{commandId}/` |

### Mcp

| Operation | Method | Route |
| --- | --- | --- |
| `load` | GET | `/mcp/` |
| `create` | POST | `/mcp/` |

### ObsidianLocalRest

| Operation | Method | Route |
| --- | --- | --- |
| `load` | GET | `/obsidian-local-rest-api.crt` |

### Open

| Operation | Method | Route |
| --- | --- | --- |
| `create` | POST | `/open/{filename}` |

### Openapi

| Operation | Method | Route |
| --- | --- | --- |
| `load` | GET | `/openapi.yaml` |

### Search

| Operation | Method | Route |
| --- | --- | --- |
| `list` | POST | `/search/` |

### System

| Operation | Method | Route |
| --- | --- | --- |
| `load` | GET | `/` |

### Tag

| Operation | Method | Route |
| --- | --- | --- |
| `list` | GET | `/tags/` |

### Vault

| Operation | Method | Route |
| --- | --- | --- |
| `list` | GET | `/vault/` |
| `load` | GET | `/vault/{filename}` |
| `create` | POST | `/vault/{filename}` |
| `update` | PUT | `/vault/{filename}` |
| `patch` | PATCH | `/vault/{filename}` |
| `remove` | DELETE | `/vault/{filename}` |

## Reference

Each language directory holds its own README.md, REFERENCE.md and SKILL.md.
