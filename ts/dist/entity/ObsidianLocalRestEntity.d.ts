import { ObsidianEntityBase } from '../ObsidianEntityBase';
import type { ObsidianSDK } from '../ObsidianSDK';
import type { Control } from '../types';
import type { ObsidianLocalRest, ObsidianLocalRestLoadMatch } from '../ObsidianTypes';
declare class ObsidianLocalRestEntity extends ObsidianEntityBase<ObsidianLocalRest> {
    constructor(client: ObsidianSDK, entopts: any);
    make(this: ObsidianLocalRestEntity): ObsidianLocalRestEntity;
    load(this: any, reqmatch?: ObsidianLocalRestLoadMatch, ctrl?: Control): Promise<ObsidianLocalRestEntity>;
}
export { ObsidianLocalRestEntity };
