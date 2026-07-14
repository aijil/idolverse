import type { FanState } from "./fan";
import type { IdolState } from "./idol";
import type { PublicState } from "./public";
import type { ResourceState } from "./resource";
import type { TimeState } from "./time";
import type { WorldState } from "./world";
import type { EventState } from "./event";
import type { ProjectState } from "./project";
import type { EngagementState } from "./engagement";
import type { CharismaState } from "./charisma";

export interface GameState {
    idol: IdolState;
    fans: FanState;
    public: PublicState;
    resources: ResourceState;
    world: WorldState;
    time: TimeState;
    projects: ProjectState;
    engagement: EngagementState;
    events: EventState;
    charisma: CharismaState;
}
