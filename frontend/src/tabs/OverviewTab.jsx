
import { useState, useEffect } from "react"

function OverviewTab({player,queueFilter,gameCount}){
    const BASEURL = "http://127.0.0.1:5000"

    const [gameStatBar,setGameStatBar] = useState(null)

    useEffect(()=>{
        async function loadStats(){
            console.log("ITS WORKING")
            const res = await fetch(`${BASEURL}/api/overview/gamestatbar/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setGameStatBar(data)
        }
        loadStats()
    },[player.puuid, queueFilter, gameCount])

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
                    <p className="font-display text-2xl">{gameStatBar?.["winrate"]}%</p>
                </div>
                <div className="p-4 bg-[#0c1620]">
                    <p className="font-display text-[#8d9aa7]">KDA</p>
                    <p className="font-display text-2xl">{gameStatBar?.["kda"]}</p>
                    <p className="font-sans text-[#8d9aa7] text-xs">{gameStatBar?.["averageKills"]} / {gameStatBar?.["averageDeaths"]} / {gameStatBar?.["averageAssits"]}</p>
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
                <div className="grid grid-col-1 bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px">
                    <div className="flex flex-col gap-2 bg-[#0c1620] p-4">
                        <p className="font-display text-[white]">CHAMPION POOL</p>
                        <p className="font-sans text-xs text-[#8d9aa7]">Select a champion for matchups, builds, duration and trend.</p>
                    </div>
                        <div className="grid grid-cols-3">
                            <div className="flex flex-row gap-2 bg-[#0c1620] p-4 justify-between">
                                <p className="font-display text-[#8d9aa7]">Champion</p>
                                <p className="font-display text-[#8d9aa7]">Games</p>
                            </div>
                            <div className="flex flex-row gap-2 bg-[#0c1620] p-4 justify-between">
                                <p className="font-display text-[#8d9aa7]">WR</p>
                                <p className="font-display text-[#8d9aa7]">KDA</p>
                            </div>
                            <div className="flex flex-row gap-2 bg-[#0c1620] p-4 justify-end">
                                <p className="font-display text-[#8d9aa7]">CS/m</p>
                            </div>
                        </div>
                </div>
                <div className="flex flex-col bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px">
                    <div className="flex flex-col gap-2 bg-[#0c1620] p-4 flex-1">
                        <p className="font-display text-[white]">PROBLEM MATCHUPS</p>
                        <p className="font-sans text-xs text-[#8d9aa7]">Lane opponents you struggle against regardless of what you play (2+ games).</p>
                    </div>
                    
                </div>
            </div>
            <div className="bg-[#202d3a] border border-[#202d3a] rounded gap-px grid grid-cols-1">
                <div className="flex flex-col gap-2 bg-[#0c1620] p-4">
                    <p className="font-display text-[white]">PATCH IMPACT</p>
                    <p className="font-sans text-xs text-[#8d9aa7]">How your results shifted across game patches.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2">
                    <div className="bg-[#0c1620]">

                    </div>

                    <div className="bg-[#0c1620]">
                        <div className="grid grid-cols-[2fr_1fr_1fr_1fr]">
                            <div className="flex flex-row gap-2 bg-[#0c1620] p-4 justify-between">
                                <p className="font-display text-[#8d9aa7]">Patch</p>
                                <p className="font-display text-[#8d9aa7]">Games</p>
                            </div>
                            <div className="flex flex-row gap-2 bg-[#0c1620] p-4 justify-end">
                                <p className="font-display text-[#8d9aa7]">WR</p>
                            </div>
                            <div className="flex flex-row gap-2 bg-[#0c1620] p-4 justify-end">
                                <p className="font-display text-[#8d9aa7]">KDA</p>
                            </div>
                            <div className="flex flex-row gap-2 bg-[#0c1620] p-4 justify-end">
                                <p className="font-display text-[#8d9aa7]">Most played</p>
                            </div>
                        </div>

                    </div>

                </div>
            </div>
        </div>
    
    
    </>)
}

export default OverviewTab