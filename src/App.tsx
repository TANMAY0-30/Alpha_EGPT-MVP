"use client"

import { useState } from "react"
import { Sidebar } from "./components/Sidebar/Sidebar"
import { MainContent } from "./components/MainContent/MainContent"
import { EGPTPanel } from "./components/EGPTPanel/EGPTPanel"

function App() {
  const [activeSection, setActiveSection] = useState<"block-coding" | "eda" | "pcb-simulation">("block-coding")
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex overflow-hidden">
      {/* Sidebar: Always rendered, handles its own expanded/collapsed state */}
      <Sidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        setIsSidebarOpen={setIsSidebarOpen}
        isSidebarOpen={isSidebarOpen}
      />

      {/* Main Content */}
      <MainContent activeSection={activeSection} />

      {/* eGPT AI Panel */}
      <EGPTPanel />
    </div>
  )
}
export default App
