interface ComponentMapping {
  type: 'resistor' | 'led' | 'sensor' | 'motor' | 'servo' | 'buzzer' | 'capacitor' | 'arduino';
  value?: string;
  pins: string[];
  connections: Array<{
    from: string;
    to: string;
    type: 'power' | 'ground' | 'signal' | 'data';
  }>;
}

interface CircuitData {
  components: ComponentMapping[];
  connections: Array<{
    from: { component: string; pin: string };
    to: { component: string; pin: string };
    type: 'wire' | 'trace';
  }>;
  power: {
    voltage: number;
    current: number;
  };
}

interface PCBLayout {
  components: Array<{
    id: string;
    type: string;
    position: { x: number; y: number };
    rotation: number;
    footprint: string;
  }>;
  traces: Array<{
    from: { x: number; y: number };
    to: { x: number; y: number };
    width: number;
    layer: 'top' | 'bottom';
  }>;
  dimensions: { width: number; height: number };
}

class IntegrationService {
  private currentCode: string = '';
  private currentCircuit: CircuitData | null = null;
  private currentPCB: PCBLayout | null = null;

  // Step 1: Analyze Arduino code and extract components
  analyzeArduinoCode(code: string): ComponentMapping[] {
    this.currentCode = code;
    const components: ComponentMapping[] = [];
    
    // Add Arduino board as base component
    components.push({
      type: 'arduino',
      pins: ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'VCC', 'GND'],
      connections: []
    });

    // Parse code for components
    const lines = code.split('\n');
    const usedPins = new Set<string>();

