import { useState } from 'react'
import LandingPage from './LandingPage'
import PlayerProfile from './PlayerProfile'
import{BrowserRouter, Routes, Route} from 'react-router-dom'
function App() {

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />}></Route>
        <Route path="/PlayerProfile" element={<PlayerProfile/>}></Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
