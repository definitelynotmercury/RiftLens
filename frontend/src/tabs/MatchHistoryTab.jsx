// MatchHistoryTab.jsx
import { useState, useEffect , Fragment} from "react"

const SPELL_MAP = {
  1: "SummonerBoost",
  3: "SummonerExhaust",
  4: "SummonerFlash",
  6: "SummonerHaste",
  7: "SummonerHeal",
  11: "SummonerSmite",
  12: "SummonerTeleport",
  13: "SummonerMana",
  14: "SummonerDot",
  21: "SummonerBarrier",
  32: "SummonerSnowball",
};

const RUNE_ICON_MAP = {
  // Precision
  8005: "perk-images/Styles/Precision/PressTheAttack/PressTheAttack.png",
  8008: "perk-images/Styles/Precision/LethalTempo/LethalTempoTemp.png",
  8021: "perk-images/Styles/Precision/FleetFootwork/FleetFootwork.png",
  8010: "perk-images/Styles/Precision/Conqueror/Conqueror.png",

  // Domination
  8112: "perk-images/Styles/Domination/Electrocute/Electrocute.png",
  8128: "perk-images/Styles/Domination/DarkHarvest/DarkHarvest.png",
  9923: "perk-images/Styles/Domination/HailOfBlades/HailOfBlades.png",

  // Sorcery
  8214: "perk-images/Styles/Sorcery/SummonAery/SummonAery.png",
  8229: "perk-images/Styles/Sorcery/ArcaneComet/ArcaneComet.png",
  8230: "perk-images/Styles/Sorcery/PhaseRush/PhaseRush.png",

  // Resolve
  8437: "perk-images/Styles/Resolve/GraspOfTheUndying/GraspOfTheUndying.png",
  8439: "perk-images/Styles/Resolve/VeteranAftershock/VeteranAftershock.png",
  8465: "perk-images/Styles/Resolve/Guardian/Guardian.png",

  // Inspiration
  8351: "perk-images/Styles/Inspiration/GlacialAugment/GlacialAugment.png",
  8360: "perk-images/Styles/Inspiration/UnsealedSpellbook/UnsealedSpellbook.png",
  8369: "perk-images/Styles/Inspiration/FirstStrike/FirstStrike.png",

  // Secondary Tree Styles
  8000: "perk-images/Styles/7201_Precision.png",
  8100: "perk-images/Styles/7200_Domination.png",
  8200: "perk-images/Styles/7202_Sorcery.png",
  8300: "perk-images/Styles/7203_Whimsy.png",
  8400: "perk-images/Styles/7204_Resolve.png",
};



