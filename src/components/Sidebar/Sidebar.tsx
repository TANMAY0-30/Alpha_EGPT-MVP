"use client"
import { Code2, CircuitBoard, Cpu, ChevronRight, Menu } from "lucide-react"

interface SidebarProps {
  activeSection: "block-coding" | "eda" | "pcb-simulation"
  onSectionChange: (section: "block-coding" | "eda" | "pcb-simulation") => void
  setIsSidebarOpen: (open: boolean) => void
  isSidebarOpen: boolean
}

export function Sidebar({ activeSection, onSectionChange, setIsSidebarOpen, isSidebarOpen }: SidebarProps) {
  const sections = [
    {
      id: "block-coding" as const,
      title: "Block Coding",
      icon: Code2,
      description: "Visual programming interface",
      color: "from-blue-500 to-cyan-500",
    },
    {
      id: "eda" as const,
      title: "EDA",
      icon: CircuitBoard,
      description: "Electronic Design Automation",
      color: "from-emerald-500 to-teal-500",
    },
   
  ]

  // Collapsed sidebar (icon-only view)
  if (!isSidebarOpen) {
    return (
      <div className="w-16 bg-slate-800/60 border-r border-slate-700/40 backdrop-blur-xl flex flex-col h-full">
        {/* Header with expand button */}
        <div className="p-3 border-b border-slate-700/40 flex justify-center">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors"
            title="Expand sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        {/* Icon navigation */}
        <div className="p-2 space-y-3 flex-1">
          {sections.map((section) => {
            const Icon = section.icon
            const isActive = activeSection === section.id
            return (
              <button
                key={section.id}
                onClick={() => onSectionChange(section.id)}
                className={`w-full p-3 rounded-xl transition-all group relative ${
                  isActive
                    ? "bg-slate-700/70 border border-slate-600/40 shadow-md"
                    : "hover:bg-slate-700/30 border border-transparent"
                }`}
                title={section.title}
              >
                <div
                  className={`p-1 rounded-lg bg-gradient-to-r ${section.color} ${
                    isActive ? "shadow-lg" : "opacity-70 group-hover:opacity-100"
                  }`}
                >
                  <Icon className="h-4 w-4 text-white mx-auto" />
                </div>
              </button>
            )
          })}
        </div>

        {/* Footer indicator */}
        <div className="p-3 border-t border-slate-700/40 flex justify-center">
          <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" title="All systems operational"></span>
        </div>
      </div>
    )
  }

  // Expanded sidebar
  return (
    <div className="w-64 bg-slate-800/60 border-r border-slate-700/40 backdrop-blur-xl flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-700/40">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Logo + Title */}
          <div className="flex items-center gap-3">
            {/* Logo */}
            <div className="h-8 w-8 rounded overflow-hidden bg-white flex items-center justify-center">
              <img src="/images/egpt-logo.png" alt="EGPT Logo" className="object-contain h-full w-full" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">EGPT</h1>
              <p className="text-xs text-slate-400"></p>
            </div>
          </div>

          {/* Right: Collapse Toggle Button */}
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md"
            title="Collapse sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <div className="p-4 space-y-3 flex-1 overflow-y-auto">
        {sections.map((section) => {
          const Icon = section.icon
          const isActive = activeSection === section.id
          return (
            <button
              key={section.id}
              onClick={() => onSectionChange(section.id)}
              className={`w-full text-left p-4 rounded-xl transition-all group ${
                isActive
                  ? "bg-slate-700/70 border border-slate-600/40 shadow-md"
                  : "hover:bg-slate-700/30 border border-transparent"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg bg-gradient-to-r ${section.color} ${
                      isActive ? "shadow-lg" : "opacity-70 group-hover:opacity-100"
                    }`}
                  >
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3
                      className={`font-semibold text-sm ${
                        isActive ? "text-white" : "text-slate-300 group-hover:text-white"
                      }`}
                    >
                      {section.title}
                    </h3>
                    <p
                      className={`text-xs ${isActive ? "text-slate-300" : "text-slate-500 group-hover:text-slate-400"}`}
                    >
                      {section.description}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isActive
                      ? "text-blue-400 rotate-90"
                      : "text-slate-500 group-hover:text-slate-400 group-hover:translate-x-1"
                  }`}
                />
              </div>
            </button>
          )
        })}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-700/40 text-sm text-slate-400 flex items-center gap-2">
        <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse"></span>
        <span>All systems operational</span>
      </div>
    </div>
  )
}
