
import kindredImg from './assets/Kindred_0.jpg'; 
import { useState, useEffect } from "react"
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
function LandingPage(){
    const navigate = useNavigate()
    const BASEURL = "http://127.0.0.1:5000"
    const [selectedRegion,setSelectedRegion] = useState('NA')
    const [input, setInput] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const [showError, setShowError] = useState(false)
    const gameLimit = 50

    const handleSearch = async () => {
        setShowError(false)

        const parts = input.split('#')
        const gameName = parts[0].trim()
        const tagline = parts[1]?.trim()

        if (parts.length !== 2 || !gameName || !tagline) {
            setErrorMessage('Use your full Riot ID, e.g. Faker#KR1')
            setShowError(true)
            return
        }

        const response = await fetch(`${BASEURL}/api/lookup_player`,{
            method: `POST`,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({selectedRegion,gameName,tagline,gameLimit})
        })
        
        console.log("Response:", response)
        console.log("Status:", response.status)

        if (response.ok) {
            navigate(`/player/${selectedRegion}/${encodeURIComponent(gameName)}/${encodeURIComponent(tagline)}`)
        } else if (response.status === 404){
            navigate('/NoPlayerFoundPage', {
                state: { gameName, tagline, region: selectedRegion }
            })
        }
            }

    return(
        <>
            <img src={kindredImg} className="fixed top-0 left-0 w-screen h-screen object-cover -z-10" />
            <div className="fixed top-0 left-0 w-screen h-screen bg-[#0d1822] opacity-70 z-10" />
            <div className=' relative z-20 '>
                <div className="flex justify-between mx-auto max-w-6xl px-6 pt-8 mb-16 md:mb-40">
                    <span className='text-[#c49b58] font-display text-xl font-bold uppercase'>Rift Lens</span >
                    <span  className='text-[#515e6c] text-sm text-muted-foreground'>Personal analytics</span >
                </div>
                <div className="flex flex-col gap-4 mx-auto max-w-3xl px-6 mb-16 md:mb-40 ">
                    <span className='text-[#c49b58] font-display text-lg font-bold uppercase' >Read your own games</span>
                    <span className='text-[#ede7db] font-display text-4xl md:text-6xl font-bold uppercase' >Know why you win.</span>
                    <span className='text-[#ede7db] font-display text-4xl md:text-6xl font-bold uppercase' >Notice when you tilt.</span>
                    
                    <div className='flex flex-col'>
                        <span  className='text-[#515e6c] text-lg text-muted-foreground'>Enter your Riot ID to break down your recent games, from champion</span >
                        <span  className='text-[#515e6c] text-lg text-muted-foreground'>matchups to the hour your winrate drops.</span >
                    </div>

                    <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#0d1822] p-1">
                    <select value={selectedRegion} className="rounded bg-[#162230] px-3 py-3 text-sm font-bold text-white outline-none" onChange={e => setSelectedRegion(e.target.value)}>  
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
                    <input
                        type="text"
                        value={input}
                        placeholder="Game name #TAG"
                        className="flex-1 bg-transparent px-3 text-white placeholder:text-gray-400 outline-none"
                        onChange={(e) => setInput(e.target.value)}
                    />
                    <button className="flex items-center gap-2 rounded bg-[#d9b36a] px-5 py-3 font-medium text-black" onClick={handleSearch}>
                    <Search size={16} />
                        Analyze
                    </button>
                    </div>
                    {showError && (
                        <p className="text-[#e54a51] text-sm">{errorMessage}</p>
                    )}

                </div>
                <div className='flex flex-col md:flex-row mx-auto max-w-6xl px-6' >
                        <div className='p-8 flex-1 bg-[#0e1823] border border-white/10'>
                            <p className='font-display text-[#d9b36a] text-lg font-bold'>PERFORMANCE</p>
                            <p className='font-sans text-[#85909f] text-sm'>Champion pool, matchup winrates, item builds,</p>
                            <p className='font-sans text-[#85909f] text-sm'> optimal game length, and the enemies you lose to no matter what you pick.</p>
                        </div>
                        <div className='p-8 flex-1 bg-[#0e1823] border px-6 border-white/10'>
                            <p className='font-display text-[#d9b36a] text-lg font-bold'>BEHAVIOR</p>
                            <p className='font-sans text-[#85909f] text-sm'>Sessions, time-of-day heatmap, loss-streak</p>
                            <p className='font-sans text-[#85909f] text-sm'>patterns, LP trajectory, and a stable pick drawn from your own games.</p>
                        </div>
                        <div className='p-8 flex-1 bg-[#0e1823] border px-6 border-white/10'>
                            <p className='font-display text-[#d9b36a] text-lg font-bold'>MATCH HISTORY</p>
                            <p className='font-sans text-[#85909f] text-sm'>Every game with KDA, CS/min, build, spells, runes,</p>
                            <p className='font-sans text-[#85909f] text-sm'>kill participation, vision, and the full ten-player lobby.</p>
                        </div>

                    </div>
            </div>

        </>
    )
}

export default LandingPage