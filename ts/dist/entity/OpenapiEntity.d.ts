import { ObsidianEntityBase } from '../ObsidianEntityBase';
import type { ObsidianSDK } from '../ObsidianSDK';
import type { Control } from '../types';
import type { Openapi, OpenapiLoadMatch } from '../ObsidianTypes';
declare class OpenapiEntity extends ObsidianEntityBase<Openapi> {
    constructor(client: ObsidianSDK, entopts: any);
    make(this: OpenapiEntity): OpenapiEntity;
    load(this: any, reqmatch?: OpenapiLoadMatch, ctrl?: Control): Promise<OpenapiEntity>;
}
export { OpenapiEntity };
