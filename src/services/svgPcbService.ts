interface SVGPCBComponent {
  id: string;
  type: string;
  name: string;
  footprint: string;
  position: { x: number; y: number };
  rotation: number;
  pins: Array<{
    number: string;
    name: string;
    position: { x: number; y: number };
  }>;
  properties: Record<string, any>;
}

interface SVGPCBTrace {
  id: string;
  from: { component: string; pin: string; position: { x: number; y: number } };
  to: { component: string; pin: string; position: { x: number; y: number } };
  width: number;
  layer: 'top' | 'bottom';
  path: string;
}

interface SVGPCBBoard {
  width: number;
  height: number;
  thickness: number;
  layers: number;
  components: SVGPCBComponent[];
  traces: SVGPCBTrace[];
  vias: Array<{
    position: { x: number; y: number };
    diameter: number;
    drill: number;
  }>;
  outline: string; // SVG path for board outline
}

interface PCBManufacturingFiles {
  gerber_files: Array<{
    layer: string;
    filename: string;
    content: string;
  }>;
  drill_file: {
    filename: string;
    content: string;
  };
  bom: Array<{
    designator: string;
    value: string;
    package: string;
    description: string;
    quantity: number;
  }>;
  assembly_drawing: string; // SVG content
  pick_and_place: Array<{
    designator: string;
    x: number;
    y: number;
    rotation: number;
    layer: 'top' | 'bottom';
  }>;
}

class SVGPCBService {
  private currentBoard: SVGPCBBoard | null = null;
  private componentLibrary: Map<string, any> = new Map();

  constructor() {
    this.initializeComponentLibrary();
  }

