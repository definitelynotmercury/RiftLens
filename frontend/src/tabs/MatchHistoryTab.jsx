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
    const [openIds, setOpenIds] = useState([])
    const [visible, setVisible] = useState(20)
    const maxGames = matches?.length ?? 0
    const COLS = "grid grid-cols-[2fr_1fr_1.5fr_0.7fr_0.7fr_2fr] items-center gap-2 px-4 py-2"


    function toggleMatch(id) {
        setOpenIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id])
    }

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
                <div key={i.matchId} className={`rounded-md border-l-4 overflow-hidden ${i.win ? "border-blue-500" : "border-red-500"}`}>
                    <div className={`relative p-3 pr-10 sm:p-4 sm:pr-10 flex flex-wrap xl:flex-nowrap items-center gap-x-4 gap-y-3 cursor-pointer ${i.win ? "bg-[#152a3a]" : "bg-[#2a1a22]"}`} onClick={() => toggleMatch(i.matchId)}>

                    {/* queue info */}
                    <div className="w-24 xl:w-28 shrink-0 flex flex-col gap-1">
                        <p className={`font-display text-lg ${i.win ? "text-[#37aae3]" : "text-[#a94048]"}`}>{i.queue}</p>
                        <p className="font-sans text-sm text-[#8d9aa7]">{i.timeAgo}</p>
                        <p className="font-display text-sm">
                            {i.win ? "Victory" : "Defeat"} <span className="text-[#8d9aa7]">• {i.duration}</span>
                        </p>
                    </div>

                    {/* champion, spells, runes */}
                    <div className="flex gap-1 shrink-0">
                        <div className="relative w-fit h-fit">
                            <img src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${i.champion}.png`} alt={i.champion} className="w-15 h-15" />
                            <span className="absolute bottom-0 right-0 bg-black text-white text-xs px-1 rounded">{i.level}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                            {i.spells.map((spell, slot) => (
                                <img key={slot} src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/spell/${SPELL_MAP[spell]}.png`} alt={SPELL_MAP[spell]} className="w-7 h-7 rounded" />
                            ))}
                        </div>
                        <div className="flex flex-col gap-1">
                            {[i.keystone, i.secondaryTree].map((rune, slot) => (
                                <img key={slot} src={`https://ddragon.leagueoflegends.com/cdn/img/${RUNE_ICON_MAP[rune]}`} alt={`${rune}`} className="w-7 h-7 rounded" />
                            ))}
                        </div>
                    </div>

                    {/* KDA */}
                    <div className="w-24 shrink-0 flex flex-col gap-1">
                        <div className="flex gap-1.5 font-display text-lg font-bold">
                            <p>{i.kills}</p>
                            <p className="text-[#5b6875]">/</p>
                            <p className="text-[#e0555f]">{i.deaths}</p>
                            <p className="text-[#5b6875]">/</p>
                            <p>{i.assists}</p>
                        </div>
                        <p className="font-sans text-sm text-[#8d9aa7]">{i.kda.toFixed(2)} KDA</p>
                    </div>

                    {/* stats */}
                    <div className="shrink-0 grid grid-cols-[auto_auto] gap-x-3 gap-y-1 font-display text-sm">
                        <p className="text-[#5b6875]">P/Kill</p><p>{i.kp}%</p>
                        <p className="text-[#5b6875]">CS</p><p>{i.cs} ({i.csPerMin})</p>
                        <p className="text-[#5b6875]">Vision</p><p>{i.vision}</p>
                    </div>

                    {/* items and trinket */}
                    <div className="w-full md:w-auto shrink-0 flex gap-1">
                        {[...i.items, i.trinket].map((item, slot) =>
                            item === 0
                                ? <div key={slot} className="w-7 h-7 rounded bg-black/30" />
                                : <img key={slot} src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/item/${item}.png`} alt={`${item}`} className="w-7 h-7 rounded" />
                        )}
                    </div>

                    {/* both teams, wide screens only */}
                    {i.teams.map(team => (
                        <div key={team.side} className="hidden xl:flex w-32 min-w-0 flex-col gap-1">
                            {team.players.map((p, index) => (
                                <div key={index} className="flex gap-2 min-w-0">
                                    <img src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${p.champion}.png`} alt={p.champion} className="w-5 h-5 shrink-0" />
                                    <p className="truncate font-display text-sm text-[#5b6880]">{p.name}</p>
                                </div>
                            ))}
                        </div>
                    ))}

                    <svg className={`absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8d9aa7] transition-transform ${openIds.includes(i.matchId) ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 9l6 6 6-6" />
                    </svg>
                </div>
                {openIds.includes(i.matchId) && (
                <div className="bg-[#0c1621]">
                    {i.teams.map(team => (
                        <div key={team.side} className="border-t border-[#202d3a]">
                            <p className="px-4 py-2 text-sm font-display text-[#8d9aa7]">
                                <span className={team.win ? "text-[#37aae3]" : "text-[#a94048]"}>{team.win ? "Victory" : "Defeat"}</span> • {team.side} • {team.kills} kills
                            </p>

                            <div className="hidden lg:grid grid-cols-[2fr_1fr_1.5fr_0.7fr_0.7fr_2fr] gap-2 px-4 py-2 font-display text-sm text-[#5b6875] uppercase">
                                <p>Player</p><p>KDA</p><p>Damage</p><p>CS</p><p>Vision</p><p>Items</p>
                            </div>

                            {team.players.map((p, index) => (
                                <div key={index} className={`flex flex-wrap items-center gap-x-4 gap-y-2 lg:grid lg:grid-cols-[2fr_1fr_1.5fr_0.7fr_0.7fr_2fr] lg:gap-2 px-4 py-2 border-t border-[#202d3a] font-sans text-sm ${p.isPlayer ? "bg-[#152a3a]" : ""}`}>
                                    <div className="w-full lg:w-auto min-w-0 flex gap-1 items-center">
                                        <img src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${p.champion}.png`} alt={p.champion} className="w-9 h-9 shrink-0" />
                                        <div className="flex flex-col gap-1">
                                            {p.spells.map((spell, slot) => (
                                                <img key={slot} src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/spell/${SPELL_MAP[spell]}.png`} alt={SPELL_MAP[spell]} className="w-4 h-4 rounded" />
                                            ))}
                                        </div>
                                        <img src={`https://ddragon.leagueoflegends.com/cdn/img/${RUNE_ICON_MAP[p.keystone]}`} alt={`${p.keystone}`} className="w-7 h-7 shrink-0" />
                                        <div className="min-w-0">
                                            <p className="truncate">{p.name} <span className="text-[#5b6875]">#{p.tag}</span></p>
                                            <p className="text-[#5b6875]">{p.champion}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <p>{p.kills}/<span className="text-[#e0555f]">{p.deaths}</span>/{p.assists} <span className="text-[#5b6875]">({p.kp}%)</span></p>
                                        <p className="text-[#8d9aa7]">{p.kda.toFixed(2)} KDA</p>
                                    </div>

                                    <div className="w-20 lg:w-auto">
                                        <p>{p.damage.toLocaleString()}<span className="lg:hidden text-[#5b6875]"> dmg</span></p>
                                        <div className="h-1.5 w-4/5 rounded bg-[#202d3a]">
                                            <div className={`h-full rounded ${team.win ? "bg-[#37aae3]" : "bg-[#e0555f]"}`} style={{ width: `${p.damagePct}%` }} />
                                        </div>
                                    </div>

                                    <div>
                                        <p>{p.cs}<span className="lg:hidden text-[#5b6875]"> CS</span></p>
                                        <p className="text-[#8d9aa7]">{p.csPerMin}/m</p>
                                    </div>

                                    <p>{p.vision}<span className="lg:hidden text-[#5b6875]"> vision</span></p>

                                    <div className="w-full lg:w-auto flex flex-wrap gap-1">
                                        {p.items.map((item, slot) =>
                                            item === 0
                                                ? <div key={slot} className="w-6 h-6 rounded bg-black/30" />
                                                : <img key={slot} src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/item/${item}.png`} alt={`${item}`} className="w-6 h-6 rounded" />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            )}
                </div>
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