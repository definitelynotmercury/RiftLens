import { useState, useEffect } from "react"
import { Search ,RefreshCw} from 'lucide-react'
import { useParams, useSearchParams, useNavigate } from "react-router-dom"
import OverviewTab from './tabs/OverviewTab'
import ChampionsTab from "./tabs/ChampionsTab"
import BehaviorTab from "./tabs/BehaviorTab"
import MatchHistoryTab from "./tabs/MatchHistoryTab"

const QUEUE_NAMES = {
    RANKED_SOLO_5x5: "Ranked Solo/Duo",
    RANKED_FLEX_SR: "Ranked Flex",
    RANKED_PREMADE_5x5: "Ranked 5s",
}

const getWinrateColor = (wr) => {
  if (wr >= 60) return "text-[#4a90e2]";   //blue
  if (wr >= 50) return "text-[#2dd4bf]";   // neutral
  if (wr >= 45) return "text-[#fbbf24]";   // amber
  return "text-[#f87171]";                  // red
};

const QUEUE_FILTERS = [
  { value: "all", label: "All queues" },
  { value: "420", label: "Ranked Solo/Duo" },
  { value: "440", label: "Ranked Flex" },
  { value: "400", label: "Normal Draft" },
  { value: "450", label: "ARAM" },
];

const TAB_COMPONENTS = {
  OVERVIEW: OverviewTab,
  CHAMPIONS: ChampionsTab,
  BEHAVIOR: BehaviorTab,
  MATCH_HISTORY: MatchHistoryTab,
}

const RANKED_ORDER = ["RANKED_SOLO_5x5", "RANKED_FLEX_SR", "RANKED_PREMADE_5x5"]