  private initializeComponentLibrary(): void {
    // Arduino Uno footprint
    this.componentLibrary.set('arduino_uno', {
      width: 68.6,
      height: 53.4,
      pins: [
        // Digital pins
        { number: 'D0', name: 'RX', position: { x: 50.8, y: 2.54 } },
        { number: 'D1', name: 'TX', position: { x: 48.26, y: 2.54 } },
        { number: 'D2', name: 'D2', position: { x: 45.72, y: 2.54 } },
        { number: 'D3', name: 'D3', position: { x: 43.18, y: 2.54 } },
        { number: 'D4', name: 'D4', position: { x: 40.64, y: 2.54 } },
        { number: 'D5', name: 'D5', position: { x: 38.1, y: 2.54 } },
        { number: 'D6', name: 'D6', position: { x: 35.56, y: 2.54 } },
        { number: 'D7', name: 'D7', position: { x: 33.02, y: 2.54 } },
        { number: 'D8', name: 'D8', position: { x: 28.94, y: 2.54 } },
        { number: 'D9', name: 'D9', position: { x: 26.4, y: 2.54 } },
        { number: 'D10', name: 'D10', position: { x: 23.86, y: 2.54 } },
        { number: 'D11', name: 'D11', position: { x: 21.32, y: 2.54 } },
        { number: 'D12', name: 'D12', position: { x: 18.78, y: 2.54 } },
        { number: 'D13', name: 'D13', position: { x: 16.24, y: 2.54 } },
        // Analog pins
        { number: 'A0', name: 'A0', position: { x: 50.8, y: 50.8 } },
        { number: 'A1', name: 'A1', position: { x: 48.26, y: 50.8 } },
        { number: 'A2', name: 'A2', position: { x: 45.72, y: 50.8 } },
        { number: 'A3', name: 'A3', position: { x: 43.18, y: 50.8 } },
        { number: 'A4', name: 'A4', position: { x: 40.64, y: 50.8 } },
        { number: 'A5', name: 'A5', position: { x: 38.1, y: 50.8 } },
        // Power pins
        { number: 'VCC', name: '5V', position: { x: 33.02, y: 50.8 } },
        { number: 'GND', name: 'GND', position: { x: 28.94, y: 50.8 } }
      ],
      svg: `<rect x="0" y="0" width="68.6" height="53.4" fill="#1e40af" stroke="#1e3a8a" stroke-width="0.5" rx="2"/>
            <text x="34.3" y="26.7" text-anchor="middle" fill="white" font-size="4">Arduino Uno</text>`
    });

    // LED footprint
    this.componentLibrary.set('led', {
      width: 5,
      height: 5,
      pins: [
        { number: '1', name: 'anode', position: { x: 1.27, y: 2.5 } },
        { number: '2', name: 'cathode', position: { x: 3.73, y: 2.5 } }
      ],
      svg: `<circle cx="2.5" cy="2.5" r="2" fill="#dc2626" stroke="#991b1b" stroke-width="0.2"/>
            <line x1="1.27" y1="2.5" x2="0" y2="2.5" stroke="#374151" stroke-width="0.3"/>
            <line x1="3.73" y1="2.5" x2="5" y2="2.5" stroke="#374151" stroke-width="0.3"/>`
    });

    // Resistor footprint
    this.componentLibrary.set('resistor', {
      width: 10,
      height: 3,
      pins: [
        { number: '1', name: 'pin1', position: { x: 0, y: 1.5 } },
        { number: '2', name: 'pin2', position: { x: 10, y: 1.5 } }
      ],
      svg: `<rect x="2" y="0.5" width="6" height="2" fill="#fbbf24" stroke="#f59e0b" stroke-width="0.2"/>
            <line x1="0" y1="1.5" x2="2" y2="1.5" stroke="#374151" stroke-width="0.3"/>
            <line x1="8" y1="1.5" x2="10" y2="1.5" stroke="#374151" stroke-width="0.3"/>`
    });

    // Servo footprint
    this.componentLibrary.set('servo', {
      width: 20,
      height: 40,
      pins: [
        { number: '1', name: 'signal', position: { x: 2.54, y: 2.54 } },
        { number: '2', name: 'power', position: { x: 2.54, y: 5.08 } },
        { number: '3', name: 'ground', position: { x: 2.54, y: 7.62 } }
      ],
      svg: `<rect x="0" y="0" width="20" height="40" fill="#6b7280" stroke="#4b5563" stroke-width="0.5" rx="1"/>
            <text x="10" y="20" text-anchor="middle" fill="white" font-size="3">SERVO</text>`
    });

    // Buzzer footprint
    this.componentLibrary.set('buzzer', {
      width: 12,
      height: 12,
      pins: [
        { number: '1', name: 'positive', position: { x: 3, y: 6 } },
        { number: '2', name: 'negative', position: { x: 9, y: 6 } }
      ],
      svg: `<circle cx="6" cy="6" r="5" fill="#374151" stroke="#1f2937" stroke-width="0.3"/>
            <circle cx="6" cy="6" r="3" fill="#6b7280"/>
            <text x="6" y="7" text-anchor="middle" fill="white" font-size="2">BZ</text>`
    });

    // Sensor footprint (generic breakout board)
    this.componentLibrary.set('sensor', {
      width: 15,
      height: 10,
      pins: [
        { number: '1', name: 'vcc', position: { x: 2.54, y: 2.54 } },
        { number: '2', name: 'gnd', position: { x: 2.54, y: 5.08 } },
        { number: '3', name: 'signal', position: { x: 2.54, y: 7.62 } }
      ],
      svg: `<rect x="0" y="0" width="15" height="10" fill="#059669" stroke="#047857" stroke-width="0.3" rx="1"/>
            <text x="7.5" y="6" text-anchor="middle" fill="white" font-size="2">SENSOR</text>`
    });
  }

