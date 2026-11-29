import { useState } from "react"
import { Search } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
function NoPlayerFoundPage(){
    const location = useLocation()
    const { gameName, tagline, region } = location.state ?? {}

    const [selectedRegion, setSelectedRegion] = useState(region ?? 'NA')
    const [input, setInput] = useState(gameName ? `${gameName}#${tagline}` : '')
    const [errorMessage, setErrorMessage] = useState('')
    const [showError, setShowError] = useState(false)

    const navigate = useNavigate()
    const BASEURL = "http://127.0.0.1:5000"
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
    return (
    <>
        <div className=" min-h-screen w-full bg-[#050d15] text-[#ede7db]">
            <div className="mx-auto max-w-[580px] min-h-screen px-4 gap-4 flex flex-col justify-center">
                <span className='text-[#c49b58] font-display text-xl font-bold uppercase'>Rift Lens</span >
                <div className="border bg-[#e54a51]/10 border-[#e54a51]/30 p-5 rounded ">
                    <p className="font-display font-bold text-xl">Couldn't load summoner</p>
                    <p className="font-sans text-[#515e6c]">No account found for {gameName}#{tagline} in {region}</p>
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

        </div>
    </>)
}

export default NoPlayerFoundPage