
import { useState, useEffect } from "react"
import { Fragment } from "react";
import {
  ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";

const getWinrateColor = (wr) => {
  if (wr >= 60) return "text-[#37aae3]";   //blue
  if (wr >= 50) return "text-[#9CA3AF]";   // neutral
  if (wr >= 45) return "text-[#fbbf24]";   // amber
  return "text-[#a94048]";                 // below that (default gray)
};

const getKdaColor = (kda) => {
  const value = Number(kda);
  if (value >= 3) return "text-[#37aae3]";   // great (blue)
  if (value >= 1.5) return "text-[#9CA3AF]"; // decent (grey)
  if (value >= 0) return "text-[#a94048]"; // decent (red)
  return "text-[#8d9aa7]";                   // below that (default gray)
};

function OverviewTab({player,queueFilter,gameCount}){
    const BASEURL = "http://127.0.0.1:5000"

    const [ddVersion, setDdVersion] = useState('')
    const [gameStatBar,setGameStatBar] = useState(null)
    const [championPoolStats,setChampionPoolStats] = useState(null)
    const [matchupStats,setMatchupStats] = useState(null)
    const [patchStats,setPatchStats] = useState(null)
    const cell = "bg-[#0c1620] p-2 flex items-center";


    useEffect(()=>{
        async function loadStats(){
            const res = await fetch(`${BASEURL}/api/overview/gamestatbar/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setGameStatBar(data)
        }
        loadStats()
    },[player.puuid, queueFilter, gameCount])

    useEffect(()=>{
        async function loadChampionPoolStats(){
            const res = await fetch(`${BASEURL}/api/overview/championpoolstats/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setChampionPoolStats(data)
        }
        loadChampionPoolStats()
    },[player.puuid, queueFilter, gameCount])

    useEffect(()=>{
        async function loadMatchupStats(){
            const res = await fetch(`${BASEURL}/api/overview/matchupstats/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setMatchupStats(data)
        }
        loadMatchupStats()
    },[player.puuid, queueFilter, gameCount])

    useEffect(()=>{
        async function loadPatchStats(){
            const res = await fetch(`${BASEURL}/api/overview/patchstats/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setPatchStats(data)
        }
        loadPatchStats()
    },[player.puuid, queueFilter, gameCount])


    useEffect(() => {
        async function loadVersion(){
            const res = await fetch("https://ddragon.leagueoflegends.com/api/versions.json")
            const versions = await res.json()
            setDdVersion(versions[0])
        }
        loadVersion()
    }, [])


    if (!gameStatBar || !championPoolStats || !matchupStats || !patchStats) return <p>Loading...</p>;
        if (championPoolStats.length === 0) {
        return (
            <div className="min-h-screen w-full">
                <hr className="my-6 border-t border-[#202d3a]" />
                <div className="bg-[#0c1620] border border-[#202d3a] rounded p-8 text-center">
                    <p className="font-sans text-[#8d9aa7]">
                        No completed games in this queue. Try another filter or load more games.
                    </p>
                </div>
            </div>
        );
    }

    const chartData = [...patchStats].sort((a, b) => {
        const [aMaj, aMin] = a.patchVersion.split(".").map(Number);
        const [bMaj, bMin] = b.patchVersion.split(".").map(Number);
        return aMaj - bMaj || aMin - bMin;
    });
    return(<>
        <div className="min-h-screen w-full gap-4">
            <hr className="my-6 border-t border-[#202d3a]" />

            <div className="bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden grid grid-cols-2 md:grid-cols-6 gap-px mb-4">
                <div className="p-4 bg-[#0c1620]">
                    <p className="font-display text-[#8d9aa7]">RECORD</p>
                    <p className="font-display text-2xl">{gameStatBar?.["wins"]}W {gameStatBar?.["losses"]}L</p>
                    <p className="font-sans text-[#8d9aa7] text-xs">50 games</p>
                </div>
                <div className="p-4 bg-[#0c1620]">
                    <p className="font-display text-[#8d9aa7]">WINRATE</p>
                    <p className={`font-display text-2xl ${getWinrateColor(gameStatBar?.["winrate"])}`}>{gameStatBar?.["winrate"]}%</p>
                </div>
                <div className="p-4 bg-[#0c1620]"> 
                    <p className="font-display text-[#8d9aa7]">KDA</p>
                    <p className={`font-display text-2xl ${getKdaColor(gameStatBar?.["kda"])} `}>{gameStatBar?.["kda"]}</p>
                    <p className="font-sans text-[#8d9aa7] text-xs">{gameStatBar?.["averageKills"]} / {gameStatBar?.["averageDeaths"]} / {gameStatBar?.["averageAssists"]}</p>
                </div>
                <div className="p-4 bg-[#0c1620]">
                    <p className="font-display text-[#8d9aa7]">CS / MIN</p>
                    <p className="font-display text-2xl">{gameStatBar?.["csPerMinute"]}</p>
                </div>
                <div className="p-4 bg-[#0c1620]">
                    <p className="font-display text-[#8d9aa7]">Kill participation</p>
                    <p className="font-display text-2xl">{gameStatBar?.["killParticipation"]}%</p>
                </div>
                <div className="p-4 bg-[#0c1620]">
                    <p className="font-display text-[#8d9aa7]">Vision / MIN</p>
                    <p className="font-display text-2xl">{gameStatBar?.["visionPerMinute"]}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-4 mb-4">
                <div className="grid grid-cols-1 grid-rows-[auto_1fr] bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px">
                    <div className="flex flex-col gap-2 bg-[#0c1620] p-4">
                        <p className="font-display text-[white]">CHAMPION POOL</p>
                        <p className="font-sans text-xs text-[#8d9aa7]">Select a champion for matchups, builds, duration and trend.</p>
                    </div>
                        <div className="grid grid-cols-[2fr_1fr_2fr_1fr_1fr] gap-y-px bg-[#202d3a]">
                            {/* Header */}
                            <div className={`${cell} justify-start`}><p className="font-display text-[#8d9aa7]">Champion</p></div>
                            <div className={`${cell} justify-end`}><p className="font-display text-[#8d9aa7]">Games</p></div>
                            <div className={`${cell} justify-start`}><p className="font-display text-[#8d9aa7]">WR</p></div>
                            <div className={`${cell} justify-end`}><p className="font-display text-[#8d9aa7]">KDA</p></div>
                            <div className={`${cell} justify-end`}><p className="font-display text-[#8d9aa7]">CS/m</p></div>

                            {/* Rows */}
                            {championPoolStats.map(i => (
                                <Fragment key={i.championName}>
                                <div className={`${cell} justify-start gap-2`}>
                                    {ddVersion && (
                                        <img
                                            src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${i.championName}.png`}
                                            alt={i.championName}
                                            className="h-10 w-10 rounded border border-[#202d3a]"
                                        />
                                    )}
                                    <p className="font-display font-normal text-white">{i.championName}</p>

                                </div>
                                <div className={`${cell} justify-end`}>
                                    <p className="font-display text-white">{i.games}</p>
                                </div>
                                <div className={`${cell} justify-start gap-2`}>
                                    <p className={`font-display ${getWinrateColor(i.winrate)}`}>{i.winrate}%</p>
                                    <div className="flex h-1.5 w-24 rounded-full overflow-hidden bg-[#a94048]">
                                        <div
                                        className="h-full bg-[#37aae3]"
                                        style={{ width: `${i.winrate}%` }}
                                        />
                                    </div>
                                </div>
                                <div className={`${cell} justify-end`}>
                                    <div className="flex flex-col items-end">
                                    <p className={`font-display ${getKdaColor(i.kda)}`}>{i.kda.toFixed(2)}</p>
                                    <p className="font-display text-xs text-[#8d9aa7]">
                                        {i.averageKills}/{i.averageDeath}/{i.averageAssists}
                                    </p>
                                    </div>
                                </div>
                                <div className={`${cell} justify-end`}>
                                    <p className="font-display text-white">{i.averageCSperMinute.toFixed(1)}</p>
                                </div>
                                </Fragment>
                            ))}
                        </div>
                </div>
                <div className="flex flex-col gap-px bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden">
                    <div className="grid grid-cols-1 gap-px bg-[#202d3a]">
                        <div className="bg-[#0c1620] p-4 gap-2 flex flex-col">
                            <p className="font-display text-[white]">PROBLEM MATCHUPS</p>
                            <p className="font-sans text-xs text-[#8d9aa7]">Lane opponents you struggle against regardless of what you play (2+ games).</p>
                        </div>
                        {matchupStats.map(i => (
                            <Fragment key={i.championName}>
                                <div className=" bg-[#0c1620] flex flex-row gap-2 items-center">
                                    <div className="p-3 flex shrink-0">
                                        {ddVersion && (
                                            <img
                                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${i.championName}.png`}
                                                alt={i.championName}
                                                className="h-10 w-10 shrink-0 rounded border border-[#202d3a]"
                                            />
                                        )}
                                    </div>
                                    <div className="flex flex-col items-start gap-1 w-full mr-4">
                                        <div className="flex flex-row justify-between w-full">
                                            <p className="font-display">{i.championName}</p>
                                            <p className={`font-display ${getWinrateColor(i.winrate)}`}>{i.winrate}%</p>
                                        </div>
                                        <div className="h-1.5 w-full rounded-full overflow-hidden bg-[#a94048]">
                                             <div
                                                className="h-full bg-[#37aae3]"
                                                style={{ width: `${i.winrate}%` }}
                                            />
                                        </div>
                                        <div>
                                            <p className="font-sans text-xs text-[#8d9aa7]">{i.yourWins}W{i.yourLosses} • your KDA {i.kda.toFixed(2)}</p>
                                        </div>
                                    </div>
                                </div>
                                
                            </Fragment>
                        ))}
                    </div>
                    <div className="flex-1 bg-[#0c1620]" />
                </div>
            </div>
            <div className="bg-[#202d3a] border border-[#202d3a] rounded gap-px grid grid-cols-1">
                <div className="flex flex-col gap-2 bg-[#0c1620] p-4">
                    <p className="font-display text-[white]">PATCH IMPACT</p>
                    <p className="font-sans text-xs text-[#8d9aa7]">How your results shifted across game patches.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[1.3fr_1fr]">
                    <div className="bg-[#0c1620] p-4 h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={chartData}>
                                <CartesianGrid vertical={false} stroke="#202d3a"/>

                                <XAxis
                                    dataKey="patchVersion"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#8d9aa7", fontSize: 12 }}
                                />

                                {/* Left axis: winrate */}
                                <YAxis
                                    yAxisId="left"
                                    domain={[0,100]}
                                    tickFormatter={(v) => `${v}%`}
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#8d9aa7", fontSize: 12 }}
                                
                                />

                                {/* right axis: games */}
                                <YAxis
                                    yAxisId="right"
                                    orientation="right"
                                    domain={[0,(max)=> Math.ceil(max/15)*15]}
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#8d9aa7", fontSize: 12 }}
                                />
                                
                                <Tooltip
                                    contentStyle={{ background: "#0c1620", border: "1px solid #202d3a" }}
                                    labelStyle={{ color: "#8d9aa7" }}
                                    cursor={false}
                                />

                                <Bar
                                    yAxisId="right"
                                    dataKey="games"
                                    fill="#4b5a6a"
                                    radius={[2, 2, 0, 0]}
                                    barSize={128}
                                />

                                <Line
                                yAxisId="left"
                                dataKey="winrate"
                                type="monotone"
                                stroke="#e0b85a"
                                strokeWidth={2}
                                dot={{ r: 5, fill: "#fff", stroke: "#e0b85a", strokeWidth: 2 }}
                            />
                                

                            </ComposedChart>
                        </ResponsiveContainer>
                        
                    </div>

                    <div className="bg-[#0c1620]">
                        <div className="grid grid-cols-[1fr_1fr_1fr_1fr_2.5fr] md:grid-cols-[2fr_1fr_1fr_1fr_2fr] gap-y-px bg-[#202d3a]">
                        {/* Header */}
                            <div className={`${cell} justify-start`}><p className="font-display text-[#8d9aa7]">PATCH</p></div>
                            <div className={`${cell} justify-end`}><p className="font-display text-[#8d9aa7]">GAMES</p></div>
                            <div className={`${cell} justify-end`}><p className="font-display text-[#8d9aa7]">WR</p></div>
                            <div className={`${cell} justify-end`}><p className="font-display text-[#8d9aa7]">KDA</p></div>
                            <div className={`${cell} justify-start`}><p className="font-display text-[#8d9aa7]">MOST PLAYED</p></div>

                        {/* Rows */}
                            {patchStats.map((i =>  
                                <Fragment key={i.patchVersion}>
                                        <div className={`${cell} justify-start`}>
                                            <p className="font-display text-[#8d9aa7]">{i.patchVersion}</p>
                                        </div>
                                        <div className={`${cell} justify-end`}>
                                            <p className="font-display text-[#8d9aa7]">{i.games}</p>
                                        </div>
                                        <div className={`${cell} justify-end`}>
                                            <p className="font-display text-[#8d9aa7]">{i.winrate}</p>
                                        </div>
                                        <div className={`${cell} justify-end`}>
                                            <p className="font-display text-[#8d9aa7]">{i.kda}</p>
                                        </div>
                                        <div className={`${cell} justify-start gap-2`}>
                                            {ddVersion && i.champions_played.map((c)=>(
                                                <img
                                                    src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${c.championName}.png`}
                                                    alt={c.championName}
                                                    className="h-8 w-8 rounded border border-[#202d3a]"
                                                    key={c.championName}
                                                />
                                            ))}
                                        </div>
                                </Fragment>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    
    
    </>)
}

export default OverviewTab