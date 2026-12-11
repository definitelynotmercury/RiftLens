import { useState, useEffect,Fragment } from "react"
import {
  ResponsiveContainer, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";

function ChampionsTab({player,queueFilter,gameCount}){
    const BASEURL = "http://127.0.0.1:5000"
    const [ddVersion,setDdVersion] = useState('')
    const [championList, setChampionList] = useState([])
    const [summaryStat,setSummaryStat]= useState([])
    const [trendStat,setTrendStat]= useState([])
    const [selectedChampionId, setSelectedChampionId] = useState()

    const WinLossDot = ({ cx, cy, payload }) => {
    if (cx == null || cy == null) return null;
    return <circle cx={cx} cy={cy} r={3} fill={payload.isWin ? "#38a8e8" : "#e8585a"} />;
    };

    const handleClick = (championId) => {
        setSelectedChampionId(championId)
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
        async function loadChampionList(){
            const res = await fetch(`${BASEURL}/api/champions_tab/champions/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setChampionList(data)
            setSelectedChampionId(data[0]?.championId)
        }
        loadChampionList()
    },[player.puuid, queueFilter, gameCount])

    useEffect(()=>{
        if (!selectedChampionId) return
        
        async function loadSummaryStat(){
            const res = await fetch(`${BASEURL}/api/champions_tab/summary/${player.puuid}/${selectedChampionId}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setSummaryStat(data)
        }
        loadSummaryStat()
    },[player.puuid,selectedChampionId,queueFilter,gameCount])

    useEffect(()=>{
        if (!selectedChampionId) return
        
        async function loadTrendStat(){
            const res = await fetch(`${BASEURL}/api/champions_tab/trend/${player.puuid}/${selectedChampionId}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setTrendStat(data)
            console.log(data)
        }
        loadTrendStat()
    },[player.puuid,selectedChampionId,queueFilter,gameCount])



    return(<>
        <div className="min-h-screen w-full">
            <hr className="my-6 border-t border-[#202d3a]" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[0.75fr_3fr] ">
                    <div className="flex flex-col bg-[#202d3a] rounded border border-[#202d3a] gap-px overflow-hidden">
                        {championList.map( i => (
                            <Fragment key={i.championId}>
                                <div className="flex flex-col">
                                        <div  className=" bg-[#0c1620] p-2 items-center flex gap-2" onClick={()=> handleClick(i.championId)}>
                                            <img
                                            src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${i.championName}.png`}
                                            alt={`${i.championName}`}
                                            className="h-8 w-8"
                                        />

                                        <div className="flex flex-col">
                                            <p className="font-display">{i.championName}</p>
                                            <div className="flex flex-row gap-1">
                                                <p className="font-sans text-xs text-[#8d9aa7]">{i.games}G</p>
                                                <p className="font-sans text-xs text-[#8d9aa7]">●</p>
                                                <p className="font-sans text-xs text-[#8d9aa7]">{i.winrate}%</p>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            </Fragment>
                        ))}
                    </div>
                    <div className="flex flex-col gap-3">
                        <div className="bg-[#0c1620] w-full items-center p-3 flex rounded border border-[#202d3a]">
                            <div className="flex flex-col md:flex-row gap-4">
                                <div className="flex flex-row gap-4 items-center">
                                    <img
                                    src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${summaryStat.championName}.png`}
                                    alt={`${summaryStat.championName}`}
                                    className="w-15 h-15 shrink-0"
                                    />
                                    <p className="font-display font-bold text-4xl">{summaryStat.championName}</p>
                                </div>
                                <div className="flex flex-row gap-6 items-start">
                                    <div className="flex flex-col gap-1">
                                        <p className="font-sans text-[#8d9aa7]">GAMES</p>
                                        <p className="font-display text-2xl">{summaryStat.games}</p>
                                        <p className="font-sans text-sm text-[#8d9aa7]">{summaryStat.wins}W {summaryStat.losses}L</p>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="font-sans text-[#8d9aa7]">WINRATE</p>
                                        <p className="font-display text-2xl">{summaryStat.winrate}%</p>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="font-sans text-[#8d9aa7]">KDA</p>
                                        <p className="font-display text-2xl">{summaryStat.kda}</p>
                                        <p className="font-sans text-sm text-[#8d9aa7]">{summaryStat.kills}/ {summaryStat.deaths}/{summaryStat.assists}</p>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="font-sans text-[#8d9aa7]">CS / MIN</p>
                                        <p className="font-display text-2xl">{summaryStat.csPerMinute}</p>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="font-sans text-[#8d9aa7]">SWEER SPOT</p>
                                        <p className="font-display text-2xl">{summaryStat.sweerSpot}</p>
                                        <p className="font-sans text-sm text-[#8d9aa7]">{summaryStat.sweerSpotWinrate}%</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col bg-[#202d3a] rounded border border-[#202d3a] gap-px">
                            <div className="bg-[#0c1620] p-4">
                                <p className="font-display font-semibold">PERFORMANCE TREND</p>
                                <p className="font-sans text-[#8d9aa7] text-xs">Cumulative winrate with 5-game rolling KDA and CS/min, oldest to newest.</p>
                            </div>
                            <div className="bg-[#0c1620] p-4 h-56 sm:h-72 lg:h-80 w-full min-w-0">
                                
                            </div>
                        </div>

                        <div className="bg-[#0c1620] w-full">
                             <p>s</p>
                        </div>
                    </div>
                </div>

        </div>
    
    </>)
}

export default ChampionsTab