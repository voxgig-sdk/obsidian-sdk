# Typed models for the Obsidian SDK.
#
# GENERATED from the API model: main.kit.entity.<e>.fields{} and per-op
# params (op.<name>.points[].g.params[]). Field/param types come from the
# canonical type sentinels via @voxgig/sdkgen canonToType (source of truth:
# @voxgig/apidef VALID_CANON). Do not edit by hand.
#
# These are TypedDicts, not dataclasses: the SDK ops return/accept plain dicts
# at runtime, and a TypedDict IS a dict shape, so the types match the runtime.
# Optional (req:false) keys are modelled as TypedDict key-optionality
# (total=False), split into a required base + total=False subclass when a type
# has both required and optional keys.

from __future__ import annotations

from typing import TypedDict, Any


class ActiveRequired(TypedDict):
    operation: str
    target: Any
    targetType: str


class Active(ActiveRequired, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    ifMatch: str
    rejectIfContentPreexists: bool
    scope: str
    value: Any
    within: int


class ActiveLoadMatch(TypedDict, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    ifMatch: str
    operation: str
    rejectIfContentPreexists: bool
    scope: str
    target: Any
    targetType: str
    value: Any
    within: int


class ActiveCreateDataRequired(TypedDict):
    operation: str
    target: Any
    targetType: str


class ActiveCreateData(ActiveCreateDataRequired, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    ifMatch: str
    rejectIfContentPreexists: bool
    scope: str
    value: Any
    within: int


class ActiveUpdateData(TypedDict):
    pass


class ActivePatchData(TypedDict, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    ifMatch: str
    operation: str
    rejectIfContentPreexists: bool
    scope: str
    target: Any
    targetType: str
    value: Any
    within: int


class ActiveRemoveMatch(TypedDict, total=False):
    permanent: str


class Command(TypedDict, total=False):
    id: str
    name: str


class CommandListMatch(TypedDict, total=False):
    id: str
    name: str


class CommandCreateDataRequired(TypedDict):
    id: str


class CommandCreateData(CommandCreateDataRequired, total=False):
    name: str


class McpRequired(TypedDict):
    jsonrpc: str
    method: str


class Mcp(McpRequired, total=False):
    id: str
    params: dict


class McpLoadMatch(TypedDict, total=False):
    id: str
    jsonrpc: str
    method: str
    params: dict


class McpCreateDataRequired(TypedDict):
    jsonrpc: str
    method: str


class McpCreateData(McpCreateDataRequired, total=False):
    id: str
    params: dict


class ObsidianLocalRest(TypedDict):
    pass


class ObsidianLocalRestLoadMatch(TypedDict):
    pass


class Open(TypedDict, total=False):
    id: str


class OpenCreateDataRequired(TypedDict):
    id: str


class OpenCreateData(OpenCreateDataRequired, total=False):
    new_leaf: bool


class Openapi(TypedDict):
    pass


class OpenapiLoadMatch(TypedDict):
    pass


class Search(TypedDict):
    filename: str
    result: Any


class SearchListMatch(TypedDict, total=False):
    filename: str
    result: Any


class SearchCreateDataRequired(TypedDict):
    query: str
    filename: str
    result: Any


class SearchCreateData(SearchCreateDataRequired, total=False):
    context_length: float


class System(TypedDict, total=False):
    authenticated: bool
    ok: str
    service: str
    versions: dict


class SystemLoadMatch(TypedDict, total=False):
    authenticated: bool
    ok: str
    service: str
    versions: dict


class Tag(TypedDict, total=False):
    count: float
    name: str


class TagListMatch(TypedDict, total=False):
    count: float
    name: str


class VaultRequired(TypedDict):
    operation: str
    target: Any
    targetType: str


class Vault(VaultRequired, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    files: list
    id: str
    ifMatch: str
    rejectIfContentPreexists: bool
    scope: str
    value: Any
    within: int


class VaultLoadMatch(TypedDict):
    id: str


class VaultListMatch(TypedDict, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    files: list
    id: str
    ifMatch: str
    operation: str
    rejectIfContentPreexists: bool
    scope: str
    target: Any
    targetType: str
    value: Any
    within: int


class VaultCreateDataRequired(TypedDict):
    id: str
    operation: str
    target: Any
    targetType: str


class VaultCreateData(VaultCreateDataRequired, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    files: list
    ifMatch: str
    rejectIfContentPreexists: bool
    scope: str
    value: Any
    within: int


class VaultUpdateData(TypedDict):
    id: str


class VaultPatchDataRequired(TypedDict):
    id: str


class VaultPatchData(VaultPatchDataRequired, total=False):
    content: str
    createTargetIfMissing: bool
    destination: dict
    ifMatch: str
    operation: str
    rejectIfContentPreexists: bool
    scope: str
    target: Any
    targetType: str
    value: Any
    within: int


class VaultRemoveMatchRequired(TypedDict):
    id: str


class VaultRemoveMatch(VaultRemoveMatchRequired, total=False):
    permanent: str
