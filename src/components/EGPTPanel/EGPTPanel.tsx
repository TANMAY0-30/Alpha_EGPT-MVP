"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Send, User, Sparkles, Settings, Minimize2, AlertCircle, CheckCircle } from "lucide-react"
import { geminiService } from "../../services/geminiService"

// ===================================
// TYPE DEFINITIONS & INTERFACES
// ===================================

// Message structure for chat conversations
interface Message {
  id: string                    // Unique identifier for each message
  type: "user" | "egpt"        // Sender type - either user input or EGPT response
  content: string              // The actual message content/text
  timestamp: Date              // When the message was created
  isLoading?: boolean          // Optional flag to show loading state for AI responses
}

// ===================================
// MAIN EGPT PANEL COMPONENT
// ===================================

export function EGPTPanel() {
  // ===================================
  // STATE MANAGEMENT
  // ===================================

  // Chat conversation state - Array of all messages in the conversation
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "egpt",
      // Initial welcome message from EGPT introducing its capabilities
      content:
        "Hello! I'm EGPT, your advanced electronics design assistant. I can help you with block coding, circuit design, PCB simulation, and provide intelligent suggestions for your projects. I can generate Arduino code, analyze circuits, and recommend components. How can I assist you today?",
      timestamp: new Date(),
    },
  ])

  // Input field state management
  const [inputValue, setInputValue] = useState("")                    // Current text in input field
  const [isLoading, setIsLoading] = useState(false)                   // Whether AI is currently generating response
  
  // UI state management
  const [isMinimized, setIsMinimized] = useState(false)               // Whether panel is minimized to sidebar
  const [apiStatus, setApiStatus] = useState<"connected" | "disconnected" | "error">("disconnected") // API connection status

  // DOM reference for auto-scrolling to bottom of messages
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // ===================================
  // UTILITY FUNCTIONS
  // ===================================

  // Auto-scroll to bottom of messages container (for new messages)
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  // ===================================
  // EFFECT HOOKS
  // ===================================

  // Auto-scroll when new messages are added
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Check API status on component mount
  useEffect(() => {
    checkApiStatus()
  }, [])

  // ===================================
  // API CONNECTION MANAGEMENT
  // ===================================

  // Check if Gemini API service is properly connected and configured
  const checkApiStatus = () => {
    if (geminiService.isConnected()) {
      setApiStatus("connected")
    } else {
      setApiStatus("disconnected")
    }
  }

  // ===================================
  // IDENTITY DETECTION SYSTEM
  // ===================================

  // Detect if user is asking about EGPT's identity (who/what are you questions)
  const isIdentityQuestion = (message: string): boolean => {
    // Keywords that indicate identity-related questions
    const identityKeywords = [
      "who are you",
      "what are you", 
      "who r u",
      "what r u",
      "your name",
      "introduce yourself",
      "tell me about yourself",
      "what is your name",
      "who am i talking to",
      "what ai are you",
      "which ai",
      "are you chatgpt",
      "are you gemini", 
      "are you claude",
      "what model are you",
    ]

    const lowerMessage = message.toLowerCase()
    // Check if any identity keywords are present in the user message
    return identityKeywords.some((keyword) => lowerMessage.includes(keyword))
  }

  // Generate custom EGPT identity responses (randomized for variety)
  const getEGPTIdentityResponse = (): string => {
    const responses = [
      "I'm EGPT (Electronics GPT), your specialized AI assistant for electronics design and engineering. I'm built specifically to help with circuit design, PCB simulation, block coding, Arduino programming, and all aspects of electronics development. I'm here to make your electronics projects easier and more efficient!",

      "I'm EGPT - your dedicated electronics design AI assistant! I specialize in helping engineers and makers with circuit design, PCB layout, component selection, Arduino coding, and electronics troubleshooting. Think of me as your personal electronics expert, always ready to help with your projects.",

      "Hello! I'm EGPT, which stands for Electronics GPT. I'm an AI assistant specifically designed for electronics engineering and design. I can help you with everything from basic circuit analysis to complex PCB simulation, Arduino programming, and component recommendations. I'm your go-to assistant for all things electronics!",

      "I'm EGPT - your advanced electronics AI companion! I'm specialized in electronics design automation (EDA), circuit simulation, block-based programming, and PCB design. Whether you're working on Arduino projects, designing circuits, or need help with electronics concepts, I'm here to assist you with expert knowledge and practical solutions.",
    ]

    // Return a random response for variety in conversations
    return responses[Math.floor(Math.random() * responses.length)]
  }

  // ===================================
  // MESSAGE HANDLING SYSTEM
  // ===================================

  // Handle sending user messages and getting AI responses
  const handleSendMessage = async () => {
    // Prevent sending empty messages or multiple simultaneous requests
    if (!inputValue.trim() || isLoading) return

    // Create user message object
    const userMessage: Message = {
      id: Date.now().toString(),           // Use timestamp as unique ID
      type: "user",
      content: inputValue,
      timestamp: new Date(),
    }

    // Add user message to conversation
    setMessages((prev) => [...prev, userMessage])
    const currentInput = inputValue       // Store input before clearing
    setInputValue("")                     // Clear input field immediately
    setIsLoading(true)                    // Start loading state

    try {
      // Check if this is an identity question and handle with custom response
      if (isIdentityQuestion(currentInput)) {
        // Simulate thinking time for more natural interaction
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 2).toString(),
              type: "egpt", 
              content: getEGPTIdentityResponse(),    // Use custom EGPT identity response
              timestamp: new Date(),
            },
          ])
          setIsLoading(false)
        }, 1000) // 1 second delay to simulate AI thinking
        return
      }

      // For non-identity questions, show loading message while waiting for API
      const loadingMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "egpt",
        content: "",                      // Empty content for loading state
        timestamp: new Date(),
        isLoading: true,                  // Flag to show loading animation
      }

      setMessages((prev) => [...prev, loadingMessage])

      // Add EGPT context to ensure consistent identity in API responses
      const contextualPrompt = `You are EGPT (Electronics GPT), a specialized AI assistant for electronics design and engineering. You help with circuit design, PCB simulation, Arduino programming, and electronics projects. Always respond as EGPT and focus on electronics-related assistance. Here's the user's question: ${currentInput}`

      // Get response from Gemini API service
      const response = await geminiService.generateResponse(contextualPrompt)

      // Replace loading message with actual AI response
      setMessages((prev) => {
        const filtered = prev.filter((msg) => !msg.isLoading)  // Remove loading message
        return [
          ...filtered,
          {
            id: (Date.now() + 2).toString(),
            type: "egpt",
            content: response,                // AI generated response
            timestamp: new Date(),
          },
        ]
      })

      setApiStatus("connected")           // Mark API as successfully connected

    } catch (error) {
      // Handle API errors gracefully
      console.error("EGPT response error:", error)
      setApiStatus("error")
      
      // Remove loading message and add error message
      setMessages((prev) => {
        const filtered = prev.filter((msg) => !msg.isLoading)
        return [
          ...filtered,
          {
            id: (Date.now() + 2).toString(),
            type: "egpt",
            // Error message maintaining EGPT identity
            content:
              "I apologize, but I'm experiencing some technical difficulties right now. Please check your API configuration and try again. As EGPT, I'm here to help with your electronics projects once the connection is restored.",
            timestamp: new Date(),
          },
        ]
      })
    } finally {
      setIsLoading(false)                 // Always clear loading state
    }
  }

  // ===================================
  // INPUT HANDLING
  // ===================================

  // Handle keyboard shortcuts in input field
  const handleKeyPress = (e: React.KeyboardEvent) => {
    // Send message on Enter (without Shift for multiline support)
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()                  // Prevent newline in textarea
      handleSendMessage()
    }
  }

  // ===================================
  // STATUS INDICATOR FUNCTIONS
  // ===================================

  // Get appropriate status icon based on API connection state
  const getStatusIcon = () => {
    switch (apiStatus) {
      case "connected":
        return <CheckCircle className="h-3 w-3 text-green-500" />    // Green checkmark for connected
      case "error":
        return <AlertCircle className="h-3 w-3 text-red-500" />      // Red alert for error
      default:
        return <AlertCircle className="h-3 w-3 text-yellow-500" />   // Yellow alert for disconnected
    }
  }

  // Get status text for display
  const getStatusText = () => {
    switch (apiStatus) {
      case "connected":
        return "EGPT Online"
      case "error":
        return "EGPT Error"
      default:
        return "EGPT Offline"
    }
  }

  // ===================================
  // RENDER FUNCTIONS
  // ===================================

  // Render minimized state - compact sidebar with just logo and status
  if (isMinimized) {
    return (
      <div className="w-16 bg-slate-800/50 border-l border-slate-700/50 backdrop-blur-xl flex flex-col items-center py-4">
        {/* Clickable logo to expand panel */}
        <button onClick={() => setIsMinimized(false)} className="">
          <img src="/images/egpt-logo.png" alt="EGPT Logo" className="h-6 w-6 rounded" />
        </button>
        {/* Vertical text label */}
        <div className="mt-2 text-xs text-slate-400 writing-mode-vertical">EGPT</div>
        {/* Status indicator */}
        <div className="mt-4">{getStatusIcon()}</div>
      </div>
    )
  }

  // Main expanded panel render
  return (
    <div className="w-96 bg-slate-800/50 border-l border-slate-700/50 backdrop-blur-xl flex flex-col">
      {/* ===================================
          PANEL HEADER - Logo, title, and controls
          =================================== */}
      <div className="p-4 border-b border-slate-700/50 bg-slate-800/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* EGPT Logo with status indicator */}
            <div className="relative">
              <img src="/images/egpt-logo.png" alt="EGPT Logo" className="h-10 w-10 rounded-lg object-cover" />
              {/* Status dot overlay on logo */}
              <div
                className={`absolute -top-1 -right-1 h-3 w-3 rounded-full ${
                  apiStatus === "connected"
                    ? "bg-green-500 animate-pulse"        // Green pulsing for connected
                    : apiStatus === "error"
                      ? "bg-red-500"                      // Red for error
                      : "bg-yellow-500"                   // Yellow for disconnected
                }`}
              ></div>
            </div>
            
            {/* Title and description */}
            <div>
              <h3 className="font-semibold text-white flex items-center">
                EGPT
                <Sparkles className="h-4 w-4 ml-1 text-purple-400" />  {/* Sparkles icon for AI indication */}
              </h3>
              <p className="text-xs text-slate-400">Electronics AI Assistant</p>
            </div>
          </div>
          
          {/* Control buttons */}
          <div className="flex items-center space-x-2">
            {/* Refresh API status button */}
            <button
              onClick={checkApiStatus}
              className="p-1.5 hover:bg-slate-700/50 rounded text-slate-400 hover:text-white transition-colors"
              title="Refresh API Status"
            >
              <Settings className="h-4 w-4" />
            </button>
            {/* Minimize panel button */}
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1.5 hover:bg-slate-700/50 rounded text-slate-400 hover:text-white transition-colors"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
        
        {/* API Status Display */}
        <div className="mt-3 flex items-center space-x-2 text-xs">
          {getStatusIcon()}
          <span
            className={`${
              apiStatus === "connected" ? "text-green-400" : apiStatus === "error" ? "text-red-400" : "text-yellow-400"
            }`}
          >
            {getStatusText()}
          </span>
          {/* Help text for disconnected state */}
          {apiStatus === "disconnected" && <span className="text-slate-500">• Check .env configuration</span>}
        </div>
      </div>

      {/* ===================================
          MESSAGES CONTAINER - Chat history display
          =================================== */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
            {/* Message bubble container with avatar */}
            <div className={`flex max-w-[85%] ${message.type === "user" ? "flex-row-reverse" : "flex-row"} space-x-2`}>
              
              {/* Avatar section */}
              <div className={`flex-shrink-0 ${message.type === "user" ? "ml-2" : "mr-2"}`}>
                <div className={`p-2 rounded-lg ${message.type === "user" ? "bg-blue-500" : ""}`}>
                  {message.type === "user" ? (
                    <User className="h-4 w-4 text-white" />                                    // User icon for user messages
                  ) : (
                    <img src="/images/egpt-logo.png" alt="EGPT" className="h-8 w-8 rounded-full" />  // EGPT logo for AI messages
                  )}
                </div>
              </div>
              
              {/* Message content bubble */}
              <div
                className={`p-3 rounded-2xl ${
                  message.type === "user"
                    ? "bg-blue-500 text-white"                                    // Blue bubbles for user
                    : "bg-slate-700/50 text-slate-200 border border-slate-600/50"  // Dark bubbles for EGPT
                }`}
              >
                {message.isLoading ? (
                  /* Loading animation - three bouncing dots */
                  <div className="flex space-x-1">
                    <div className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"></div>
                    <div
                      className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}                         // Stagger animation
                    ></div>
                    <div
                      className="h-2 w-2 bg-slate-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}                         // Stagger animation
                    ></div>
                  </div>
                ) : (
                  /* Actual message content */
                  <>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                    {/* Timestamp */}
                    <p className={`text-xs mt-2 ${message.type === "user" ? "text-blue-100" : "text-slate-400"}`}>
                      {message.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
        {/* Invisible div for auto-scrolling to bottom */}
        <div ref={messagesEndRef} />
      </div>

      {/* ===================================
          INPUT SECTION - Message input and send button
          =================================== */}
      <div className="p-4 border-t border-slate-700/50 bg-slate-800/30">
        <div className="flex items-end space-x-2">
          {/* Text input area */}
          <div className="flex-1">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}           // Update input state
              onKeyPress={handleKeyPress}                               // Handle Enter key
              placeholder={
                apiStatus === "connected"
                  ? "Ask EGPT about your electronics project..."        // Normal placeholder when connected
                  : "Configure API key to chat with EGPT..."            // Help text when disconnected
              }
              disabled={apiStatus === "disconnected"}                   // Disable when not connected
              className="w-full p-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              rows={2}                                                   // Allow 2 lines of text
            />
          </div>
          
          {/* Send button */}
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading || apiStatus === "disconnected"}  // Disable when appropriate
            className="p-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all duration-200"
          >
            <Send className="h-4 w-4 text-white" />
          </button>
        </div>
        
        {/* Input helper text */}
        <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
          <span>Powered by EGPT • Enhanced Electronics AI</span>           {/* Branding */}
          <span>Press Enter to send</span>                                 {/* Usage hint */}
        </div>
      </div>
    </div>
  )
}