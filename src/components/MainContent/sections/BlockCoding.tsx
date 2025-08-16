import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Save, 
  Download, 
  Upload,
  Grid3X3,
  Layers,
  Settings,
  Code,
  Zap,
  CheckCircle,
  AlertCircle,
  Trash2,
  Copy,
  FileText,
  Lightbulb,
  Cpu,
  ArrowRight,
  CircuitBoard,
  Workflow,
  Eye,
  EyeOff,
  MousePointer,
  Cable,
  Package,
  Move,
  RotateCw,
  Palette,
  X,
  ChevronDown,
  ChevronUp,
  Monitor,
  Terminal,
  Activity
} from 'lucide-react';
import { blocklyService } from '../../../services/blocklyService';
import { geminiService } from '../../../services/geminiService';
import { integrationService } from '../../../services/integrationService';

interface BlockCodingProps {
  onCodeGenerated?: (code: string) => void;
  onCircuitGenerated?: (circuit: any) => void;
}

interface Component {
  id: string;
  type: string;
  name: string;
  position: { x: number; y: number };
  rotation: number;
  pins: Array<{
    id: string;
    name: string;
    position: { x: number; y: number };
    type: 'power' | 'ground' | 'signal' | 'analog';
  }>;
  properties: Record<string, any>;
  state?: Record<string, any>;
}

interface Wire {
  id: string;
  from: { componentId: string; pinId: string };
  to: { componentId: string; pinId: string };
  color: string;
  path: string;
}

