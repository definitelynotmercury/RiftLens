import { useState } from 'react'
import LandingPage from './LandingPage'
import PlayerProfile from './PlayerProfile'
import NoPlayerFoundPage from './NoPlayerFoundPage'
import{BrowserRouter, Routes, Route} from 'react-router-dom'
function App() {

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />}></Route>
        <Route path="/player/:region/:gameName/:tagline" element={<PlayerProfile />}></Route>
        <Route path="/NoPlayerFoundPage" element={<NoPlayerFoundPage/>}></Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
