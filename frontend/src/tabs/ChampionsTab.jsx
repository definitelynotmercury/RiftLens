import { useState, useEffect,Fragment } from "react"

function ChampionsTab({player,queueFilter,gameCount}){
    const BASEURL = "http://127.0.0.1:5000"
    const [ddVersion,setDdVersion] = useState('')
    const [championList, setChampionList] = useState([])
    const [summaryStat,setSummaryStat]= useState([])
    const [selectedChampionId, setSelectedChampionId] = useState()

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
        if (!selectedChampionId) return
        
        async function loadSummaryStat(){
            const res = await fetch(`${BASEURL}/api/champions_tab/summary/${player.puuid}/${selectedChampionId}?queueFilter=${queueFilter}&gameCount=${gameCount}`)
            const data = await res.json()
            setSummaryStat(data)
        }
        loadSummaryStat()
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
                        <div className="bg-[#0c1620] w-full items-center p-4">
                            <div className="flex flex-row gap-2 items-center">
                                <img
                                src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/champion/${summaryStat.championName}.png`}
                                alt={`${summaryStat.championName}`}
                                className="w-15 h-5=15"
                                />
                                <p className="font-display text-4xl">{summaryStat.championName}</p>
                                <div className="flex flex-col gap-2">
                                    <p className="font-display ">Games</p>
                                    <p className="font-display">{summaryStat.games}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#0c1620] w-full">
                             <p>s</p>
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