import React, { useEffect, useRef, useState } from 'react';
import { Download, Eye, RefreshCw } from 'lucide-react';
import { integrationService } from "../../../services/integrationService"; // ✅ correct


const EDA: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [circuitJSUrl, setCircuitJSUrl] = useState<string>('');
  const [showViewer, setShowViewer] = useState<boolean>(true);

  // Convert your internal data into CircuitJS1 format (.txt-based)
  const generateCircuitJSNetlist = (): string => {
    const state = integrationService.getCurrentState();
    if (!state?.circuit) return '';

    const { components, connections } = state.circuit;
    let netlist = '* eGPT CircuitJS Simulation\n\n';

    let nodeId = 1;
    const nodeMap: Record<string, string> = {};
    const getNode = (key: string) => {
      if (!nodeMap[key]) nodeMap[key] = `N${nodeId++}`;
      return nodeMap[key];
    };

    components.forEach((comp, i) => {
      const id = `${comp.type}_${i}`;
      switch (comp.type) {
        case 'resistor': {
          const n1 = getNode(`${id}_pin1`);
          const n2 = getNode(`${id}_pin2`);
          netlist += `R${i} ${n1} ${n2} ${comp.value || '220'}\n`;
          break;
        }
        case 'led': {
          const anode = getNode(`${id}_anode`);
          const cathode = getNode(`${id}_cathode`);
          netlist += `D${i} ${anode} ${cathode} LED\n`;
          break;
        }
        case 'buzzer': {
          const p = getNode(`${id}_positive`);
          const n = getNode(`${id}_negative`);
          netlist += `B${i} ${p} ${n}\n`;
          break;
        }
        case 'capacitor': {
          const a = getNode(`${id}_a`);
          const b = getNode(`${id}_b`);
          netlist += `C${i} ${a} ${b} 10u\n`;
          break;
        }
        default:
          break;
      }
    });

    connections.forEach((conn, i) => {
      const from = getNode(`${conn.from.component}_${conn.from.pin}`);
      const to = getNode(`${conn.to.component}_${conn.to.pin}`);
      netlist += `* wire ${i} from ${from} to ${to}\n`;
    });

    return netlist;
  };

  const loadCircuit = () => {
    const netlist = generateCircuitJSNetlist();
    const blob = new Blob([netlist], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    setCircuitJSUrl(url);
  };

  const downloadCircuit = () => {
    const netlist = generateCircuitJSNetlist();
    const blob = new Blob([netlist], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `egpt-circuit-${Date.now()}.txt`;
    a.click();
  };

  useEffect(() => {
    loadCircuit();
  }, []);

  return (
    <div className="w-full h-full flex flex-col bg-gray-50">
      <div className="p-2 flex items-center justify-between border-b bg-white">
        <h2 className="text-lg font-semibold">Schematic Simulator</h2>
        <div className="flex gap-2">
          <button onClick={loadCircuit} className="btn btn-sm bg-blue-600 text-white flex items-center gap-1 px-2 py-1 rounded hover:bg-blue-700">
            <RefreshCw size={14} /> Reload
          </button>
          <button onClick={downloadCircuit} className="btn btn-sm bg-green-600 text-white flex items-center gap-1 px-2 py-1 rounded hover:bg-green-700">
            <Download size={14} /> Download
          </button>
          <button onClick={() => setShowViewer(!showViewer)} className="btn btn-sm bg-gray-600 text-white flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-700">
            <Eye size={14} /> {showViewer ? 'Hide' : 'View'}
          </button>
        </div>
      </div>

      {showViewer && (
        <iframe
          ref={iframeRef}
          className="flex-grow w-full"
          title="CircuitJS Simulator"
          src={`https://www.falstad.com/circuit/circuitjs.html?load=${circuitJSUrl}`}
        />
      )}
    </div>
  );
};

export default EDA;