export function BlockCoding({ onCodeGenerated, onCircuitGenerated }: BlockCodingProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [apiStatus, setApiStatus] = useState<'ready' | 'error' | 'loading'>('ready');
  const [showCodePanel, setShowCodePanel] = useState(false);
  const [showCircuitPanel, setShowCircuitPanel] = useState(false);
  const [codeAnalysis, setCodeAnalysis] = useState('');
  const [integrationStatus, setIntegrationStatus] = useState<'idle' | 'analyzing' | 'complete'>('idle');
  const [circuitData, setCircuitData] = useState<any>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [wires, setWires] = useState<Wire[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [serialOutput, setSerialOutput] = useState<string[]>([]);
  const [simulationData, setSimulationData] = useState<any>(null);
  const [currentTool, setCurrentTool] = useState<'select' | 'wire' | 'component' | 'move' | 'rotate' | 'delete'>('select');
  const [selectedComponent, setSelectedComponent] = useState<string>('');
  const [selectedComponentType, setSelectedComponentType] = useState<string>('');
  const [wireStart, setWireStart] = useState<{ componentId: string; pinId: string } | null>(null);
  const [showComponentLibrary, setShowComponentLibrary] = useState(false);
  
  const blocklyDiv = useRef<HTMLDivElement>(null);
  const circuitCanvasRef = useRef<SVGSVGElement>(null);

  // Component library for circuit generation
  const componentLibrary = [
    // Microcontrollers
    { type: 'arduino_uno', name: 'Arduino Uno', icon: '🔧', category: 'Microcontrollers', color: '#1e40af' }, 
    { type: 'arduino_nano', name: 'Arduino Nano', icon: '🔬', category: 'Microcontrollers', color: '#1e40af' }, 
    { type: 'esp32', name: 'ESP32', icon: '📡', category: 'Microcontrollers', color: '#7c3aed' },
    // LEDs & Displays
    { type: 'led', name: 'LED', icon: '💡', category: 'LEDs & Displays', color: '#dc2626' },                   
    { type: 'rgb_led', name: 'RGB LED', icon: '🌈', category: 'LEDs & Displays', color: '#8b5cf6' },
    { type: 'lcd_16x2', name: 'LCD 16x2', icon: '📺', category: 'LEDs & Displays', color: '#3b82f6' },
    
    // Input Devices
    { type: 'button', name: 'Push Button', icon: '🔘', category: 'Input Devices', color: '#6b7280' },
    { type: 'potentiometer', name: 'Potentiometer', icon: '🎛️', category: 'Input Devices', color: '#84cc16' },
    { type: 'switch', name: 'Switch', icon: '🎚️', category: 'Input Devices', color: '#64748b' },

    // Motors & Actuators
    { type: 'servo', name: 'Servo Motor', icon: '🔄', category: 'Motors & Actuators', color: '#8b5cf6' },
    { type: 'stepper', name: 'Stepper Motor', icon: '⚙️', category: 'Motors & Actuators', color: '#7c2d12' },
    { type: 'dc_motor', name: 'DC Motor', icon: '⚙️', category: 'Motors & Actuators', color: '#ec4899' },
    
    // Sensors
    { type: 'ultrasonic', name: 'Ultrasonic Sensor', icon: '📏', category: 'Sensors', color: '#06b6d4' },
    { type: 'temperature', name: 'Temperature Sensor', icon: '🌡️', category: 'Sensors', color: '#f59e0b' },
    { type: 'light_sensor', name: 'Light Sensor', icon: '☀️', category: 'Sensors', color: '#fbbf24' },
    
    // Audio
    { type: 'buzzer', name: 'Buzzer', icon: '🔊', category: 'Audio', color: '#f97316' },
    { type: 'speaker', name: 'Speaker', icon: '🔈', category: 'Audio', color: '#374151' },
    
    // Passive Components
    { type: 'resistor', name: 'Resistor', icon: '⚡', category: 'Passive Components', color: '#fbbf24' },
    { type: 'capacitor', name: 'Capacitor', icon: '🔋', category: 'Passive Components', color: '#06b6d4' },
  ];

  const categories = [...new Set(componentLibrary.map(comp => comp.category))];

  useEffect(() => {
    if (blocklyDiv.current) {
      try {
        blocklyService.initializeWorkspace(blocklyDiv.current);
        setApiStatus('ready');
        
        // Generate initial code
        const initialCode = blocklyService.generateArduinoCode();
        setGeneratedCode(initialCode);
      } catch (error) {
        console.error('Blockly initialization failed:', error);
        setApiStatus('error');
      }
    }

    return () => {
      blocklyService.dispose();
    };
  }, []);

  const handleRun = async () => {
    setIsRunning(true);
    setApiStatus('loading');
    
    try {
      // Generate Arduino code from blocks
      const code = blocklyService.generateArduinoCode();
      setGeneratedCode(code);
      
      // Notify parent component
      onCodeGenerated?.(code);
      
      // Get EGPT analysis of the generated code
      if (code && !code.includes('Empty workspace')) {
        const analysis = await geminiService.generateArduinoCode(
          `Analyze this Arduino code and provide suggestions for improvement: ${code}`
        );
        setCodeAnalysis(analysis);
        setShowCodePanel(true);
      }
      
      setApiStatus('ready');
    } catch (error) {
      console.error('Code generation failed:', error);
      setApiStatus('error');
    }
    
    // Simulate code execution
    setTimeout(() => setIsRunning(false), 2000);
  };

  const handleGenerateCircuit = async () => {
    if (!generatedCode || generatedCode.includes('Empty workspace')) {
      alert('Please generate some Arduino code first!');
      return;
    }

    setIntegrationStatus('analyzing');
    
    try {
      // Step 1: Analyze code and extract components
      const extractedComponents = integrationService.analyzeArduinoCode(generatedCode);
      
      // Step 2: Generate circuit components and layout
      const circuitComponents = generateCircuitComponents(extractedComponents);
      setComponents(circuitComponents);
      
      // Step 3: Generate connections
      const circuitWires = generateCircuitWires(circuitComponents, extractedComponents);
      setWires(circuitWires);
      
      // Step 4: Generate analysis report
      const report = integrationService.generateAnalysisReport();
      setCodeAnalysis(report);
      
      // Show circuit panel
      setShowCircuitPanel(true);
      setShowCodePanel(true);
      
      // Notify parent component
      const circuit = { components: circuitComponents, wires: circuitWires };
      setCircuitData(circuit);
      onCircuitGenerated?.(circuit);
      
      setIntegrationStatus('complete');
      
    } catch (error) {
      console.error('Circuit generation failed:', error);
      setIntegrationStatus('idle');
      alert('Failed to generate circuit. Please check your code and try again.');
    }
  };

  const generateCircuitComponents = (extractedComponents: any[]): Component[] => {
    const circuitComponents: Component[] = [];
    
    // Add Arduino at center
    const arduino: Component = {
      id: 'arduino_1',
      type: 'arduino_uno',
      name: 'Arduino Uno',
      position: { x: 400, y: 300 },
      rotation: 0,
      pins: [
        { id: 'D0', name: 'D0', position: { x: 420, y: 280 }, type: 'signal' },
        { id: 'D1', name: 'D1', position: { x: 425, y: 280 }, type: 'signal' },
        { id: 'D2', name: 'D2', position: { x: 430, y: 280 }, type: 'signal' },
        { id: 'D3', name: 'D3', position: { x: 435, y: 280 }, type: 'signal' },
        { id: 'D4', name: 'D4', position: { x: 440, y: 280 }, type: 'signal' },
        { id: 'D5', name: 'D5', position: { x: 445, y: 280 }, type: 'signal' },
        { id: 'D6', name: 'D6', position: { x: 450, y: 280 }, type: 'signal' },
        { id: 'D7', name: 'D7', position: { x: 455, y: 280 }, type: 'signal' },
        { id: 'D8', name: 'D8', position: { x: 460, y: 280 }, type: 'signal' },
        { id: 'D9', name: 'D9', position: { x: 465, y: 280 }, type: 'signal' },
        { id: 'D10', name: 'D10', position: { x: 470, y: 280 }, type: 'signal' },
        { id: 'D11', name: 'D11', position: { x: 475, y: 280 }, type: 'signal' },
        { id: 'D12', name: 'D12', position: { x: 480, y: 280 }, type: 'signal' },
        { id: 'D13', name: 'D13', position: { x: 485, y: 280 }, type: 'signal' },
        { id: 'A0', name: 'A0', position: { x: 420, y: 320 }, type: 'analog' },
        { id: 'A1', name: 'A1', position: { x: 425, y: 320 }, type: 'analog' },
        { id: 'A2', name: 'A2', position: { x: 430, y: 320 }, type: 'analog' },
        { id: 'A3', name: 'A3', position: { x: 435, y: 320 }, type: 'analog' },
        { id: 'A4', name: 'A4', position: { x: 440, y: 320 }, type: 'analog' },
        { id: 'A5', name: 'A5', position: { x: 445, y: 320 }, type: 'analog' },
        { id: 'VCC', name: '5V', position: { x: 450, y: 320 }, type: 'power' },
        { id: 'GND', name: 'GND', position: { x: 455, y: 320 }, type: 'ground' }
      ],
      properties: {},
      state: { powered: true }
    };
    circuitComponents.push(arduino);

    // Add components based on code analysis
    let angle = 0;
    const radius = 120;
    let componentIndex = 1;

    extractedComponents.forEach((comp) => {
      if (comp.type !== 'arduino') {
        const x = 400 + Math.cos(angle) * radius;
        const y = 300 + Math.sin(angle) * radius;
        
        const component: Component = {
          id: `${comp.type}_${componentIndex}`,
          type: comp.type,
          name: componentLibrary.find(c => c.type === comp.type)?.name || comp.type,
          position: { x, y },
          rotation: 0,
          pins: generatePinsForComponent(comp.type, x, y),
          properties: comp.properties || {},
          state: {}
        };
        
        circuitComponents.push(component);
        componentIndex++;
        angle += (2 * Math.PI) / extractedComponents.length;
      }
    });

    return circuitComponents;
  };

  const generatePinsForComponent = (type: string, x: number, y: number) => {
    switch (type) {
      case 'led':
        return [
          { id: 'anode', name: 'Anode', position: { x: x - 10, y }, type: 'signal' as const },
          { id: 'cathode', name: 'Cathode', position: { x: x + 10, y }, type: 'ground' as const }
        ];
      case 'button':
        return [
          { id: 'pin1', name: 'Pin 1', position: { x: x - 10, y }, type: 'signal' as const },
          { id: 'pin2', name: 'Pin 2', position: { x: x + 10, y }, type: 'ground' as const }
        ];
      case 'servo':
        return [
          { id: 'signal', name: 'Signal', position: { x: x - 10, y: y + 15 }, type: 'signal' as const },
          { id: 'power', name: 'Power', position: { x, y: y + 15 }, type: 'power' as const },
          { id: 'ground', name: 'Ground', position: { x: x + 10, y: y + 15 }, type: 'ground' as const }
        ];
      case 'ultrasonic':
        return [
          { id: 'vcc', name: 'VCC', position: { x: x - 15, y: y + 10 }, type: 'power' as const },
          { id: 'trig', name: 'Trig', position: { x: x - 5, y: y + 10 }, type: 'signal' as const },
          { id: 'echo', name: 'Echo', position: { x: x + 5, y: y + 10 }, type: 'signal' as const },
          { id: 'gnd', name: 'GND', position: { x: x + 15, y: y + 10 }, type: 'ground' as const }
        ];
      default:
        return [
          { id: 'pin1', name: 'Pin 1', position: { x: x - 10, y }, type: 'signal' as const },
          { id: 'pin2', name: 'Pin 2', position: { x: x + 10, y }, type: 'signal' as const }
        ];
    }
  };

  const generateCircuitWires = (circuitComponents: Component[], extractedComponents: any[]): Wire[] => {
    const wires: Wire[] = [];
    const arduino = circuitComponents.find(c => c.type === 'arduino_uno');
    
    if (!arduino) return wires;

    extractedComponents.forEach((comp, index) => {
      if (comp.type !== 'arduino' && comp.connections) {
        const component = circuitComponents.find(c => c.id === `${comp.type}_${index + 1}`);
        if (component) {
          comp.connections.forEach((conn: any, wireIndex: number) => {
            const fromPin = component.pins.find(p => p.name === conn.from);
            const toPin = arduino.pins.find(p => p.id === conn.to);
            
            if (fromPin && toPin) {
              const color = getWireColor(fromPin.type, toPin.type);
              const path = `M ${fromPin.position.x} ${fromPin.position.y} L ${toPin.position.x} ${toPin.position.y}`;
              
              wires.push({
                id: `wire_${index}_${wireIndex}`,
                from: { componentId: component.id, pinId: fromPin.id },
                to: { componentId: arduino.id, pinId: toPin.id },
                color,
                path
    
              });
            }
          });
        }
      }
    });

    return wires;
  };

  const getWireColor = (fromType: string, toType: string) => {
    if (fromType === 'power' || toType === 'power') return '#dc2626';
    if (fromType === 'ground' || toType === 'ground') return '#000000';
    return '#2563eb';
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    
    // Generate realistic serial output
    const mockSerialOutput = [
      '🔌 Circuit simulation started!',
      '⚡ All components initialized',
      '🎮 Interactive mode enabled',
      '📡 Sensor readings active',
      '💡 LED: Blinking pattern started',
      '🔘 Button: Monitoring for input',
      '🔄 Servo: Position control active',
      '📊 Data logging started',
      '✅ All systems operational'
    ];
    
    setSerialOutput(mockSerialOutput);
    
    // Update component states for animation
    setComponents(prev => prev.map(comp => ({
      ...comp,
      state: {
        ...comp.state,
        active: true,
        value: Math.random() * 1024,
        animating: true
      }
    })));
    
    const mockSimulationData = {
      voltage: 5.0,
      current: 180,
      power: 0.9,
      temperature: 28.5,
      runtime: 0,
      components_active: components.length
    };
    
    setSimulationData(mockSimulationData);
  };

  const handleStopSimulation = () => {
    setIsSimulating(false);
    setSerialOutput([]);
    setSimulationData(null);
    setComponents(prev => prev.map(comp => ({
      ...comp,
      state: { ...comp.state, active: false, animating: false }
    })));
  };

  const renderComponent = (component: Component) => {
    const { type, position, rotation, state } = component;
    const isActive = state?.active && isSimulating;
    const isAnimating = state?.animating && isSimulating;
    
    switch (type) {
      case 'arduino_uno':
        return (
          <g transform={`translate(${position.x - 40}, ${position.y - 25}) rotate(${rotation}, 40, 25)`}>
            <rect width="80" height="50" fill="#1e40af" stroke="#1e3a8a" strokeWidth="2" rx="5"/>
            <rect x="5" y="5" width="70" height="40" fill="#2563eb" rx="2"/>
            <text x="40" y="28" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">Arduino</text>
            <text x="40" y="35" textAnchor="middle" fill="white" fontSize="6">UNO</text>
            <rect x="2" y="15" width="8" height="12" fill="#c0c0c0" stroke="#808080"/>
            <circle cx="10" cy="8" r="3" fill="#000000"/>
            {isActive && <circle cx="75" cy="25" r="2" fill="#22c55e" className="animate-pulse"/>}
          </g>
        );
      
      case 'led':
        return (
          <g transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}>
            <circle r="8" fill={isActive ? "#ef4444" : "#dc2626"} stroke="#991b1b" strokeWidth="2"/>
            <circle r="5" fill={isActive ? "#fca5a5" : "#ef4444"} opacity="0.8"/>
            {isAnimating && <circle r="12" fill="#ef4444" opacity="0.3" className="animate-ping"/>}
            <line x1="0" y1="-15" x2="0" y2="-8" stroke="#374151" strokeWidth="2"/>
            <line x1="0" y1="8" x2="0" y2="15" stroke="#374151" strokeWidth="2"/>
          </g>
        );
      
      case 'button':
        return (
          <g transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}>
            <rect x="-8" y="-8" width="16" height="16" fill="#6b7280" stroke="#4b5563" strokeWidth="2" rx="2"/>
            <circle r="4" fill={isActive ? "#9ca3af" : "#374151"}/>
            {isActive && <circle r="6" fill="#fbbf24" opacity="0.5"/>}
          </g>
        );
      
      case 'servo':
        return (
          <g transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}>
            <rect x="-15" y="-20" width="30" height="40" fill="#6b7280" stroke="#4b5563" strokeWidth="2" rx="3"/>
            <circle cy="-10" r="6" fill="#374151"/>
            <line x1="0" y1="-10" x2="0" y2="-16" stroke="#fbbf24" strokeWidth="3" 
                  transform={isAnimating ? `rotate(${(Date.now() / 50) % 360})` : ''}/>
            <rect x="-12" y="15" width="8" height="8" fill="#dc2626"/>
            <rect x="-2" y="15" width="8" height="8" fill="#000000"/>
            <rect x="8" y="15" width="8" height="8" fill="#fbbf24"/>
          </g>
        );
      
      case 'buzzer':
        return (
          <g transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}>
            <circle r="12" fill="#374151" stroke="#1f2937" strokeWidth="2"/>
            <circle r="8" fill="#6b7280"/>
            <circle r="4" fill="#9ca3af"/>
            {isAnimating && (
              <>
                <circle r="15" fill="#f59e0b" opacity="0.3" className="animate-ping"/>
                <text y="20" textAnchor="middle" fill="#f59e0b" fontSize="8">♪</text>
              </>
            )}
          </g>
        );
      
      default:
        return (
          <g transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}>
            <rect x="-15" y="-10" width="30" height="20" fill="#6b7280" stroke="#4b5563" strokeWidth="1" rx="2"/>
            <text y="4" textAnchor="middle" fill="white" fontSize="6">{type.toUpperCase()}</text>
          </g>
        );
    }
  };

  const renderPins = (component: Component) => {
    return component.pins.map(pin => (
      <circle
        key={pin.id}
        cx={pin.position.x}
        cy={pin.position.y}
        r="3"
        fill={pin.type === 'power' ? '#dc2626' : pin.type === 'ground' ? '#000000' : '#fbbf24'}
        stroke="#374151"
        strokeWidth="1"
        className="cursor-pointer hover:r-4 transition-all"
      />
    ));
  };

  const handleSave = () => {
    const blocks = blocklyService.getBlocksAsJSON();
    const blob = new Blob([blocks], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `egpt-blocks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoad = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        blocklyService.loadBlocksFromJSON(content);
        const code = blocklyService.generateArduinoCode();
        setGeneratedCode(code);
        onCodeGenerated?.(code);
      };
      reader.readAsText(file);
    }
  };

  const handleClear = () => {
    if (confirm('Are you sure you want to clear all blocks and circuit?')) {
      blocklyService.clearWorkspace();
      setGeneratedCode('// Empty workspace - drag blocks to start coding!');
      setCodeAnalysis('');
      setShowCodePanel(false);
      setShowCircuitPanel(false);
      setComponents([]);
      setWires([]);
      setCircuitData(null);
      setIntegrationStatus('idle');
      integrationService.reset();
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode);
  };

  const handleDownloadCode = () => {
    const blob = new Blob([generatedCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arduino-code-${new Date().toISOString().slice(0, 10)}.ino`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusIcon = () => {
    switch (apiStatus) {
      case 'ready':
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'loading':
        return <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>;
    }
  };

  const getIntegrationStatusIcon = () => {
    switch (integrationStatus) {
      case 'complete':
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case 'analyzing':
        return <div className="animate-spin h-4 w-4 border-2 border-purple-500 border-t-transparent rounded-full"></div>;
      default:
        return <Workflow className="h-4 w-4 text-slate-400" />;
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Enhanced Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-700/50 bg-slate-800/30">
        <div className="flex items-center space-x-4">
          <div className="p-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg">
            <Grid3X3 className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">Block Coding with Inline Circuit</h2>
            <p className="text-sm text-slate-400">Drag-and-drop programming with real-time circuit generation</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button 
            onClick={handleRun}
            disabled={isRunning || apiStatus === 'error'}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 rounded-lg font-medium text-white transition-all duration-200 disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                <span>Generating...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>Generate Code</span>
              </>
            )}
          </button>

          <button 
            onClick={handleGenerateCircuit}
            disabled={integrationStatus === 'analyzing' || !generatedCode || generatedCode.includes('Empty workspace')}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg font-medium text-white transition-all duration-200 disabled:opacity-50"
          >
            {integrationStatus === 'analyzing' ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <CircuitBoard className="h-4 w-4" />
                <span>Generate Circuit</span>
              </>
            )}
          </button>

          {showCircuitPanel && (
            <>
              {!isSimulating ? (
                <button
                  onClick={handleRunSimulation}
                  className="flex items-center space-x-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
                >
                  <Play className="h-4 w-4" />
                  <span>Simulate</span>
                </button>
              ) : (
                <button
                  onClick={handleStopSimulation}
                  className="flex items-center space-x-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                >
                  <AlertCircle className="h-4 w-4" />
                  <span>Stop</span>
                </button>
              )}
            </>
          )}

          <div className="flex items-center space-x-2 border-l border-slate-600 pl-3">
            <button 
              onClick={handleSave}
              className="p-2 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-white transition-colors"
              title="Save Blocks"
            >
              <Save className="h-4 w-4" />
            </button>
            <button 
              onClick={() => document.getElementById('file-input')?.click()}
              className="p-2 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-white transition-colors"
              title="Load Blocks"
            >
              <Upload className="h-4 w-4" />
            </button>
            <button 
              onClick={handleClear}
              className="p-2 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-red-400 transition-colors"
              title="Clear All"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button 
              onClick={() => setShowCodePanel(!showCodePanel)}
              className={`p-2 rounded-lg transition-colors ${
                showCodePanel 
                  ? 'bg-blue-500/20 text-blue-400' 
                  : 'hover:bg-slate-700/50 text-slate-400 hover:text-white'
              }`}
              title="Toggle Code Panel"
            >
              <Code className="h-4 w-4" />
            </button>
            <button 
              onClick={() => setShowCircuitPanel(!showCircuitPanel)}
              className={`p-2 rounded-lg transition-colors ${
                showCircuitPanel 
                  ? 'bg-purple-500/20 text-purple-400' 
                  : 'hover:bg-slate-700/50 text-slate-400 hover:text-white'
              }`}
              title="Toggle Circuit Panel"
            >
              <CircuitBoard className="h-4 w-4" />
            </button>
            <input
              id="file-input"
              type="file"
              accept=".json"
              onChange={handleLoad}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Blockly Workspace */}
        <div className={`${showCodePanel || showCircuitPanel ? 'flex-1' : 'flex-1'} bg-slate-900/20 relative overflow-hidden`}>
          {/* Blockly Container */}
          <div 
            ref={blocklyDiv}
            className="h-full w-full"
            style={{ minHeight: '400px' }}
          />

          {/* Floating Status Panel */}
          <div className="absolute top-4 right-4 space-y-3">
            {/* API Status */}
            <div className="p-3 bg-slate-800/70 rounded-lg border border-slate-700/50 backdrop-blur-sm">
              <div className="flex items-center space-x-2 text-sm">
                {getStatusIcon()}
                <span className="text-slate-300">
                  {apiStatus === 'ready' ? 'Blockly Ready' : 
                   apiStatus === 'loading' ? 'Processing...' : 'Blockly Error'}
                </span>
              </div>
            </div>

            {/* Integration Status */}
            <div className="p-3 bg-slate-800/70 rounded-lg border border-slate-700/50 backdrop-blur-sm">
              <div className="flex items-center space-x-2 text-sm">
                {getIntegrationStatusIcon()}
                <span className="text-slate-300">
                  {integrationStatus === 'complete' ? 'Circuit Ready' : 
                   integrationStatus === 'analyzing' ? 'Analyzing...' : 'Integration Ready'}
                </span>
              </div>
            </div>

            {/* Simulation Status */}
            {showCircuitPanel && (
              <div className="p-3 bg-slate-800/70 rounded-lg border border-slate-700/50 backdrop-blur-sm">
                <div className="flex items-center space-x-2 text-sm">
                  <div className={`h-2 w-2 rounded-full ${isSimulating ? 'bg-green-500 animate-pulse' : 'bg-slate-500'}`}></div>
                  <span className="text-slate-300">
                    {isSimulating ? 'Simulating' : 'Ready to Simulate'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Tips */}
          <div className="absolute bottom-4 left-28 p-3 bg-slate-800/70 rounded-lg border border-slate-700/50 backdrop-blur-sm max-w-xs">
            <div className="flex items-start space-x-2">
              <Lightbulb className="h-4 w-4 text-yellow-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-slate-300">
                <p className="font-medium mb-1">Workflow:</p>
                <ul className="space-y-1 text-slate-400">
                  <li>• 1. Build with blocks</li>
                  <li>• 2. Generate Arduino code</li>
                  <li>• 3. Generate circuit inline</li>
                  <li>• 4. Simulate in real-time</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Circuit Panel */}
        {showCircuitPanel && (
          <div className="w-96 bg-slate-800/40 border-l border-slate-700/50 flex flex-col">
            {/* Circuit Panel Header */}
            <div className="p-4 border-b border-slate-700/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CircuitBoard className="h-4 w-4 text-purple-400" />
                  <span className="text-sm font-medium text-slate-300">Generated Circuit</span>
                </div>
                <button
                  onClick={() => setShowCircuitPanel(false)}
                  className="p-1 hover:bg-slate-700/50 rounded text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Circuit Canvas */}
            <div className="flex-1 overflow-hidden">
              <svg
                ref={circuitCanvasRef}
                className="w-full h-full"
                viewBox="0 0 800 600"
                style={{ background: 'radial-gradient(circle, #334155 1px, transparent 1px)', backgroundSize: '20px 20px' }}
              >
                {/* Grid */}
                <defs>
                  <pattern id="circuit-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#475569" strokeWidth="0.5" opacity="0.3"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#circuit-grid)" />

                {/* Wires */}
                {wires.map(wire => (
                  <path
                    key={wire.id}
                    d={wire.path}
                    stroke={wire.color}
                    strokeWidth="3"
                    fill="none"
                    opacity="0.8"
                  />
                ))}

                {/* Components */}
                {components.map(component => (
                  <g key={component.id}>
                    {renderComponent(component)}
                    {renderPins(component)}
                  </g>
                ))}
              </svg>
            </div>

            {/* Serial Monitor */}
            {isSimulating && (
              <div className="border-t border-slate-700/50 p-3 bg-slate-800/30">
                <div className="flex items-center space-x-2 mb-2">
                  <Terminal className="h-4 w-4 text-green-400" />
                  <span className="text-sm font-medium text-slate-300">Serial Monitor</span>
                </div>
                <div className="bg-slate-900/50 rounded p-2 h-24 overflow-y-auto custom-scrollbar">
                  {serialOutput.map((line, index) => (
                    <div key={index} className="text-xs text-green-400 font-mono mb-1">
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Live Data */}
            {simulationData && (
              <div className="border-t border-slate-700/50 p-3 bg-slate-800/30">
                <div className="flex items-center space-x-2 mb-2">
                  <Activity className="h-4 w-4 text-yellow-400" />
                  <span className="text-sm font-medium text-slate-300">Live Data</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-900/50 rounded p-2">
                    <div className="text-slate-400">Voltage</div>
                    <div className="text-yellow-400 font-mono">{simulationData.voltage}V</div>
                  </div>
                  <div className="bg-slate-900/50 rounded p-2">
                    <div className="text-slate-400">Current</div>
                    <div className="text-blue-400 font-mono">{simulationData.current}mA</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Code Panel */}
        {showCodePanel && (
          <div className="w-96 bg-slate-800/40 border-l border-slate-700/50 flex flex-col">
            {/* Code Panel Header */}
            <div className="p-4 border-b border-slate-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Code className="h-4 w-4 text-blue-400" />
                  <span className="text-sm font-medium text-slate-300">Generated Arduino Code</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopyCode}
                    className="p-1.5 hover:bg-slate-700/50 rounded text-slate-400 hover:text-white transition-colors"
                    title="Copy Code"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    onClick={handleDownloadCode}
                    className="p-1.5 hover:bg-slate-700/50 rounded text-slate-400 hover:text-white transition-colors"
                    title="Download .ino file"
                  >
                    <Download className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => setShowCodePanel(false)}
                    className="p-1 hover:bg-slate-700/50 rounded text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Code Display */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="p-4">
                <pre className="text-xs text-slate-300 font-mono whitespace-pre-wrap bg-slate-900/50 p-3 rounded-lg border border-slate-700/30">
                  {generatedCode}
                </pre>
              </div>

              {/* EGPT Analysis */}
              {codeAnalysis && (
                <div className="p-4 border-t border-slate-700/50">
                  <div className="flex items-center space-x-2 mb-3">
                    <Cpu className="h-4 w-4 text-purple-400" />
                    <span className="text-sm font-medium text-slate-300">Circuit Analysis</span>
                  </div>
                  <div className="text-xs text-slate-400 bg-slate-900/50 p-3 rounded-lg border border-slate-700/30 whitespace-pre-wrap">
                    {codeAnalysis}
                  </div>
                </div>
              )}

              {/* Integration Success Message */}
              {integrationStatus === 'complete' && (
                <div className="p-4 border-t border-slate-700/50">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                      <span className="text-sm font-medium text-emerald-300">Circuit Generated!</span>
                    </div>
                    <p className="text-xs text-emerald-400">
                      Your circuit has been generated inline and is ready for simulation. 
                      Click "Simulate" to see your circuit in action!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}