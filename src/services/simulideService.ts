import axios from 'axios';

interface SimulIDEComponent {
  id: string;
  type: 'arduino' | 'led' | 'resistor' | 'servo' | 'sensor' | 'motor' | 'buzzer' | 'capacitor';
  name: string;
  position: { x: number; y: number };
  rotation: number;
  properties: Record<string, any>;
}

interface SimulIDEConnection {
  from: { component: string; pin: string };
  to: { component: string; pin: string };
  type: 'wire';
}

interface SimulIDECircuit {
  version: string;
  components: SimulIDEComponent[];
  connections: SimulIDEConnection[];
  properties: {
    name: string;
    description: string;
    author: string;
  };
}

interface SimulationResults {
  status: 'running' | 'stopped' | 'error' | 'completed';
  voltage_data: Array<{ node: string; voltage: number; time: number }>;
  current_data: Array<{ component: string; current: number; time: number }>;
  power_data: Array<{ component: string; power: number; time: number }>;
  serial_output: string[];
  execution_time: number;
}

class SimulIDEService {
  private baseURL = 'http://localhost:21000'; // SimulIDE local server
  private isConnected = false;

  constructor() {
    this.checkConnection();
  }

  async checkConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseURL}/api/status`, {
        timeout: 3000
      });
      this.isConnected = response.status === 200;
      return this.isConnected;
    } catch (error) {
      console.log('SimulIDE not running locally, using simulation mode');
      this.isConnected = false;
      return false;
    }
  }

  async createCircuit(components: any[], arduinoCode: string): Promise<SimulIDECircuit> {
    const simulideComponents: SimulIDEComponent[] = [];
    const connections: SimulIDEConnection[] = [];

    // Add Arduino as main component
    simulideComponents.push({
      id: 'arduino_1',
      type: 'arduino',
      name: 'Arduino Uno',
      position: { x: 400, y: 300 },
      rotation: 0,
      properties: {
        model: 'Arduino Uno',
        code: arduinoCode,
        serial_monitor: true,
        auto_load: true
      }
    });

    // Convert components to SimulIDE format
    let componentIndex = 1;
    let yOffset = 100;

    components.forEach((comp) => {
      if (comp.type !== 'arduino') {
        const simulideComp: SimulIDEComponent = {
          id: `${comp.type}_${componentIndex}`,
          type: comp.type,
          name: this.getComponentName(comp.type),
          position: { x: 200, y: yOffset },
          rotation: 0,
          properties: this.getComponentProperties(comp)
        };

        simulideComponents.push(simulideComp);

        // Create connections
        comp.connections.forEach((conn: any) => {
          connections.push({
            from: { component: simulideComp.id, pin: conn.from },
            to: { component: 'arduino_1', pin: conn.to },
            type: 'wire'
          });
        });

        componentIndex++;
        yOffset += 80;
      }
    });

    const circuit: SimulIDECircuit = {
      version: '1.0.0',
      components: simulideComponents,
      connections,
      properties: {
        name: `EGPT Circuit - ${new Date().toISOString().slice(0, 10)}`,
        description: 'Generated from Block Coding workflow',
        author: 'EGPT Integration System'
      }
    };

    return circuit;
  }

  async loadCircuit(circuit: SimulIDECircuit): Promise<boolean> {
    if (!this.isConnected) {
      console.log('SimulIDE not connected, using mock simulation');
      return true;
    }

    try {
      const response = await axios.post(`${this.baseURL}/api/circuit/load`, circuit, {
        headers: { 'Content-Type': 'application/json' }
      });
      return response.status === 200;
    } catch (error) {
      console.error('Failed to load circuit in SimulIDE:', error);
      return false;
    }
  }

  async startSimulation(): Promise<boolean> {
    if (!this.isConnected) {
      return true; // Mock success
    }

    try {
      const response = await axios.post(`${this.baseURL}/api/simulation/start`);
      return response.status === 200;
    } catch (error) {
      console.error('Failed to start SimulIDE simulation:', error);
      return false;
    }
  }

  async stopSimulation(): Promise<boolean> {
    if (!this.isConnected) {
      return true;
    }

    try {
      const response = await axios.post(`${this.baseURL}/api/simulation/stop`);
      return response.status === 200;
    } catch (error) {
      console.error('Failed to stop SimulIDE simulation:', error);
      return false;
    }
  }

  async getSimulationResults(): Promise<SimulationResults> {
    if (!this.isConnected) {
      // Return mock data for demonstration
      return this.getMockSimulationResults();
    }

    try {
      const response = await axios.get(`${this.baseURL}/api/simulation/results`);
      return response.data;
    } catch (error) {
      console.error('Failed to get simulation results:', error);
      return this.getMockSimulationResults();
    }
  }

  async exportCircuit(circuit: SimulIDECircuit, format: 'simu' | 'json' = 'simu'): Promise<string> {
    if (format === 'json') {
      return JSON.stringify(circuit, null, 2);
    }

    // Convert to SimulIDE .simu format
    let simuContent = `<circuit version="${circuit.version}" rev="1917" stepSize="1000000" stepsPS="1000000" NLsteps="100000" reaStep="1000000" animate="1" >`;
    
    // Add components
    circuit.components.forEach(comp => {
      simuContent += `\n<item itemtype="${comp.type}" CircId="${comp.id}" mainComp="false" Show_id="true" Show_Val="false" Pos="${comp.position.x},${comp.position.y}" rotation="${comp.rotation}" hflip="1" vflip="1" label="${comp.name}" idLabPos="-16,-24" labelrot="0" valLabPos="-16,20" valLabRot="0" />`;
    });

    // Add connections
    circuit.connections.forEach(conn => {
      simuContent += `\n<connector uid="connector-${Math.random().toString(36).substr(2, 9)}" startpinid="${conn.from.component}-${conn.from.pin}" endpinid="${conn.to.component}-${conn.to.pin}" pointList="" />`;
    });

    simuContent += '\n</circuit>';
    return simuContent;
  }

  async openSimulIDE(): Promise<boolean> {
    try {
      // Try multiple methods to launch SimulIDE
      
      // Method 1: Try to open via system command
      if (navigator.userAgent.includes('Windows')) {
        // Windows
        await this.executeSystemCommand('start simulide');
      } else if (navigator.userAgent.includes('Mac')) {
        // macOS
        await this.executeSystemCommand('open -a SimulIDE');
      } else {
        // Linux
        await this.executeSystemCommand('simulide');
      }
      
      return true;
    } catch (error) {
      console.error('Failed to launch SimulIDE:', error);
      
      // Fallback: Open SimulIDE website
      window.open('https://www.simulide.com/p/downloads.html', '_blank');
      
      // Show user instructions
      alert(`