  async createPCBFromCircuit(circuitData: any, projectName: string): Promise<SVGPCBBoard> {
    const board: SVGPCBBoard = {
      width: 100,
      height: 80,
      thickness: 1.6,
      layers: 2,
      components: [],
      traces: [],
      vias: [],
      outline: `M 0 0 L 100 0 L 100 80 L 0 80 Z`
    };

    // Place Arduino at center
    const arduinoComponent: SVGPCBComponent = {
      id: 'arduino_1',
      type: 'arduino_uno',
      name: 'Arduino Uno',
      footprint: 'ARDUINO_UNO',
      position: { x: 50, y: 40 },
      rotation: 0,
      pins: this.componentLibrary.get('arduino_uno')?.pins || [],
      properties: {}
    };
    board.components.push(arduinoComponent);

    // Place other components around Arduino
    let angle = 0;
    const radius = 25;
    let componentIndex = 1;

    circuitData.components.forEach((comp: any) => {
      if (comp.type !== 'arduino') {
        const footprint = this.componentLibrary.get(comp.type);
        if (footprint) {
          const x = 50 + Math.cos(angle) * radius;
          const y = 40 + Math.sin(angle) * radius;

          const component: SVGPCBComponent = {
            id: `${comp.type}_${componentIndex}`,
            type: comp.type,
            name: comp.type.toUpperCase(),
            footprint: comp.type.toUpperCase(),
            position: { x, y },
            rotation: 0,
            pins: footprint.pins.map((pin: any) => ({
              ...pin,
              position: {
                x: x + pin.position.x,
                y: y + pin.position.y
              }
            })),
            properties: comp.properties || {}
          };

          board.components.push(component);
          componentIndex++;
          angle += (2 * Math.PI) / (circuitData.components.length - 1);
        }
      }
    });

    // Generate traces from connections
    circuitData.connections.forEach((conn: any, index: number) => {
      const fromComp = board.components.find(c => c.id === conn.from.component);
      const toComp = board.components.find(c => c.id === conn.to.component);

      if (fromComp && toComp) {
        const fromPin = fromComp.pins.find(p => p.name === conn.from.pin);
        const toPin = toComp.pins.find(p => p.name === conn.to.pin);

        if (fromPin && toPin) {
          const trace: SVGPCBTrace = {
            id: `trace_${index}`,
            from: {
              component: fromComp.id,
              pin: fromPin.name,
              position: fromPin.position
            },
            to: {
              component: toComp.id,
              pin: toPin.name,
              position: toPin.position
            },
            width: 0.2,
            layer: 'top',
            path: this.generateTracePath(fromPin.position, toPin.position)
          };
          board.traces.push(trace);
        }
      }
    });

    this.currentBoard = board;
    return board;
  }

  private generateTracePath(from: { x: number; y: number }, to: { x: number; y: number }): string {
    // Simple straight line for now, can be enhanced with routing algorithms
    return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
  }

  generateSVGVisualization(board: SVGPCBBoard): string {
    let svg = `<svg width="${board.width * 4}" height="${board.height * 4}" viewBox="0 0 ${board.width} ${board.height}" xmlns="http://www.w3.org/2000/svg">`;
    
    // Board outline
    svg += `<path d="${board.outline}" fill="#22c55e" stroke="#16a34a" stroke-width="0.5" opacity="0.8"/>`;
    
    // Grid pattern
    svg += `<defs>
      <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#16a34a" stroke-width="0.1" opacity="0.3"/>
      </pattern>
    </defs>`;
    svg += `<rect width="100%" height="100%" fill="url(#grid)" />`;

    // Traces (bottom layer first)
    board.traces.filter(t => t.layer === 'bottom').forEach(trace => {
      svg += `<path d="${trace.path}" stroke="#dc2626" stroke-width="${trace.width * 4}" fill="none" opacity="0.7"/>`;
    });

    // Traces (top layer)
    board.traces.filter(t => t.layer === 'top').forEach(trace => {
      svg += `<path d="${trace.path}" stroke="#2563eb" stroke-width="${trace.width * 4}" fill="none"/>`;
    });

    // Components
    board.components.forEach(component => {
      const footprint = this.componentLibrary.get(component.type);
      if (footprint) {
        svg += `<g transform="translate(${component.position.x - footprint.width/2}, ${component.position.y - footprint.height/2}) rotate(${component.rotation}, ${footprint.width/2}, ${footprint.height/2})">`;
        svg += footprint.svg;
        
        // Component pins
        component.pins.forEach(pin => {
          svg += `<circle cx="${pin.position.x - component.position.x + footprint.width/2}" cy="${pin.position.y - component.position.y + footprint.height/2}" r="0.5" fill="#fbbf24" stroke="#f59e0b" stroke-width="0.1"/>`;
        });
        
        svg += `</g>`;
      }
    });

    // Vias
    board.vias.forEach(via => {
      svg += `<circle cx="${via.position.x}" cy="${via.position.y}" r="${via.diameter/2}" fill="#6b7280" stroke="#374151" stroke-width="0.1"/>`;
      svg += `<circle cx="${via.position.x}" cy="${via.position.y}" r="${via.drill/2}" fill="#22c55e"/>`;
    });

    svg += '</svg>';
    return svg;
  }