function PlayerProfile(){
    const BASEURL = "http://127.0.0.1:5000"
    const { region, gameName, tagline } = useParams()
    const [searchParams, setSearchParams] = useSearchParams()
    const navigate = useNavigate()
    const games = searchParams.get("games") || 50

    const [player, setPlayer] = useState(null)
    const [loading, setLoading] = useState(true)
    const [searchInput, setSearchInput] = useState("")
    const [errorMessage, setErrorMessage] = useState("")
    const [selectedRegion,setSelectedRegion] = useState('NA')
    const [ddVersion, setDdVersion] = useState('')
    const [queueFilter, setQueueFilter] = useState("all");
    const TABS = ["OVERVIEW", "CHAMPIONS", "BEHAVIOR", "MATCH HISTORY"];
    const [activeTab, setActiveTab] = useState("OVERVIEW");
    const [updating, setUpdating] = useState(false)

    const handleSearch = () => {
        setErrorMessage("")

        const parts = searchInput.split('#')
        const name = parts[0].trim()
        const tag = parts[1]?.trim()

        if (parts.length !== 2 || !name || !tag) {
            setErrorMessage('Use your full Riot ID, e.g. Faker#KR1')
            return
        }

        navigate(`/player/${selectedRegion}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`)
    }

    const handleUpdate = async () => {
        setUpdating(true)
        setLoading(true)
        setErrorMessage("")

        try {
            const lookup = await fetch(`${BASEURL}/api/lookup_player`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ selectedRegion: region, gameName, tagline, gameLimit: Number(games) })
            })

            if (!lookup.ok) throw new Error("Lookup failed")

            const res = await fetch(`${BASEURL}/api/player/${region}/${encodeURIComponent(gameName)}/${encodeURIComponent(tagline)}?games=${games}`)
            if (!res.ok) throw new Error("Fetch failed")

            setPlayer(await res.json())
        } catch (err) {
            console.error(err)
            setErrorMessage("Update failed, try again")
            
        } finally {
            setUpdating(false)
            setLoading(false)
        }
    }

    useEffect(()=>{
        async function loadPlayer(){
            setLoading(true)

            const lookup = await fetch(`${BASEURL}/api/lookup_player`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ selectedRegion: region, gameName, tagline, gameLimit: Number(games) })
            })

            if (lookup.status === 404) {
                navigate('/NoPlayerFoundPage', { state: { gameName, tagline, region } })
                return
            }

            const res = await fetch(`${BASEURL}/api/player/${region}/${encodeURIComponent(gameName)}/${encodeURIComponent(tagline)}?games=${games}`)
            const data = await res.json()
            setPlayer(data)
            setLoading(false)
        }
        loadPlayer();
    },[region, gameName, tagline, games])

    useEffect(() => {
        async function loadVersion(){
            const res = await fetch("https://ddragon.leagueoflegends.com/api/versions.json")
            const versions = await res.json()
            console.log(versions[0])
            setDdVersion(versions[0])
        }
        loadVersion()
    }, [])

    if (loading) return (
        <div className="min-h-screen w-full bg-[#050d15]">
            <div className="mx-auto max-w-[1280px] px-4 py-8">
                <div className="flex flex-row gap-4 animate-pulse">
                    <div className="h-20 w-20 rounded bg-[#0e1823]" />
                    <div className="flex flex-col gap-2 pt-2">
                        <div className="h-8 w-56 rounded bg-[#0e1823]" />
                        <div className="h-4 w-40 rounded bg-[#0e1823]" />
                    </div>
                </div>

                <p className="mt-6 text-xs font-bold uppercase tracking-widest text-[#d9b36a]">
                    Pulling matches from the Riot API — larger histories can take a minute on development keys
                </p>

                <div className="mt-6 h-10 w-[512px] max-w-full rounded bg-[#0e1823] animate-pulse" />

                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 animate-pulse">
                    <div className="h-28 rounded bg-[#0e1823]" />
                    <div className="h-28 rounded bg-[#0e1823]" />
                    <div className="h-28 rounded bg-[#0e1823]" />
                </div>

                <div className="mt-6 h-96 rounded bg-[#0e1823] animate-pulse" />
            </div>
        </div>
    )
    return(
        <>
        <div className="min-h-screen w-full bg-[#050d15] text-[#ede7db]">
            <div className="mx-auto max-w-[1280px] px-4">
                <div className="flex flex-col gap-3 py-4 md:h-22 md:flex-row md:items-center md:justify-between md:py-0">
                    <span className='text-[#c49b58] font-display text-xl font-bold uppercase'>Rift Lens</span >
                    <div className="flex w-full items-center gap-2 rounded border border-[#202d3a] bg-[#0c1620] p-1 md:w-[450px]">
                        <select value={selectedRegion} className="rounded bg-[#162230] h-8 w-24 px-2  text-sm font-bold text-[#ede7db] outline-none" onChange={e => setSelectedRegion(e.target.value)}>  
                            <option value="NA">NA</option>
                            <option value="BR">BR</option>
                            <option value="LAN">LAN</option>
                            <option value="LAS">LAS</option>
                            <option value="EUW">EUW</option>
                            <option value="EUNE">EUNE</option>
                            <option value="ME">ME</option>
                            <option value="RU">RU</option>
                            <option value="TR">TR</option>
                            <option value="KR">KR</option>
                            <option value="JP">JP</option>
                            <option value="OCE">OCE</option>
                            <option value="SEA">SEA</option>
                            <option value="TW">TW</option>
                            <option value="VN">VN</option>
                        </select>
                        <input type="text" 
                        value={searchInput}
                        placeholder="Game name #TAG" 
                        onChange={e => { setSearchInput(e.target.value); setErrorMessage("") }}
                        onKeyDown={e => e.key === "Enter" && handleSearch()}
                        className="h-8 flex-1 bg-transparent px-2 text-sm text-[#ede7db] outline-none placeholder:text-[#8d9aa7]" />
                        <button 
                        onClick={handleSearch} 
                        className="rounded place-items-center bg-[#d9b36a] h-8 w-12 font-medium text-black">
                            <Search size={16} />
                        </button>
                    </div>
                </div> 
                <div className="gap-3 py-4 flex flex-col md:h-30 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-row gap-3">
                        {ddVersion && (
                            <div className="relative h-28 w-28 shrink-0 mb-2">
                                <img
                                    src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/profileicon/${player.profileIconId}.png`}
                                    alt="Profile icon"
                                    className="h-28 w-28 rounded border-2 border-[#d9b36a]"
                                />
                                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded border border-[#d9b36a] bg-[#0c1620] px-2 py-0.5 text-xs font-bold leading-none text-[#ede7db]">
                                    {player.summonerLevel}
                                </span>
                            </div>
                        )}
                        <div className="flex flex-col gap-1">
                            <div className="flex flex-row gap-3 font-display">
                                <p className="text-4xl font-bold text-[#ede7db]">{player.gameName}</p>
                                <p className="text-4xl font-bold text-[#8d9aa7]">#{player.tagline}</p>
                            </div>
                            <p className="text-[#8d9aa7]">{player.region} • {player.gamesLoaded} recent games loaded</p>
                            <button type="button" className=" mt-1 flex h-8 self-start items-center gap-2 rounded bg-[#d9b36a] px-3 text-sm font-bold text-black" onClick={handleUpdate} disabled={updating}>
                                <RefreshCw size={14} />
                                Update
                            </button>
                        </div>
                    </div>
                    <div className="flex flex-col md:flex-row gap-3">
                        {player.ranked
                            .filter(q => RANKED_ORDER.includes(q.queue_type))
                            .sort((a, b) => RANKED_ORDER.indexOf(a.queue_type) - RANKED_ORDER.indexOf(b.queue_type))
                            .map(q => {
                            const total = q.wins + q.losses;
                            const winrate = total > 0 ? Math.floor((q.wins / total) * 100) : 0;

                            return (
                                <div key={q.queue_type} className="bg-[#0c1620] p-4 rounded border border-[#202d3a]">
                                    <p className="font-sans text-sm text-[#8d9aa7]">{QUEUE_NAMES[q.queue_type]}</p>
                                    <div className="flex flex-row gap-3">
                                        <p className="font-display text-xl text-[#d9b36a] ">{q.tier} {q.division}</p>
                                        <p className="font-display text-xl"> · </p>
                                        <p className="font-display text-xl">{q.lp} LP</p>
                                    </div>
                                    <div className="flex flex-row gap-3">
                                        <p className="font-sans text-xs text-[#8d9aa7]">{q.wins}W</p>
                                        <p className="font-sans text-xs text-[#8d9aa7]">{q.losses}L</p>
                                        <p className={`font-sans text-xs ${getWinrateColor(winrate)}`}>{winrate}%</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
                    <div className="flex flex-col gap-3 mt-3 mb-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex overflow-x-auto">
                            {TABS.map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`font-display border-b-2 p-2 text-sm ${
                                        activeTab === tab
                                            ? "border-[#ede7db] text-white"
                                            : "border-transparent text-[#8d9aa7]"
                                    }`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-row gap-2">
                            <div>
                                <select value={queueFilter} className="rounded border border-[#202d3a] bg-[#162230] h-10 px-2 text-sm font-bold text-[#ede7db] outline-none" onChange={e => setQueueFilter(e.target.value)}>  
                                    {QUEUE_FILTERS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                    </option>
                                ))}
                                </select>
                            </div>
                            <div className="flex flex-row">
                                {[20, 50, 100].map(n => (
                                    <button
                                        key={n}
                                        onClick={() => setSearchParams(prev => { prev.set("games", n); return prev })}
                                        className={`h-10 border border-[#202d3a] px-4 text-sm ${
                                            Number(games) === n ? 'bg-[#162230] text-[#ede7db] font-bold' : 'text-[#8d9aa7]'
                                        }`}
                                    >
                                        {n} games
                                    </button>
                                ))}
                            </div>
                        </div>
                </div>
                {activeTab === "OVERVIEW" && <OverviewTab player={player} queueFilter={queueFilter} gameCount={games} />}
                {activeTab === "CHAMPIONS" && <ChampionsTab player={player} queueFilter={queueFilter} gameCount={games}/>}
                {activeTab === "BEHAVIOR" && <BehaviorTab player={player} queueFilter={queueFilter} gameCount={games}/>}
                {activeTab === "MATCH HISTORY" && <MatchHistoryTab player={player} queueFilter={queueFilter} gameCount={games}/>}
            </div>
        </div>
        </>
    )
}

export default PlayerProfile