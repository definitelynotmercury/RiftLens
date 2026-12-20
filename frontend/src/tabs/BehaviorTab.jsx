// BehaviorTab.jsx
import { useState, useEffect,Fragment} from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine, ResponsiveContainer } from "recharts";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const BLOCKS = ["00-03", "03-06", "06-09", "09-12", "12-15", "15-18", "18-21", "21-24"];


function BehaviorTab({player,queueFilter,gameCount}) {
    const BASEURL = "http://127.0.0.1:5000"
    const [ddVer,setDdVer] = useState('')
    const [sessions,setSessions] = useState([])
    const [patterns,setPatterns] = useState(null)
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

    useEffect(()=>{
        async function loadDdver(){
            const res = await fetch("https://ddragon.leagueoflegends.com/api/versions.json")
            const version = await res.json()
            setDdVer(version[0])
            console.log(version[0])
        }
        loadDdver()
    },[])

    useEffect(()=>{
        async function loadSessions(){
            const res = await fetch(`${BASEURL}/api/behaviour_tab/sessions/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}&tz=${tz}`)
            const data = await res.json()
            setSessions(data)
        }
        loadSessions()
    },[player.puuid,queueFilter,gameCount])

    useEffect(()=>{
        async function loadPatterns(){
            const res = await fetch(`${BASEURL}/api/behaviour_tab/patterns/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}&tz=${tz}`)
            const data = await res.json()
            setPatterns(data)
        }
        loadPatterns()
    },[player.puuid,queueFilter,gameCount])

    if (!patterns) return <p>Loading...</p>;
    return (<>
        <div className="min-h-screen w-full gap-4">
            <hr className="my-6 border-t border-[#202d3a]" />
            <div className="bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden grid grid-cols-2 md:grid-cols-6 gap-px mb-4">
                <p>s</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-4 mb-4">
                <div className=" bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px">
                    <p>s</p>
                </div>
                <div className=" bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px">
                    <p>s</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className=" bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px">
                    <div className="bg-[#0c1620] p-4">
                        <p className="font-display text-xl">TIME OF DAY</p>
                        <p className="font-sans text-sm text-[#8d9aa7]">Winrate by weekday and 3-hour block, in your local time.</p>
                    </div>
                    <div className="bg-[#0c1620] p-4">
                        {/* header row */}
                        <div className="flex gap-1 mb-1">
                            <div className="w-10" />
                            <div className="flex-1 grid grid-cols-8 gap-1">
                                {BLOCKS.map((b) => (
                                    <div key={b} className="text-xs text-center text-[#8d9aa7]">{b}</div>
                                ))}
                            </div>
                        </div>
                        {DAYS.map((dayName, day)=>(
                            <div key={dayName} className="flex gap-1 mb-1">
                                 <div className="w-10 text-xs text-[#8d9aa7] flex items-center">{dayName}</div>
                                 <div className="flex-1 grid grid-cols-8 gap-1">
                                    {BLOCKS.map((b, block) => {
                                        const cell = patterns.heatmap.find((c) => c.day === day && c.block === block);
                                        const hue = cell ? 265 - (cell.winrate / 100) * 60 : 0;
                                        const opacity = cell && cell.games < 4 ? 0.55 : 1;
                                        return(
                                            <div key={b} 
                                            className="h-10 rounded bg-[#111d28] text-xs text-center flex flex-col items-center justify-center"
                                            style={cell ? {
                                                backgroundColor: `hsl(${hue}, 45%, 35%)`,
                                                opacity: opacity,
                                            } : undefined}>
                                                {cell && (
                                                    <>
                                                        <span className="text-xs font-bold">{cell.winrate}%</span>
                                                        <span className="text-[10px] text-[#8d9aa7]">{cell.games}G</span>
                                                    </>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px flex flex-col">
                    <div className="bg-[#0c1620] p-4 flex-1">
                        <p className="font-display text-xl">LOSS PATTERNS</p>
                        <p className="font-sans text-sm text-[#8d9aa7]">Winrate of the next game, by losses in a row going into it (within a session).</p>
                        <div className="bg-[#0c1620] p-4">
                            <div className="h-40">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={patterns.byLossesGoingIn}>
                                        <CartesianGrid vertical={false} stroke="#162330" />
                                        <XAxis dataKey="label" />
                                        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} />
                                        <Bar dataKey="winrate" fill="#37aae3" radius={[2, 2, 0, 0]}/>
                                        <ReferenceLine y={50} strokeDasharray="4 4" stroke="#202d3a"/>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="bg-[#0c1620] p-4 flex flex-col gap-3">
                            <p className="font-sans text-sm text-[#8d9aa7]">Winrate by game # in session</p>
                            <div className="flex flex-row gap-2">
                                {patterns.byGameNumber.map( i => (
                                    <Fragment key={i.gameNumber}>
                                        <div className="bg-[#111b27] p-4 w-40 flex flex-col items-center rounded">
                                            <p className="font-sans text-sm text-[#8d9aa7]">{i.gameNumber}</p>
                                            <p>{i.winrate}%</p>
                                            <p className="font-sans text-sm text-[#8d9aa7]">{i.games}G</p>
                                        </div>
                                    </Fragment>
                                ))}
                            </div>
                        </div>
                        
                    </div>
                </div>
            </div>

            <div className="bg-[#202d3a] border border-[#202d3a] rounded overflow-hidden gap-px grid">
                <div className="bg-[#0c1620] p-4">
                    <p className="font-display text-xl">SESSIONS</p>
                    <p className="font-sans text-sm text-[#8d9aa7]">Games grouped when less than an hour passes between them.</p>
                </div>
                {sessions.map(i=>(
                    <Fragment>
                        <div className="bg-[#0c1620] p-4 flex flex-col gap-8 md:flex-row">
                            <div className="w-27">
                                <p className="font-display text-md">{i.date}</p>
                                <p className="font-sans text-xs text-[#8d9aa7]">{i.timeRange}</p>
                            </div>
                            <div className="flex flex-col justify-center">
                                <div className="flex gap-1 w-10 ">
                                    <p className="font-display text-md text-[#37aae3]">{i.wins}W</p>
                                    <p className="font-display text-md text-[#a94048]">{i.losses}L</p>
                                </div>
                            </div>
                            <div className="flex flex-col justify-center">
                                    <div className="flex gap-1.5">
                                        {i.champions.map((c, idx) => (
                                            <div
                                                key={`${c.championName}-${idx}`}
                                                className="relative group"
                                            >
                                                <div
                                                    className={`rounded-md p-1 border-b-4 ${
                                                        c.win
                                                            ? "bg-[#12293b] border-[#37aae3]"
                                                            : "bg-[#2a1a24] border-[#a94048]"
                                                    }`}
                                                >
                                                    <img
                                                        src={`https://ddragon.leagueoflegends.com/cdn/${ddVer}/img/champion/${c.championName}.png`}
                                                        alt={c.championName}
                                                        className="h-8 w-8 rounded-md ring-1 ring-black/60"
                                                    />
                                                </div>

                                                <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#e8e6dc] px-3 py-1.5 text-sm font-medium text-[#1a1f26] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                                                    {c.win ? "Win" : "Loss"} · {c.kda} · {c.time}
                                                    {/* Arrow */}
                                                    <span className="absolute left-1/2 top-full -mt-1 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#e8e6dc]" />
                                                </div>
                                            </div>
                                            
                                        ))}
                                    </div>
                            </div>
                        </div>
                    </Fragment>
                ))}
            </div>
        </div>
    </>)
}
export default BehaviorTab