  generateGerberFiles(board: SVGPCBBoard): PCBManufacturingFiles {
    const gerberFiles = [
      {
        layer: 'F.Cu',
        filename: 'pcb-F_Cu.gbr',
        content: this.generateCopperLayer(board, 'top')
      },
      {
        layer: 'B.Cu',
        filename: 'pcb-B_Cu.gbr',
        content: this.generateCopperLayer(board, 'bottom')
      },
      {
        layer: 'F.Mask',
        filename: 'pcb-F_Mask.gbr',
        content: this.generateSolderMask(board, 'top')
      },
      {
        layer: 'B.Mask',
        filename: 'pcb-B_Mask.gbr',
        content: this.generateSolderMask(board, 'bottom')
      },
      {
        layer: 'F.SilkS',
        filename: 'pcb-F_SilkS.gbr',
        content: this.generateSilkscreen(board, 'top')
      },
      {
        layer: 'Edge.Cuts',
        filename: 'pcb-Edge_Cuts.gbr',
        content: this.generateBoardOutline(board)
      }
    ];

    const bom = board.components.map(comp => ({
      designator: comp.id,
      value: comp.properties.value || 'N/A',
      package: comp.footprint,
      description: comp.name,
      quantity: 1
    }));

    const pickAndPlace = board.components.map(comp => ({
      designator: comp.id,
      x: comp.position.x,
      y: comp.position.y,
      rotation: comp.rotation,
      layer: 'top' as const
    }));

    return {
      gerber_files: gerberFiles,
      drill_file: {
        filename: 'pcb.drl',
        content: this.generateDrillFile(board)
      },
      bom,
      assembly_drawing: this.generateAssemblyDrawing(board),
      pick_and_place: pickAndPlace
    };
  }

  private generateCopperLayer(board: SVGPCBBoard, layer: 'top' | 'bottom'): string {
    let gerber = 'G04 #@! TF.FileFunction,Copper,L1,Top*\n';
    gerber += 'G04 #@! TF.CreationDate,2024-01-01T00:00:00+00:00*\n';
    gerber += 'G04 #@! TF.GenerationSoftware,SVG-PCB,1.0*\n';
    gerber += '%FSLAX36Y36*%\n';
    gerber += '%MOMM*%\n';
    
    // Add apertures
    gerber += '%ADD10C,0.200000*%\n'; // Trace width
    gerber += '%ADD11C,1.000000*%\n'; // Pad size
    
    // Draw traces for this layer
    board.traces.filter(t => t.layer === layer).forEach(trace => {
      gerber += 'G04 Trace*\n';
      gerber += 'D10*\n';
      gerber += `G01X${Math.round(trace.from.position.x * 1000000)}Y${Math.round(trace.from.position.y * 1000000)}D02*\n`;
      gerber += `G01X${Math.round(trace.to.position.x * 1000000)}Y${Math.round(trace.to.position.y * 1000000)}D01*\n`;
    });
    
    // Draw pads
    board.components.forEach(comp => {
      comp.pins.forEach(pin => {
        gerber += 'G04 Pad*\n';
        gerber += 'D11*\n';
        gerber += `G01X${Math.round(pin.position.x * 1000000)}Y${Math.round(pin.position.y * 1000000)}D03*\n`;
      });
    });
    
    gerber += 'M02*\n';
    return gerber;
  }

  private generateSolderMask(board: SVGPCBBoard, layer: 'top' | 'bottom'): string {
    let gerber = 'G04 #@! TF.FileFunction,Soldermask,Top*\n';
    gerber += '%FSLAX36Y36*%\n';
    gerber += '%MOMM*%\n';
    gerber += '%ADD10C,1.200000*%\n'; // Solder mask opening
    
    board.components.forEach(comp => {
      comp.pins.forEach(pin => {
        gerber += `G01X${Math.round(pin.position.x * 1000000)}Y${Math.round(pin.position.y * 1000000)}D03*\n`;
      });
    });
    
    gerber += 'M02*\n';
    return gerber;
  }

