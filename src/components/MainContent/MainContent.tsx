import React, { useState } from 'react';
import { BlockCoding } from './sections/BlockCoding';
import EDA from './sections/EDA'; // ✅ correct for default export



interface MainContentProps {
  activeSection: 'block-coding' | 'eda' | 'pcb-simulation';
}

export function MainContent({ activeSection }: MainContentProps) {
  const [sharedCode, setSharedCode] = useState<string>('');
  const [sharedCircuit, setSharedCircuit] = useState<any>(null);

  const handleCodeGenerated = (code: string) => {
    setSharedCode(code);
  };

  const handleCircuitGenerated = (circuit: any) => {
    setSharedCircuit(circuit);
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'block-coding':
        return (
          <BlockCoding 
            onCodeGenerated={handleCodeGenerated}
            onCircuitGenerated={handleCircuitGenerated}
          />
        );
      case 'eda':
        return <EDA circuitData={sharedCircuit} />;
      case 'pcb-simulation':
        return (
          <PCBSimulation 
            circuitData={sharedCircuit}
            arduinoCode={sharedCode}
          />
        );
      default:
        return (
          <BlockCoding 
            onCodeGenerated={handleCodeGenerated}
            onCircuitGenerated={handleCircuitGenerated}
          />
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-900/30">
      {renderContent()}
    </div>
  );
}