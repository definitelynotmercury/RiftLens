import { useState } from "react"
import { Search } from 'lucide-react'
function PlayerProfile(){
    const [selectedRegion,setSelectedRegion] = useState('NA')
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
                        <input type="text" placeholder="Game name #TAG" className="h-8 flex-1 bg-transparent px-2 text-sm text-[#ede7db]outline-none placeholder:text-[#8d9aa7]" />
                        <button className="rounded place-items-center bg-[#d9b36a] h-8 w-12 font-medium text-black">
                            <Search size={16} />
                        </button>
                    </div>
                </div> 
                <div className="h-30  gap-3 py-4 flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-row gap-3">
                        <p>profile</p>
                        <div className="flex flex-col gap-1">
                            <div className="flex flex-row gap-3 font-display">
                                <p className="text-4xl font-bold text-[#ede7db]">btwimnotmercury</p>
                                <p className="text-4xl font-bold text-[#8d9aa7]">#Merc</p>
                            </div>
                            <p className="text-[#8d9aa7]">SEA</p>
                        </div>
                    </div>
                    <div className="bg-[#0c1620] p-4 rounded border border-[#202d3a]">
                        <p>Queue Type</p>
                        <div className="flex flex-row gap-3">
                            <p>Rank · </p>
                            <p>LP</p>
                        </div>
                        <div className="flex flex-row gap-3">
                            <p>Wins </p>
                            <p>Loss </p>
                            <p>Percent </p>
                        </div>
                        
                    </div>
                </div>
            </div>
        </div>
        </>
    )
}

export default PlayerProfile