SimulIDE Launch Instructions:

1. Download SimulIDE from: https://www.simulide.com/p/downloads.html
2. Install SimulIDE on your system
3. Add SimulIDE to your system PATH
4. Restart this application

For manual launch:
- Windows: Run 'simulide.exe' from installation folder
- macOS: Open SimulIDE.app from Applications
- Linux: Run 'simulide' command in terminal

Once SimulIDE is running, you can load the exported circuit file.
      `);
      
      return false;
    }
  }

  private async executeSystemCommand(command: string): Promise<void> {
    // This is a browser environment, so we can't directly execute system commands
    // Instead, we'll provide instructions to the user
    throw new Error('Direct system command execution not available in browser');
  }

  async downloadSimulIDEFile(circuit: SimulIDECircuit): Promise<void> {
    try {
      const simuContent = await this.exportCircuit(circuit, 'simu');
      const blob = new Blob([simuContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `egpt-circuit-${new Date().toISOString().slice(0, 10)}.simu`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      // Show instructions
      setTimeout(() => {
        alert(`
Circuit file downloaded successfully!

To open in SimulIDE:
1. Launch SimulIDE application
2. Go to File → Open
3. Select the downloaded .simu file
4. The circuit will load automatically

If SimulIDE is not installed:
- Download from: https://www.simulide.com/p/downloads.html
- Follow installation instructions for your OS
        `);
      }, 500);
      
    } catch (error) {
      console.error('Failed to download SimulIDE file:', error);
      alert('Failed to download circuit file. Please try again.');
    }
  }

  private getComponentName(type: string): string {
    const names: Record<string, string> = {
      'led': 'LED',
      'resistor': 'Resistor',
      'servo': 'Servo Motor',
      'sensor': 'Analog Sensor',
      'motor': 'DC Motor',
      'buzzer': 'Buzzer',
      'capacitor': 'Capacitor'
    };
    return names[type] || type.toUpperCase();
  }

  private getComponentProperties(comp: any): Record<string, any> {
    switch (comp.type) {
      case 'led':
        return {
          color: 'Red',
          forward_voltage: 2.0,
          max_current: 0.02,
          resistance: 0.6
        };
      case 'resistor':
        return {
          resistance: comp.value || '220',
          tolerance: '5%',
          power_rating: '0.25W'
        };
      case 'servo':
        return {
          type: 'Standard',
          min_pulse: 1000,
          max_pulse: 2000,
          speed: '0.1s/60°'
        };
      case 'sensor':
        return {
          type: 'Photoresistor',
          min_resistance: 1000,
          max_resistance: 100000
        };
      case 'motor':
        return {
          voltage: 5.0,
          rpm: 200,
          torque: '0.5 kg⋅cm'
        };
      case 'buzzer':
        return {
          type: 'Active',
          frequency_range: '2-4 kHz',
          voltage: 5.0
        };
      default:
        return {};
    }
  }

  private getMockSimulationResults(): SimulationResults {
    return {
      status: 'running',
      voltage_data: [
        { node: 'VCC', voltage: 5.0, time: 0 },
        { node: 'D13', voltage: 4.8, time: 0 },
        { node: 'GND', voltage: 0.0, time: 0 }
      ],
      current_data: [
        { component: 'led_1', current: 0.018, time: 0 },
        { component: 'resistor_1', current: 0.018, time: 0 }
      ],
      power_data: [
        { component: 'led_1', power: 0.036, time: 0 },
        { component: 'resistor_1', power: 0.072, time: 0 }
      ],
      serial_output: [
        'Arduino initialized',
        'LED blink program started',
        'Loop iteration: 1'
      ],
      execution_time: 1.5
    };
  }

  isSimulIDEConnected(): boolean {
    return this.isConnected;
  }
}

export const simulideService = new SimulIDEService();