function MatchHistoryTab({player,queueFilter,gameCount}) {

    const BASEURL = "http://127.0.0.1:5000"
    const [ddVersion,setDdVersion] = useState('')
    const [matches, setMatches] = useState(null)
    const [visible, setVisible] = useState(20)
    const maxGames = matches?.length ?? 0

    useEffect(()=>{
        async function loadVersion(){
            const res = await fetch("https://ddragon.leagueoflegends.com/api/versions.json")
            const version = await res.json()
            setDdVersion(version[0])
        }
        loadVersion()
    },[])

    useEffect(()=>{
        let ignore = false
        async function loadMatchHistory(){
            const res = await fetch(`${BASEURL}/api/match_history_tab/history/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            if (!ignore) setMatches(data)
        }
        loadMatchHistory()
        return () => { ignore = true }
    },[player.puuid, queueFilter, gameCount])

    if (!matches) return <div>Loading...</div>

    return (<>
    
    <div className="flex flex-col min-h-screen w-full gap-2">
        <hr className="my-6 border-t border-[#202d3a]" />
        
        {matches.slice(0, visible).map(i=>(
            <Fragment key={i.matchId}>
                <div className={`rounded-md border-l-4 p-4 flex flex-row items-center ${i.win ? "border-blue-500 bg-[#152a3a]" : "border-red-500 bg-[#2a1a22]"} `}>
                    <div className="w-30 gap-1 flex flex-col">
                        <p className={`font-display text-lg ${i.win ? "text-[#37aae3]" :"text-[#a94048]" }`}>{i.queue}</p>
                        <p className="font-sans text-sm text-[#8d9aa7]">{i.timeAgo}</p>
                        <div className="flex gap-1">
                            <p className="font-display text-sm">{i.win ? "Victory" : "Defeat"}  • </p>
                            <p className="font-display text-sm text-[#8d9aa7]">{i.duration}</p>
                        </div>
                    </div>
                    <div className="w-40 gap-1 flex">
                        <div className="relative w-fit">
                            <img
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${i.champion}.png`}
                                alt={`${i.champion}`}
                                className="w-15 h-15 shrink-0"
                            />
                             <span className="absolute bottom-0 right-0 bg-black text-white text-xs px-1 rounded">
                                {i.level}
                            </span>
                        </div>
                        <div className="gap-1 flex flex-col">
                            <img
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/spell/${SPELL_MAP[i.spells[0]]}.png`}
                                alt={`${SPELL_MAP[i.spells[0]]}`}
                                className="w-7 h-7 shrink-0 rounded"
                            />
                            <img
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/spell/${SPELL_MAP[i.spells[1]]}.png`}
                                alt={`${SPELL_MAP[i.spells[1]]}`}
                                className="w-7 h-7 shrink-0 rounded"
                            />
                        </div>
                        <div className="gap-1 flex flex-col">
                            <img
                                src={`https://ddragon.leagueoflegends.com/cdn/img/${RUNE_ICON_MAP[i.keystone]}`}
                                alt={`${i.keystone}`}
                                className="w-7 h-7 shrink-0 rounded"
                            />
                            <img
                                src={`https://ddragon.leagueoflegends.com/cdn/img/${RUNE_ICON_MAP[i.secondaryTree]}`}
                                alt={`${i.secondaryTree}`}
                                className="w-7 h-7 shrink-0 rounded"
                            />
                        </div>
                    </div>
                    <div className="w-30 flex flex-col gap-1">
                        <div className="flex gap-1.5 font-display text-lg font-bold">
                            <p>{i.kills}</p>
                            <p className="text-[#5b6875]">/</p>
                            <p className="text-[#e0555f]">{i.deaths}</p>
                            <p className="text-[#5b6875]">/</p>
                            <p>{i.assists}</p>
                        </div>
                        <p className="font-sans text-sm text-[#8d9aa7]">{i.kda.toFixed(2)} KDA</p>
                    </div>
                    <div className="w-10 flex flex-col gap-1">
                        <p className="font-display text-[#5b6875] text-sm">P/Kill</p>
                        <p className="font-display text-[#5b6875] text-sm">CS</p>
                        <p className="font-display text-[#5b6875] text-sm">vision</p>
                    </div>
                    <div className="w-20 flex flex-col gap-1">
                        <p className="font-display text-sm">{i.kp}%</p>
                        <p className="font-display text-sm">{i.cs}({i.csPerMin})</p>
                        <p className="font-display text-sm">{i.vision}</p>
                    </div>
                    <div className="w-80 flex flex-row gap-1">
                        {i.items.map((item,slot) =>(
                            item === 0
                            ? <div key={slot} className="w-7 h-7 shrink-0 rounded bg-black/30" />
                            : <img 
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/item/${item}.png`}
                                alt={`${item}`}
                                className="w-7 h-7 shrink-0 rounded"
                            />
                        ))}
                        <img 
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/item/${i.trinket}.png`}
                                alt={`${i.trinket}`}
                                className="w-7 h-7 shrink-0 rounded"
                            />
                    </div>
                    <div className="w-35 flex flex-col gap-1">
                        {i.teams[0].players.map(p=>(
                            <div className="flex gap-2">
                                <img 
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${p.champion}.png`}
                                alt={`${p.champion}`}
                                className="w-5 h-5 shrink-0"
                                />
                                <p className="font-display text-sm text-[#5b6880]">{p.name}</p>
                            </div>
                        ))}
                    </div>
                    <div className="w-35 flex flex-col gap-1">
                        {i.teams[1].players.map(p=>(
                            <div className="flex gap-2">
                                <img 
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${p.champion}.png`}
                                alt={`${p.champion}`}
                                className="w-5 h-5 shrink-0"
                                />
                                <p className="font-display text-sm text-[#5b6880]">{p.name}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </Fragment>
        ))}
        { visible < maxGames && (
            <button className="w-full rounded-md border border-[#202d3a] bg-[#0c1621] py-3 text-sm text-gray-400 hover:text-gray-200 cursor-pointer" onClick={() => setVisible(prev => prev + 20)}>
                Show more ({maxGames-visible} remaining)
            </button>
        )}
    </div>
    </>)
}
export default MatchHistoryTab