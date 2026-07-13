import { useState } from "react";
import { generateIdentity } from "../game/identity";
import { useGame } from "../game/GameContext";


function CharacterCreation(){

    const { idol, updateIdol } = useGame();

    const totalPoints = 300;


    const [charisma,setCharisma]=useState({

        sexy:0,
        fresh:0,
        cute:0,
        chic:0,
        elegant:0,
        quirky:0

    });


    const usedPoints =
        Object.values(charisma)
        .reduce((a,b)=>a+b,0);



    // 用共享角色的其余数据补全当前魅力配置。
    const testIdol = { ...idol, ...charisma };


    const identity =
        generateIdentity(testIdol);

    if (idol.creationCompleted) {
        return (
            <section>
                <h2>偶像定位已确认</h2>
                <p>{idol.identity}</p>
            </section>
        );
    }



    return (

        <div>


            <h2>
                创建你的偶像定位
            </h2>


            <p>
                剩余魅力点：
                {totalPoints-usedPoints}
            </p>



            {
                Object.keys(charisma).map((key)=>(


                    <div key={key}>


                        <label>

                            {key}：

                            {
                            charisma[
                            key as keyof typeof charisma
                            ]
                            }

                        </label>


                        <input

                            type="range"

                            min="0"

                            max="100"

                            value={
                                charisma[
                                key as keyof typeof charisma
                                ]
                            }


                            onChange={(e)=>{

                                const value = Number(e.target.value);

                                const keyName =
                                key as keyof typeof charisma;


                                const currentValue =
                                charisma[keyName];


                                const difference =
                                value-currentValue;


                                if(
                                    usedPoints+difference <= totalPoints
                                ){

                                    const nextCharisma = {

                                        ...charisma,

                                        [keyName]:value

                                    };

                                    setCharisma(nextCharisma);
                                    const nextIdol = { ...idol, ...nextCharisma };
                                    const nextIdentity = generateIdentity(nextIdol);
                                    updateIdol({
                                        ...nextIdol,
                                        identity: nextIdentity.name,
                                        identityId: nextIdentity.id,
                                        brandIdentity: nextIdentity.name,
                                    });

                                }

                            }}

                        />


                    </div>


                ))
            }



            <hr />


            <h3>
                你的偶像定位：
            </h3>


            <h2>
                {identity.name}
            </h2>


            <p>
                {identity.description}
            </p>


            <h3>
                初始资源倾向
            </h3>


            <p>
                品牌合作概率：
                {identity.resources.brandChance}%
            </p>


            <p>
                综艺曝光概率：
                {identity.resources.varietyChance}%
            </p>


            <p>
                海外市场潜力：
                {identity.resources.globalChance}%
            </p>

            <button
                type="button"
                disabled={usedPoints !== totalPoints}
                onClick={() => {
                    updateIdol({
                        ...testIdol,
                        identity: identity.name,
                        brandIdentity: identity.name,
                        identityId: identity.id,
                        initialVisual: testIdol.visual,
                        creationCompleted: true,
                    });
                }}
            >
                确认偶像定位
            </button>


        </div>

    )

}


export default CharacterCreation;