    lines.forEach(line => {
      const trimmed = line.trim();

      // Detect LEDs from digitalWrite
      if (trimmed.includes('digitalWrite') && (trimmed.includes('HIGH') || trimmed.includes('LOW'))) {
        const pinMatch = trimmed.match(/digitalWrite\s*\(\s*(\d+|A\d+)\s*,/);
        if (pinMatch) {
          const pin = pinMatch[1];
          if (!usedPins.has(`LED_${pin}`)) {
            components.push({
              type: 'led',
              pins: ['anode', 'cathode'],
              connections: [
                { from: 'anode', to: `D${pin}`, type: 'signal' },
                { from: 'cathode', to: 'GND', type: 'ground' }
              ]
            });
            
            // Add current limiting resistor
            components.push({
              type: 'resistor',
              value: '220Ω',
              pins: ['pin1', 'pin2'],
              connections: [
                { from: 'pin1', to: `D${pin}`, type: 'signal' },
                { from: 'pin2', to: 'LED_anode', type: 'signal' }
              ]
            });
            
            usedPins.add(`LED_${pin}`);
          }
        }
      }

      // Detect servos
      if (trimmed.includes('Servo') || trimmed.includes('.write(')) {
        const pinMatch = trimmed.match(/attach\s*\(\s*(\d+)\s*\)/);
        if (pinMatch) {
          const pin = pinMatch[1];
          if (!usedPins.has(`SERVO_${pin}`)) {
            components.push({
              type: 'servo',
              pins: ['signal', 'power', 'ground'],
              connections: [
                { from: 'signal', to: `D${pin}`, type: 'signal' },
                { from: 'power', to: 'VCC', type: 'power' },
                { from: 'ground', to: 'GND', type: 'ground' }
              ]
            });
            usedPins.add(`SERVO_${pin}`);
          }
        }
      }

      // Detect sensors from analogRead
      if (trimmed.includes('analogRead')) {
        const pinMatch = trimmed.match(/analogRead\s*\(\s*(A\d+)\s*\)/);
        if (pinMatch) {
          const pin = pinMatch[1];
          if (!usedPins.has(`SENSOR_${pin}`)) {
            components.push({
              type: 'sensor',
              pins: ['vcc', 'gnd', 'signal'],
              connections: [
                { from: 'vcc', to: 'VCC', type: 'power' },
                { from: 'gnd', to: 'GND', type: 'ground' },
                { from: 'signal', to: pin, type: 'signal' }
              ]
            });
            usedPins.add(`SENSOR_${pin}`);
          }
        }
      }

      // Detect buzzers from tone()
      if (trimmed.includes('tone(')) {
        const pinMatch = trimmed.match(/tone\s*\(\s*(\d+)\s*,/);
        if (pinMatch) {
          const pin = pinMatch[1];
          if (!usedPins.has(`BUZZER_${pin}`)) {
            components.push({
              type: 'buzzer',
              pins: ['positive', 'negative'],
              connections: [
                { from: 'positive', to: `D${pin}`, type: 'signal' },
                { from: 'negative', to: 'GND', type: 'ground' }
              ]
            });
            usedPins.add(`BUZZER_${pin}`);
          }
        }
      }

      // Detect motors from analogWrite (PWM)
      if (trimmed.includes('analogWrite')) {
        const pinMatch = trimmed.match(/analogWrite\s*\(\s*(\d+)\s*,/);
        if (pinMatch) {
          const pin = pinMatch[1];
          if (!usedPins.has(`MOTOR_${pin}`)) {
            components.push({
              type: 'motor',
              pins: ['positive', 'negative'],
              connections: [
                { from: 'positive', to: `D${pin}`, type: 'signal' },
                { from: 'negative', to: 'GND', type: 'ground' }
              ]
            });
            usedPins.add(`MOTOR_${pin}`);
          }
        }
      }
    });

    return components;
  }

  // Step 2: Generate EDA schematic from components
  generateEDASchematic(components: ComponentMapping[]): CircuitData {
    const connections: CircuitData['connections'] = [];
    
    // Generate connections based on component mappings
    components.forEach((component, index) => {
      component.connections.forEach(conn => {
        connections.push({
          from: { component: `${component.type}_${index}`, pin: conn.from },
          to: { component: 'arduino_0', pin: conn.to },
          type: 'wire'
        });
      });
    });

    // Calculate power requirements
    let totalCurrent = 0;
    components.forEach(comp => {
      switch (comp.type) {
        case 'led': totalCurrent += 20; break; // 20mA per LED
        case 'servo': totalCurrent += 500; break; // 500mA per servo
        case 'motor': totalCurrent += 200; break; // 200mA per small motor
        case 'sensor': totalCurrent += 5; break; // 5mA per sensor
        case 'buzzer': totalCurrent += 30; break; // 30mA per buzzer
      }
    });

    this.currentCircuit = {
      components,
      connections,
      power: {
        voltage: 5.0,
        current: totalCurrent
      }
    };

    return this.currentCircuit;
  }

  // Step 3: Generate PCB layout from schematic
  generatePCBLayout(circuit: CircuitData): PCBLayout {
    const pcbComponents: PCBLayout['components'] = [];
    const traces: PCBLayout['traces'] = [];

    // Place Arduino at center
    pcbComponents.push({
      id: 'arduino_0',
      type: 'arduino_uno',
      position: { x: 50, y: 50 },
      rotation: 0,
      footprint: 'ARDUINO_UNO'
    });

    // Auto-place other components around Arduino
    let angle = 0;
    const radius = 30;
    
    circuit.components.forEach((component, index) => {
      if (component.type !== 'arduino') {
        const x = 50 + Math.cos(angle) * radius;
        const y = 50 + Math.sin(angle) * radius;
        
        pcbComponents.push({
          id: `${component.type}_${index}`,
          type: component.type,
          position: { x, y },
          rotation: 0,
          footprint: this.getFootprint(component.type)
        });

        angle += (2 * Math.PI) / (circuit.components.length - 1);
      }
    });

    // Generate traces from connections
    circuit.connections.forEach(conn => {
      const fromComp = pcbComponents.find(c => c.id === conn.from.component);
      const toComp = pcbComponents.find(c => c.id === conn.to.component);
      
      if (fromComp && toComp) {
        traces.push({
          from: fromComp.position,
          to: toComp.position,
          width: conn.type === 'wire' ? 0.2 : 0.1,
          layer: 'top'
        });
      }
    });

    this.currentPCB = {
      components: pcbComponents,
      traces,
      dimensions: { width: 100, height: 100 }
    };

    return this.currentPCB;
  }

  private getFootprint(componentType: string): string {
    const footprints: Record<string, string> = {
      'led': 'LED_5MM',
      'resistor': 'R_0805',
      'capacitor': 'C_0805',
      'servo': 'SERVO_STANDARD',
      'motor': 'MOTOR_DC',
      'sensor': 'SENSOR_BREAKOUT',
      'buzzer': 'BUZZER_5MM'
    };
    return footprints[componentType] || 'GENERIC';
  }

  // Generate simulation configuration for EasyEDA
  generateSimulationConfig(): any {
    if (!this.currentCircuit) return null;

    const easyedaConfig = {
      version: 1,
      author: "EGPT Integration",
      editor: "easyeda",
      components: [] as any[],
      connections: [] as any[]
    };

    // Add Arduino
    easyedaConfig.components.push({
      type: "arduino-uno",
      id: "uno",
      position: { x: 0, y: 0 },
      properties: {}
    });

    // Add components based on circuit analysis
    let yOffset = 100;
    this.currentCircuit.components.forEach((component, index) => {
      if (component.type !== 'arduino') {
        const easyedaType = this.getEasyEDAComponentType(component.type);
        if (easyedaType) {
          easyedaConfig.components.push({
            type: easyedaType,
            id: `${component.type}_${index}`,
            position: { x: 200, y: yOffset },
            properties: this.getEasyEDAAttributes(component)
          });
          yOffset += 50;
        }
      }
    });

    // Add connections
    this.currentCircuit.connections.forEach(conn => {
      easyedaConfig.connections.push({
        from: `uno:${conn.to.pin}`,
        to: `${conn.from.component}:${conn.from.pin}`,
        type: this.getWireType(conn.type)
      });
    });

    return easyedaConfig;
  }

  private getEasyEDAComponentType(type: string): string | null {
    const mapping: Record<string, string> = {
      'led': 'led',
      'resistor': 'resistor',
      'servo': 'servo-motor',
      'buzzer': 'buzzer',
      'sensor': 'analog-sensor',
      'motor': 'dc-motor'
    };
    return mapping[type] || null;
  }

  private getEasyEDAAttributes(component: ComponentMapping): any {
    switch (component.type) {
      case 'led':
        return { color: 'red', voltage: '2V', current: '20mA' };
      case 'resistor':
        return { value: component.value || '220Ω', tolerance: '5%' };
      case 'servo':
        return { type: 'standard', voltage: '5V' };
      case 'buzzer':
        return { type: 'active', voltage: '5V' };
      default:
        return {};
    }
  }

  private getWireType(type: string): string {
    const types: Record<string, string> = {
      'power': 'power',
      'ground': 'ground',
      'signal': 'signal',
      'data': 'data',
      'wire': 'wire'
    };
    return types[type] || 'wire';
  }

  // Get current integration state
  getCurrentState() {
    return {
      code: this.currentCode,
      circuit: this.currentCircuit,
      pcb: this.currentPCB,
      hasIntegration: !!(this.currentCode && this.currentCircuit && this.currentPCB)
    };
  }

  // Generate comprehensive analysis report
  generateAnalysisReport(): string {
    if (!this.currentCircuit) return 'No circuit data available';

    const componentCount = this.currentCircuit.components.length - 1; // Exclude Arduino
    const powerConsumption = this.currentCircuit.power.current;
    const voltage = this.currentCircuit.power.voltage;
    const powerWatts = (voltage * powerConsumption) / 1000;

    return `
🔌 **Circuit Analysis Report**

**Components Detected:** ${componentCount}
${this.currentCircuit.components
  .filter(c => c.type !== 'arduino')
  .map(c => `• ${c.type.toUpperCase()}${c.value ? ` (${c.value})` : ''}`)
  .join('\n')}

**Power Analysis:**
• Supply Voltage: ${voltage}V
• Total Current: ${powerConsumption}mA
• Power Consumption: ${powerWatts.toFixed(2)}W
• Battery Life (9V): ~${((9 * 500) / powerConsumption).toFixed(1)} hours

**Connections:** ${this.currentCircuit.connections.length} wires
**PCB Dimensions:** ${this.currentPCB?.dimensions.width}mm × ${this.currentPCB?.dimensions.height}mm

**Recommendations:**
${powerConsumption > 500 ? '⚠️ High power consumption - consider external power supply' : '✅ Power consumption within Arduino limits'}
${componentCount > 10 ? '⚠️ Complex circuit - consider modular design' : '✅ Circuit complexity is manageable'}
${this.currentCircuit.connections.length > 20 ? '⚠️ Many connections - double-check wiring' : '✅ Connection count is reasonable'}

**EasyEDA Integration:**
✅ Circuit ready for PCB design
✅ Component library available
✅ Manufacturing files can be generated
    `.trim();
  }

  // Reset integration state
  reset(): void {
    this.currentCode = '';
    this.currentCircuit = null;
    this.currentPCB = null;
  }
}

export const integrationService = new IntegrationService();