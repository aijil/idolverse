import type { IdolState } from "./types/idol";
import type { IdentityId } from "./types/identity";


export interface IdolIdentity {

    id:IdentityId;

    name:string;

    description:string;


    // 初始资源影响
    resources:{

        brandChance:number;

        varietyChance:number;

        globalChance:number;

    };


    // 初始粉丝结构影响

    fanBonus:{

        core:number;

        casual:number;

        visual:number;

        talent:number;

    }

}



export function generateIdentity(
    idol:IdolState
):IdolIdentity{


    const scores=[
        {
            id:"luxury_femme" as const,
            name:"Luxury Femme",
            description:
            "高级感与女性魅力并存的偶像路线",
            score:
            idol.elegant*0.6+
            idol.sexy*0.4,
            resources:{
                brandChance:20,
                varietyChance:5,
                globalChance:10
            },
            fanBonus:{
                core:10,
                casual:5,
                visual:20,
                talent:5
            }
        },


        {
            id:"fresh_youth" as const,
            name:"Fresh Youth",
            description:
            "青春自然、具有亲和力的大众偶像路线",
            score:
            idol.fresh*0.6+
            idol.cute*0.4,
            resources:{
                brandChance:5,
                varietyChance:20,
                globalChance:10
            },
            fanBonus:{
                core:10,
                casual:20,
                visual:10,
                talent:5
            }
        },


        {
            id:"performance_idol" as const,
            name:"Performance Idol",
            description:
            "依靠舞台实力获得认可的表演型偶像",
            score:
            idol.chic*0.5+
            idol.quirky*0.5,
            resources:{
                brandChance:5,
                varietyChance:5,
                globalChance:20
            },
            fanBonus:{
                core:15,
                casual:10,
                visual:5,
                talent:20
            }
        }

    ];


    return scores.sort(
        (a,b)=>b.score-a.score
    )[0];

}
