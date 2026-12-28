import { useState, useEffect,Fragment } from "react"
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from "recharts";

const MIN_GAMES = 3

const NotEnoughGames = () => (
  <div className="flex h-full min-h-32 items-center justify-center p-4 text-center">
    <p className="font-sans text-sm text-[#8d9aa7]">
      Play at least three games on this champion to see a trend.
    </p>
  </div>
)

const NoDataAvailable = () => (
  <div className="flex h-full min-h-32 items-center justify-center p-4 text-center">
    <p className="font-sans text-sm text-[#8d9aa7]">
      No Data is Available.
    </p>
  </div>
)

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

function ChampionsTab({player,queueFilter,gameCount}){
    const BASEURL = "http://127.0.0.1:5000"
    const [ddVersion,setDdVersion] = useState('')
    const [championList, setChampionList] = useState(null)
    const [summaryStat, setSummaryStat] = useState(null)
    const [trendStat, setTrendStat] = useState(null)
    const [matchupStat, setMatchupStat] = useState(null)
    const [itemsStat, setItemsStat] = useState(null)
    const [gameDurationStat, setGameDurationStat] = useState(null)
    const [selectedChampionId, setSelectedChampionId] = useState()
    const overallKda = trendStat?.[0]?.overallKda;
    const overallCs = trendStat?.[0]?.overallCsPerMinute;
    const selectedGames = championList?.find(c => c.championId === selectedChampionId)?.games
    const notEnoughGames = selectedGames != null && selectedGames < MIN_GAMES

    const WinLossDot = ({ cx, cy, payload }) => {
        if (cx == null || cy == null) return null;
        return <circle cx={cx} cy={cy} r={3} fill={payload.isWin ? "#38a8e8" : "#e8585a"} fillOpacity={0.5} />;
    };

    const KdaTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const g = payload[0].payload;
    return (
        <div className="bg-[#0c1620] border border-[#202d3a] rounded py-2 px-3 text-xs w-50">
            <div className="flex flex-col">
                <div className="flex justify-between items-end">
                    <p className="text-[#8d9aa7] text-sm">{g.gameNumber} · {g.playedAt}</p>
                    <p className="font-display text-lg">{g.isWin ? "Win" : "Loss"}</p>
                </div>
                <p className="font-display text-sm">{g.kills}/{g.deaths}/{g.assists}</p>
            </div>
            <hr className="border-t border-slate-700 my-2" />
            <div className="flex justify-between items-end">
                <p className="text-[#8d9aa7] text-sm">This game KDA</p>
                <p className="font-semibold text-[#d9b36a] text-sm">{g.thisGameKda}</p>
            </div>
            <div className="flex justify-between items-end">
                <p className="text-[#8d9aa7] text-sm">Rolling KDA</p>
                <p className="font-semibold text-[#d9b36a] text-sm">{g.trend_kda}</p>
            </div>
            <div className="flex justify-between items-end">
                <p className="text-[#8d9aa7] text-sm">Overall KDA</p>
                <p className="font-semibold text-[#d9b36a] text-sm">{g.overallKda}</p>
            </div>
        </div>
    );
    };

    const CsTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const g = payload[0].payload;
    return (
        <div className="bg-[#0c1620] border border-[#202d3a] rounded py-2 px-3 text-xs w-50">
            <div className="flex flex-col">
                <div className="flex justify-between items-end">
                    <p className="text-[#8d9aa7] text-sm">{g.gameNumber} · {g.playedAt}</p>
                    <p className="font-display text-lg">{g.isWin ? "Win" : "Loss"}</p>
                </div>
                <p className="font-display text-sm">{g.kills}/{g.deaths}/{g.assists}</p>
            </div>
            <hr className="border-t border-slate-700 my-2" />
            <div className="flex justify-between items-end">
                <p className="text-[#8d9aa7] text-sm">This game CS/MIN</p>
                <p className="font-semibold text-[#d9b36a] text-sm">{g.thisGameCsPerMinute}</p>
            </div>
            <div className="flex justify-between items-end">
                <p className="text-[#8d9aa7] text-sm">Rolling CS/MIN</p>
                <p className="font-semibold text-[#d9b36a] text-sm">{g.averageCsPerMinute}</p>
            </div>
            <div className="flex justify-between items-end">
                <p className="text-[#8d9aa7] text-sm">Overall CS/MIN</p>
                <p className="font-semibold text-[#d9b36a] text-sm">{g.overallCsPerMinute}</p>
            </div>
        </div>
    );
    };

    const GameDurationToolTip = ({active,payload}) =>{
        if (!active || !payload?.length) return null;
        const g = payload[0].payload;

        return(
            <div className="bg-[#0c1620] border border-[#202d3a] rounded py-2 px-3 text-sm w-50">
                <div className="flex flex-col gap-2">
                    <p className="font-display">{g.gameDuration}</p>
                    <p className="font-display ">{g.winrate}% WR • {g.games} games</p>
                </div>
            </div>
        )
    }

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
    },[])

    useEffect(()=>{
        async function loadChampionList(){
            const res = await fetch(`${BASEURL}/api/champions_tab/champions/${player.puuid}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setChampionList(data)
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
        }
        loadTrendStat()
    },[player.puuid,selectedChampionId,queueFilter,gameCount])

    useEffect(()=>{
        if (!selectedChampionId) return

        async function loadMatchupStat(){
            const res = await fetch(`${BASEURL}/api/champions_tab/matchups/${player.puuid}/${selectedChampionId}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setMatchupStat(data)
        }
        loadMatchupStat()
    },[player.puuid, selectedChampionId,queueFilter,gameCount])

    useEffect(()=>{
        if (!selectedChampionId) return

        async function loadItemsStat(){
            const res = await fetch(`${BASEURL}/api/champions_tab/items/${player.puuid}/${selectedChampionId}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setItemsStat(data)
        }
        loadItemsStat()
    },[player.puuid, selectedChampionId,queueFilter,gameCount])

    useEffect(()=>{
        if (!selectedChampionId) return

        async function loadGameDurationStat(){
            const res = await fetch(`${BASEURL}/api/champions_tab/game_duration/${player.puuid}/${selectedChampionId}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setGameDurationStat(data)
        }
        loadGameDurationStat()
    },[player.puuid, selectedChampionId,queueFilter,gameCount])


    if (championList?.length === 0) return <NoDataAvailable />
    if (!championList || !summaryStat || !trendStat || !matchupStat || !itemsStat || !gameDurationStat) return <p>Loading...</p>;
    return(<>
        <div className="min-h-screen w-full">
            <hr className="my-6 border-t border-[#202d3a]" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[0.75fr_3fr] ">
                    <div className="flex flex-col bg-[#202d3a] rounded border border-[#202d3a] gap-px overflow-hidden">
                        {championList.map( i => (
                            <Fragment key={i.championId}>
                                <div className="flex flex-col">
                                        <div
                                            className={`p-2 items-center flex gap-2 cursor-pointer border transition-colors ${
                                                selectedChampionId === i.championId
                                                ? "bg-[#202d3a] border-[#d4a853]"
                                                : "bg-[#0c1620] border-transparent hover:bg-[#202d3a]"
                                            }`}
                                            onClick={() => handleClick(i.championId)}
                                        >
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
                                                <p className={`font-sans text-xs text-[#8d9aa7] ${getWinrateColor(i.winrate)}`}>{i.winrate}%</p>
                                            </div>
                                        </div>
                                    </div>
                                            
                                </div>
                            </Fragment>
                        ))}
                        <div className="flex-1 bg-[#0c1620]" />
                    </div>
                    <div className="flex flex-col gap-4">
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
                                        <p className={`font-display text-2xl ${getWinrateColor(summaryStat.winrate)}`}>{summaryStat.winrate}%</p>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="font-sans text-[#8d9aa7]">KDA</p>
                                        <p className={`font-display text-2xl ${getKdaColor(summaryStat.kda)}`}>{summaryStat.kda}</p>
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
                                <p className="font-display font-semibold text-xl">PERFORMANCE TREND</p>
                                <p className="font-sans text-[#8d9aa7] text-sm">Cumulative winrate with 5-game rolling KDA and CS/min, oldest to newest.</p>
                            </div>
                            <div className="bg-[#0c1620] p-4 h-56 sm:h-72 lg:h-70 w-full min-w-0">
                                <p className=" font-display text-[#8d9aa7] text-lg">KDA</p>
                                <div className="flex-1 min-w-0 h-full py-2">
                                    {notEnoughGames ? (
                                        <NotEnoughGames/>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={trendStat}>
                                                <XAxis dataKey="gameNumber"/>
                                                <YAxis width={15} />
                                                <Tooltip content={<KdaTooltip />} />
                                                {overallKda != null && (
                                                <ReferenceLine y={overallKda} stroke="#8d9aa7" strokeDasharray="6 4" />
                                                )}
                                                <Line dataKey="thisGameKda" stroke="none" dot={<WinLossDot/>} />
                                                <Line type="natural" dataKey="trend_kda" stroke="#d4a853" strokeWidth={2} dot={false}    />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>
                            <div className="bg-[#0c1620] p-4 h-56 sm:h-72 lg:h-70 w-full min-w-0">
                                <p className=" font-display text-[#8d9aa7] text-lg">CS/MIN</p>
                                <div className="flex-1 min-w-0 h-full py-2">
                                    {notEnoughGames ? (
                                        <NotEnoughGames/>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={trendStat}>
                                                <XAxis dataKey="gameNumber"/>
                                                <YAxis width={15}/>
                                                <Tooltip content={<CsTooltip/>}/>
                                                <ReferenceLine y={overallCs} stroke="#8d9aa7" strokeDasharray="6 4" />
                                                <Line dataKey="thisGameCsPerMinute" stroke="none" dot={<WinLossDot/>}/>
                                                <Line type="natural" dataKey="averageCsPerMinute" stroke="#d4a853" strokeWidth={2} dot={false}/>
                                            </LineChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className=" w-full grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-[#202d3a] w-full flex flex-col rounded border border-[#202d3a] gap-px h-164 overflow-hidden">
                                <div className="bg-[#0c1620] p-4 shrink-0">
                                    <p className="font-display font-semibold text-lg">MATCHUPS</p>
                                    <p className="font-display text-sm text-[#8d9aa7]">Your results against each lane opponent on this champion.</p>
                                </div>
                                <div className="flex-1 min-h-0 overflow-y-auto theme-scrollbar bg-[#0c1620]">
                                    {notEnoughGames ? (
                                        <NotEnoughGames/>
                                    ) : matchupStat.length === 0 ? (
                                        <NoDataAvailable/>
                                    ) : (
                                        matchupStat.map(i => (
                                        <Fragment>
                                            <div key={i.championId} className="bg-[#0c1620] p-2 flex justify-between">
                                                <div className="flex gap-2 items-center">
                                                    <img
                                                    src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${i.championName}.png`}
                                                    alt={`${i.championName}`}
                                                    className="w-8 h-8 shrink-0"
                                                    />
                                                    <p className="font-display">{i.championName}</p>
                                                </div>
                                                <div className="flex gap-2 items-center">
                                                    <p className="w-10 text-left font-display text-[#8d9aa7]">{i.wins}-{i.losses}</p>
                                                    <div className="h-1.5 w-20 rounded-full overflow-hidden bg-[#a94048]">
                                                        <div
                                                            className="h-full bg-[#37aae3]"
                                                            style={{ width: `${i.winrate}%` }}
                                                        />
                                                    </div>
                                                    <p className={`w-12 text-right tabular-nums ${getWinrateColor(i.winrate)}`}>{i.winrate}%</p>
                                                </div>
                                            </div>
                                        </Fragment>
                                    ))
                                    )}
                                </div>
                             </div>

                             <div className="bg-[#202d3a] w-full flex flex-col rounded border border-[#202d3a] gap-px h-164 overflow-hidden">
                                <div className="bg-[#0c1620] p-4 shrink-0">
                                    <p className="font-display font-semibold text-lg">ITEM PERFORMANCE</p>
                                    <p className="font-display text-sm text-[#8d9aa7]">Winrate in games where each completed item was built.</p>
                                </div>
                                <div className="flex-1 min-h-0 overflow-y-auto theme-scrollbar bg-[#0c1620]">
                                    { notEnoughGames ? (
                                        <NotEnoughGames/>
                                    ) : itemsStat.length === 0 ? (
                                        <NoDataAvailable/>
                                    ) : (
                                        itemsStat.map(i=>(
                                        <Fragment>
                                            <div key={i.itemCode} className="bg-[#0c1620] p-2 flex justify-between">
                                                <div className="flex gap-2 items-center">
                                                    <img
                                                    src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/item/${i.itemCode}.png`}
                                                    alt={`${i.itemCode}`}
                                                    className="w-8 h-8 shrink-0"
                                                    />
                                                    <p className="font-display">{i.itemName}</p>
                                                </div>
                                                <div className="flex gap-2 items-center shrink-0">
                                                    <p className="w-10 text-left font-display text-[#8d9aa7]">{i.games}G</p>
                                                    <div className="h-1.5 w-20 shrink-0 rounded-full overflow-hidden bg-[#a94048]">
                                                        <div className="h-full bg-[#37aae3]" style={{ width: `${i.winrate}%` }} />
                                                    </div>
                                                    <p className={`w-12 text-right tabular-nums ${getWinrateColor(i.winrate)}`}>{i.winrate}%</p>
                                                </div>
                                                
                                            </div>
                                        </Fragment>
                                    ))
                                    )}
                                </div>
                             </div>
                        </div>

                        <div className=" w-full grid grid-cols-1 gap-3">
                            <div className="bg-[#202d3a] w-full flex flex-col rounded border border-[#202d3a] gap-px">
                                <div className="bg-[#0c1620] p-4">
                                    <p className="font-display font-semibold text-lg">GAME DURATION</p>
                                    <p className="font-display text-sm text-[#8d9aa7]">Winrate by game length — where this champion's power curve pays off for you.</p>
                                </div>
                                <div className="bg-[#0c1620] p-4 h-72">
                                    {notEnoughGames ? (
                                        <NotEnoughGames/>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={gameDurationStat}>
                                                <CartesianGrid vertical={false} stroke="#202d3a"/>
                                                <XAxis dataKey="gameDuration"/>
                                                <YAxis domain={[0,100]} width={45} tickFormatter={(value) => `${value}%`}/>
                                                <Tooltip content={<GameDurationToolTip/>} cursor={false}/>
                                                <Bar dataKey="winrate" fill="#4b5a6a" radius={[2, 2, 0, 0]} barSize={128}/>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

        </div>
    
    </>)
}

export default ChampionsTab