  private generateSilkscreen(board: SVGPCBBoard, layer: 'top' | 'bottom'): string {
    let gerber = 'G04 #@! TF.FileFunction,Legend,Top*\n';
    gerber += '%FSLAX36Y36*%\n';
    gerber += '%MOMM*%\n';
    gerber += '%ADD10C,0.150000*%\n'; // Silkscreen line width
    
    // Add component outlines and labels
    board.components.forEach(comp => {
      const footprint = this.componentLibrary.get(comp.type);
      if (footprint) {
        // Simple rectangle outline for now
        const x = comp.position.x - footprint.width/2;
        const y = comp.position.y - footprint.height/2;
        
        gerber += 'D10*\n';
        gerber += `G01X${Math.round(x * 1000000)}Y${Math.round(y * 1000000)}D02*\n`;
        gerber += `G01X${Math.round((x + footprint.width) * 1000000)}Y${Math.round(y * 1000000)}D01*\n`;
        gerber += `G01X${Math.round((x + footprint.width) * 1000000)}Y${Math.round((y + footprint.height) * 1000000)}D01*\n`;
        gerber += `G01X${Math.round(x * 1000000)}Y${Math.round((y + footprint.height) * 1000000)}D01*\n`;
        gerber += `G01X${Math.round(x * 1000000)}Y${Math.round(y * 1000000)}D01*\n`;
      }
    });
    
    gerber += 'M02*\n';
    return gerber;
  }

  private generateBoardOutline(board: SVGPCBBoard): string {
    let gerber = 'G04 #@! TF.FileFunction,Profile,NP*\n';
    gerber += '%FSLAX36Y36*%\n';
    gerber += '%MOMM*%\n';
    gerber += '%ADD10C,0.100000*%\n';
    
    gerber += 'D10*\n';
    gerber += `G01X0Y0D02*\n`;
    gerber += `G01X${Math.round(board.width * 1000000)}Y0D01*\n`;
    gerber += `G01X${Math.round(board.width * 1000000)}Y${Math.round(board.height * 1000000)}D01*\n`;
    gerber += `G01X0Y${Math.round(board.height * 1000000)}D01*\n`;
    gerber += `G01X0Y0D01*\n`;
    
    gerber += 'M02*\n';
    return gerber;
  }

  private generateDrillFile(board: SVGPCBBoard): string {
    let drill = 'M48\n';
    drill += 'INCH\n';
    drill += 'T1C0.0315\n'; // 0.8mm drill
    drill += '%\n';
    drill += 'T1\n';
    
    // Add drill holes for component pins
    board.components.forEach(comp => {
      comp.pins.forEach(pin => {
        drill += `X${Math.round(pin.position.x * 39370)}Y${Math.round(pin.position.y * 39370)}\n`;
      });
    });
    
    // Add via drill holes
    board.vias.forEach(via => {
      drill += `X${Math.round(via.position.x * 39370)}Y${Math.round(via.position.y * 39370)}\n`;
    });
    
    drill += 'M30\n';
    return drill;
  }

  private generateAssemblyDrawing(board: SVGPCBBoard): string {
    return this.generateSVGVisualization(board);
  }

  async exportPCB(format: 'gerber' | 'svg' | 'json' = 'gerber'): Promise<Blob | string> {
    if (!this.currentBoard) {
      throw new Error('No PCB board available for export');
    }

    switch (format) {
      case 'svg':
        return this.generateSVGVisualization(this.currentBoard);
      
      case 'json':
        return JSON.stringify(this.currentBoard, null, 2);
      
      case 'gerber':
        const manufacturingFiles = this.generateGerberFiles(this.currentBoard);
        
        // Create ZIP file content (simplified)
        let zipContent = '';
        manufacturingFiles.gerber_files.forEach(file => {
          zipContent += `${file.filename}:\n${file.content}\n\n`;
        });
        zipContent += `${manufacturingFiles.drill_file.filename}:\n${manufacturingFiles.drill_file.content}\n\n`;
        
        return new Blob([zipContent], { type: 'text/plain' });
      
      default:
        throw new Error('Unsupported export format');
    }
  }

  getCurrentBoard(): SVGPCBBoard | null {
    return this.currentBoard;
  }

  calculateCost(board: SVGPCBBoard, quantity: number = 5): any {
    const area = (board.width * board.height) / 10000; // cm²
    const baseCost = area * 0.5; // $0.50 per cm²
    const setupCost = 5.0;
    const componentCost = board.components.length * 2.5; // $2.50 per component average
    
    return {
      pcb_cost: baseCost * quantity,
      setup_cost: setupCost,
      component_cost: componentCost,
      total: (baseCost * quantity) + setupCost + componentCost,
      per_unit: ((baseCost * quantity) + setupCost + componentCost) / quantity
    };
  }

  reset(): void {
    this.currentBoard = null;
  }
}

export const svgPcbService = new SVGPCBService();