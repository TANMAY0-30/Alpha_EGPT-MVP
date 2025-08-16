import * as Blockly from 'blockly';

class BlocklyService {
  private workspace: Blockly.WorkspaceSvg | null = null;

  initializeWorkspace(containerElement: HTMLElement): void {
    if (this.workspace) {
      this.workspace.dispose();
    }

    // Enhanced Blockly configuration for electronics
    const toolbox = {
      kind: 'categoryToolbox',
      contents: [
        {
          kind: 'category',
          name: 'Arduino Basics',
          colour: '#FF6B35',
          contents: [
            {
              kind: 'block',
              type: 'arduino_setup'
            },
            {
              kind: 'block',
              type: 'arduino_loop'
            },
            {
              kind: 'block',
              type: 'arduino_delay'
            },
            {
              kind: 'block',
              type: 'arduino_serial_begin'
            },
            {
              kind: 'block',
              type: 'arduino_serial_print'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Digital I/O',
          colour: '#4CAF50',
          contents: [
            {
              kind: 'block',
              type: 'arduino_pin_mode'
            },
            {
              kind: 'block',
              type: 'arduino_digital_write'
            },
            {
              kind: 'block',
              type: 'arduino_digital_read'
            },
            {
              kind: 'block',
              type: 'arduino_pin_number'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Analog I/O',
          colour: '#FF9800',
          contents: [
            {
              kind: 'block',
              type: 'arduino_analog_read'
            },
            {
              kind: 'block',
              type: 'arduino_analog_write'
            },
            {
              kind: 'block',
              type: 'arduino_map'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Sensors',
          colour: '#9C27B0',
          contents: [
            {
              kind: 'block',
              type: 'sensor_ultrasonic'
            },
            {
              kind: 'block',
              type: 'sensor_temperature'
            },
            {
              kind: 'block',
              type: 'sensor_light'
            },
            {
              kind: 'block',
              type: 'sensor_motion'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Actuators',
          colour: '#E91E63',
          contents: [
            {
              kind: 'block',
              type: 'actuator_servo'
            },
            {
              kind: 'block',
              type: 'actuator_motor'
            },
            {
              kind: 'block',
              type: 'actuator_buzzer'
            },
            {
              kind: 'block',
              type: 'actuator_led_rgb'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Logic',
          colour: '#2196F3',
          contents: [
            {
              kind: 'block',
              type: 'controls_if'
            },
            {
              kind: 'block',
              type: 'logic_compare'
            },
            {
              kind: 'block',
              type: 'logic_operation'
            },
            {
              kind: 'block',
              type: 'logic_negate'
            },
            {
              kind: 'block',
              type: 'logic_boolean'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Loops',
          colour: '#4CAF50',
          contents: [
            {
              kind: 'block',
              type: 'controls_repeat_ext'
            },
            {
              kind: 'block',
              type: 'controls_whileUntil'
            },
            {
              kind: 'block',
              type: 'controls_for'
            },
            {
              kind: 'block',
              type: 'controls_forEach'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Math',
          colour: '#FF5722',
          contents: [
            {
              kind: 'block',
              type: 'math_number'
            },
            {
              kind: 'block',
              type: 'math_arithmetic'
            },
            {
              kind: 'block',
              type: 'math_single'
            },
            {
              kind: 'block',
              type: 'math_trig'
            },
            {
              kind: 'block',
              type: 'math_constant'
            },
            {
              kind: 'block',
              type: 'math_random_int'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Text',
          colour: '#795548',
          contents: [
            {
              kind: 'block',
              type: 'text'
            },
            {
              kind: 'block',
              type: 'text_join'
            },
            {
              kind: 'block',
              type: 'text_length'
            }
          ]
        },
        {
          kind: 'category',
          name: 'Variables',
          colour: '#FF9800',
          custom: 'VARIABLE'
        },
        {
          kind: 'category',
          name: 'Functions',
          colour: '#9C27B0',
          custom: 'PROCEDURE'
        }
      ]
    };

    this.workspace = Blockly.inject(containerElement, {
      toolbox: toolbox,
      theme: this.createCustomTheme(),
      grid: {
        spacing: 20,
        length: 3,
        colour: '#334155',
        snap: true
      },
      zoom: {
        controls: true,
        wheel: true,
        startScale: 0.8,
        maxScale: 3,
        minScale: 0.3,
        scaleSpeed: 1.2
      },
      trashcan: true,
      scrollbars: true,
      sounds: false,
      oneBasedIndex: false,
      horizontalLayout: false,
      toolboxPosition: 'start',
      css: true,
      media: 'https://unpkg.com/blockly/media/',
      rtl: false
    });

    this.defineCustomBlocks();
    this.setupWorkspaceEvents();
  }

  private createCustomTheme(): Blockly.Theme {
    return Blockly.Theme.defineTheme('electronics_theme', {
      base: Blockly.Themes.Classic,
      componentStyles: {
        workspaceBackgroundColour: '#0f172a',
        toolboxBackgroundColour: '#1e293b',
        toolboxForegroundColour: '#e2e8f0',
        flyoutBackgroundColour: '#334155',
        flyoutForegroundColour: '#f1f5f9',
        flyoutOpacity: 0.95,
        scrollbarColour: '#64748b',
        insertionMarkerColour: '#3b82f6',
        insertionMarkerOpacity: 0.4,
        markerColour: '#fbbf24',
        cursorColour: '#f59e0b',
        selectedGlowColour: '#3b82f6',
        selectedGlowOpacity: 0.3,
        replacementGlowColour: '#10b981',
        replacementGlowOpacity: 0.3
      },
      blockStyles: {
        colour_blocks: {
          colourPrimary: '#a855f7',
          colourSecondary: '#9333ea',
          colourTertiary: '#7c3aed'
        },
        list_blocks: {
          colourPrimary: '#06b6d4',
          colourSecondary: '#0891b2',
          colourTertiary: '#0e7490'
        },
        logic_blocks: {
          colourPrimary: '#3b82f6',
          colourSecondary: '#2563eb',
          colourTertiary: '#1d4ed8'
        },
        loop_blocks: {
          colourPrimary: '#10b981',
          colourSecondary: '#059669',
          colourTertiary: '#047857'
        },
        math_blocks: {
          colourPrimary: '#f59e0b',
          colourSecondary: '#d97706',
          colourTertiary: '#b45309'
        },
        procedure_blocks: {
          colourPrimary: '#8b5cf6',
          colourSecondary: '#7c3aed',
          colourTertiary: '#6d28d9'
        },
        text_blocks: {
          colourPrimary: '#84cc16',
          colourSecondary: '#65a30d',
          colourTertiary: '#4d7c0f'
        },
        variable_blocks: {
          colourPrimary: '#f97316',
          colourSecondary: '#ea580c',
          colourTertiary: '#c2410c'
        }
      },
      categoryStyles: {
        colour_category: {
          colour: '#a855f7'
        },
        list_category: {
          colour: '#06b6d4'
        },
        logic_category: {
          colour: '#3b82f6'
        },
        loop_category: {
          colour: '#10b981'
        },
        math_category: {
          colour: '#f59e0b'
        },
        procedure_category: {
          colour: '#8b5cf6'
        },
        text_category: {
          colour: '#84cc16'
        },
        variable_category: {
          colour: '#f97316'
        }
      }
    });
  }

  private defineCustomBlocks(): void {
    // Arduino Setup Block
    Blockly.Blocks['arduino_setup'] = {
      init: function() {
        this.appendDummyInput()
          .appendField("🔧 Arduino Setup");
        this.appendStatementInput("SETUP_CODE")
          .setCheck(null);
        this.setColour('#FF6B35');
        this.setTooltip("Arduino setup function - runs once when the board starts");
        this.setHelpUrl("https://www.arduino.cc/reference/en/language/structure/sketch/setup/");
      }
    };

    // Arduino Loop Block
    Blockly.Blocks['arduino_loop'] = {
      init: function() {
        this.appendDummyInput()
          .appendField("🔄 Arduino Loop");
        this.appendStatementInput("LOOP_CODE")
          .setCheck(null);
        this.setColour('#FF6B35');
        this.setTooltip("Arduino loop function - runs continuously");
        this.setHelpUrl("https://www.arduino.cc/reference/en/language/structure/sketch/loop/");
      }
    };

    // Pin Mode Block
    Blockly.Blocks['arduino_pin_mode'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("📌 Set Pin");
        this.appendDummyInput()
          .appendField("Mode")
          .appendField(new Blockly.FieldDropdown([
            ["INPUT", "INPUT"],
            ["OUTPUT", "OUTPUT"],
            ["INPUT_PULLUP", "INPUT_PULLUP"]
          ]), "MODE");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#4CAF50');
        this.setTooltip("Configure a pin as input or output");
      }
    };

    // Digital Write Block
    Blockly.Blocks['arduino_digital_write'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("💡 Digital Write Pin");
        this.appendValueInput("VALUE")
          .setCheck("Boolean")
          .appendField("Value");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#4CAF50');
        this.setTooltip("Write HIGH or LOW to a digital pin");
      }
    };

    // Digital Read Block
    Blockly.Blocks['arduino_digital_read'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("📖 Digital Read Pin");
        this.setOutput(true, "Boolean");
        this.setColour('#4CAF50');
        this.setTooltip("Read the value from a digital pin");
      }
    };

    // Analog Read Block
    Blockly.Blocks['arduino_analog_read'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("📊 Analog Read Pin");
        this.setOutput(true, "Number");
        this.setColour('#FF9800');
        this.setTooltip("Read analog value from pin (0-1023)");
      }
    };

    // Analog Write Block
    Blockly.Blocks['arduino_analog_write'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("🎛️ Analog Write Pin");
        this.appendValueInput("VALUE")
          .setCheck("Number")
          .appendField("Value (0-255)");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#FF9800');
        this.setTooltip("Write PWM value to pin (0-255)");
      }
    };

    // Pin Number Block
    Blockly.Blocks['arduino_pin_number'] = {
      init: function() {
        this.appendDummyInput()
          .appendField("Pin")
          .appendField(new Blockly.FieldDropdown([
            ["0", "0"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"],
            ["6", "6"], ["7", "7"], ["8", "8"], ["9", "9"], ["10", "10"], ["11", "11"],
            ["12", "12"], ["13", "13"], ["A0", "A0"], ["A1", "A1"], ["A2", "A2"],
            ["A3", "A3"], ["A4", "A4"], ["A5", "A5"]
          ]), "PIN");
        this.setOutput(true, "Number");
        this.setColour('#607D8B');
        this.setTooltip("Arduino pin number");
      }
    };

    // Delay Block
    Blockly.Blocks['arduino_delay'] = {
      init: function() {
        this.appendValueInput("TIME")
          .setCheck("Number")
          .appendField("⏱️ Delay");
        this.appendDummyInput()
          .appendField("milliseconds");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#FF6B35');
        this.setTooltip("Pause the program for specified milliseconds");
      }
    };

    // Serial Begin Block
    Blockly.Blocks['arduino_serial_begin'] = {
      init: function() {
        this.appendValueInput("BAUD")
          .setCheck("Number")
          .appendField("📡 Serial Begin");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#FF6B35');
        this.setTooltip("Initialize serial communication");
      }
    };

    // Serial Print Block
    Blockly.Blocks['arduino_serial_print'] = {
      init: function() {
        this.appendValueInput("TEXT")
          .appendField("🖨️ Serial Print");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#FF6B35');
        this.setTooltip("Print text to serial monitor");
      }
    };

    // Sensor Blocks
    Blockly.Blocks['sensor_ultrasonic'] = {
      init: function() {
        this.appendValueInput("TRIG_PIN")
          .setCheck("Number")
          .appendField("📏 Ultrasonic Sensor Trig Pin");
        this.appendValueInput("ECHO_PIN")
          .setCheck("Number")
          .appendField("Echo Pin");
        this.setOutput(true, "Number");
        this.setColour('#9C27B0');
        this.setTooltip("Get distance from ultrasonic sensor in cm");
      }
    };

    Blockly.Blocks['sensor_temperature'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("🌡️ Temperature Sensor Pin");
        this.setOutput(true, "Number");
        this.setColour('#9C27B0');
        this.setTooltip("Read temperature in Celsius");
      }
    };

    // Actuator Blocks
    Blockly.Blocks['actuator_servo'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("🔄 Servo Pin");
        this.appendValueInput("ANGLE")
          .setCheck("Number")
          .appendField("Angle (0-180)");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#E91E63');
        this.setTooltip("Control servo motor angle");
      }
    };

    Blockly.Blocks['actuator_buzzer'] = {
      init: function() {
        this.appendValueInput("PIN")
          .setCheck("Number")
          .appendField("🔊 Buzzer Pin");
        this.appendValueInput("FREQUENCY")
          .setCheck("Number")
          .appendField("Frequency");
        this.appendValueInput("DURATION")
          .setCheck("Number")
          .appendField("Duration (ms)");
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setColour('#E91E63');
        this.setTooltip("Play tone on buzzer");
      }
    };

    // Add code generators
    this.defineCodeGenerators();
  }

  private defineCodeGenerators(): void {
    // Arduino code generator
    const arduinoGenerator = new Blockly.Generator('Arduino');

    // Set order of operations
    arduinoGenerator.ORDER_ATOMIC = 0;
    arduinoGenerator.ORDER_NEW = 1;
    arduinoGenerator.ORDER_MEMBER = 2;
    arduinoGenerator.ORDER_FUNCTION_CALL = 2;
    arduinoGenerator.ORDER_INCREMENT = 3;
    arduinoGenerator.ORDER_DECREMENT = 3;
    arduinoGenerator.ORDER_BITWISE_NOT = 4;
    arduinoGenerator.ORDER_UNARY_PLUS = 4;
    arduinoGenerator.ORDER_UNARY_MINUS = 4;
    arduinoGenerator.ORDER_LOGICAL_NOT = 4;
    arduinoGenerator.ORDER_TYPEOF = 4;
    arduinoGenerator.ORDER_VOID = 4;
    arduinoGenerator.ORDER_DELETE = 4;
    arduinoGenerator.ORDER_AWAIT = 4;
    arduinoGenerator.ORDER_EXPONENTIATION = 5;
    arduinoGenerator.ORDER_MULTIPLICATION = 6;
    arduinoGenerator.ORDER_DIVISION = 6;
    arduinoGenerator.ORDER_MODULUS = 6;
    arduinoGenerator.ORDER_SUBTRACTION = 7;
    arduinoGenerator.ORDER_ADDITION = 7;
    arduinoGenerator.ORDER_BITWISE_SHIFT = 8;
    arduinoGenerator.ORDER_RELATIONAL = 9;
    arduinoGenerator.ORDER_IN = 9;
    arduinoGenerator.ORDER_INSTANCEOF = 9;
    arduinoGenerator.ORDER_EQUALITY = 10;
    arduinoGenerator.ORDER_BITWISE_AND = 11;
    arduinoGenerator.ORDER_BITWISE_XOR = 12;
    arduinoGenerator.ORDER_BITWISE_OR = 13;
    arduinoGenerator.ORDER_LOGICAL_AND = 14;
    arduinoGenerator.ORDER_LOGICAL_OR = 15;
    arduinoGenerator.ORDER_CONDITIONAL = 16;
    arduinoGenerator.ORDER_ASSIGNMENT = 17;
    arduinoGenerator.ORDER_YIELD = 17;
    arduinoGenerator.ORDER_COMMA = 18;
    arduinoGenerator.ORDER_NONE = 99;

    // Arduino Setup
    arduinoGenerator.forBlock['arduino_setup'] = function(block: any) {
      const statements = arduinoGenerator.statementToCode(block, 'SETUP_CODE');
      return `void setup() {\n${statements}}\n\n`;
    };

    // Arduino Loop
    arduinoGenerator.forBlock['arduino_loop'] = function(block: any) {
      const statements = arduinoGenerator.statementToCode(block, 'LOOP_CODE');
      return `void loop() {\n${statements}}\n`;
    };

    // Pin Mode
    arduinoGenerator.forBlock['arduino_pin_mode'] = function(block: any) {
      const pin = arduinoGenerator.valueToCode(block, 'PIN', arduinoGenerator.ORDER_ATOMIC);
      const mode = block.getFieldValue('MODE');
      return `  pinMode(${pin}, ${mode});\n`;
    };

    // Digital Write
    arduinoGenerator.forBlock['arduino_digital_write'] = function(block: any) {
      const pin = arduinoGenerator.valueToCode(block, 'PIN', arduinoGenerator.ORDER_ATOMIC);
      const value = arduinoGenerator.valueToCode(block, 'VALUE', arduinoGenerator.ORDER_ATOMIC);
      return `  digitalWrite(${pin}, ${value});\n`;
    };

    // Digital Read
    arduinoGenerator.forBlock['arduino_digital_read'] = function(block: any) {
      const pin = arduinoGenerator.valueToCode(block, 'PIN', arduinoGenerator.ORDER_ATOMIC);
      return [`digitalRead(${pin})`, arduinoGenerator.ORDER_FUNCTION_CALL];
    };

    // Analog Read
    arduinoGenerator.forBlock['arduino_analog_read'] = function(block: any) {
      const pin = arduinoGenerator.valueToCode(block, 'PIN', arduinoGenerator.ORDER_ATOMIC);
      return [`analogRead(${pin})`, arduinoGenerator.ORDER_FUNCTION_CALL];
    };

    // Analog Write
    arduinoGenerator.forBlock['arduino_analog_write'] = function(block: any) {
      const pin = arduinoGenerator.valueToCode(block, 'PIN', arduinoGenerator.ORDER_ATOMIC);
      const value = arduinoGenerator.valueToCode(block, 'VALUE', arduinoGenerator.ORDER_ATOMIC);
      return `  analogWrite(${pin}, ${value});\n`;
    };

    // Pin Number
    arduinoGenerator.forBlock['arduino_pin_number'] = function(block: any) {
      const pin = block.getFieldValue('PIN');
      return [pin, arduinoGenerator.ORDER_ATOMIC];
    };

    // Delay
    arduinoGenerator.forBlock['arduino_delay'] = function(block: any) {
      const time = arduinoGenerator.valueToCode(block, 'TIME', arduinoGenerator.ORDER_ATOMIC);
      return `  delay(${time});\n`;
    };

    // Serial Begin
    arduinoGenerator.forBlock['arduino_serial_begin'] = function(block: any) {
      const baud = arduinoGenerator.valueToCode(block, 'BAUD', arduinoGenerator.ORDER_ATOMIC);
      return `  Serial.begin(${baud});\n`;
    };

    // Serial Print
    arduinoGenerator.forBlock['arduino_serial_print'] = function(block: any) {
      const text = arduinoGenerator.valueToCode(block, 'TEXT', arduinoGenerator.ORDER_ATOMIC);
      return `  Serial.println(${text});\n`;
    };

    // Ultrasonic Sensor
    arduinoGenerator.forBlock['sensor_ultrasonic'] = function(block: any) {
      const trigPin = arduinoGenerator.valueToCode(block, 'TRIG_PIN', arduinoGenerator.ORDER_ATOMIC);
      const echoPin = arduinoGenerator.valueToCode(block, 'ECHO_PIN', arduinoGenerator.ORDER_ATOMIC);
      
      const functionName = 'getUltrasonicDistance';
      const functionCode = `
long ${functionName}(int trigPin, int echoPin) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long duration = pulseIn(echoPin, HIGH);
  long distance = duration * 0.034 / 2;
  return distance;
}`;

      arduinoGenerator.definitions_[functionName] = functionCode;
      return [`${functionName}(${trigPin}, ${echoPin})`, arduinoGenerator.ORDER_FUNCTION_CALL];
    };

    // Servo Control
    arduinoGenerator.forBlock['actuator_servo'] = function(block: any) {
      const pin = arduinoGenerator.valueToCode(block, 'PIN', arduinoGenerator.ORDER_ATOMIC);
      const angle = arduinoGenerator.valueToCode(block, 'ANGLE', arduinoGenerator.ORDER_ATOMIC);
      
      arduinoGenerator.definitions_['include_servo'] = '#include <Servo.h>';
      arduinoGenerator.definitions_[`servo_${pin}`] = `Servo servo_${pin};`;
      arduinoGenerator.setups_[`servo_${pin}`] = `  servo_${pin}.attach(${pin});`;
      
      return `  servo_${pin}.write(${angle});\n`;
    };

    // Buzzer
    arduinoGenerator.forBlock['actuator_buzzer'] = function(block: any) {
      const pin = arduinoGenerator.valueToCode(block, 'PIN', arduinoGenerator.ORDER_ATOMIC);
      const frequency = arduinoGenerator.valueToCode(block, 'FREQUENCY', arduinoGenerator.ORDER_ATOMIC);
      const duration = arduinoGenerator.valueToCode(block, 'DURATION', arduinoGenerator.ORDER_ATOMIC);
      return `  tone(${pin}, ${frequency}, ${duration});\n`;
    };

    this.codeGenerator = arduinoGenerator;
  }

  private setupWorkspaceEvents(): void {
    if (!this.workspace) return;

    // Listen for workspace changes
    this.workspace.addChangeListener((event: any) => {
      if (event.type === Blockly.Events.BLOCK_CREATE ||
          event.type === Blockly.Events.BLOCK_DELETE ||
          event.type === Blockly.Events.BLOCK_CHANGE ||
          event.type === Blockly.Events.BLOCK_MOVE) {
        // Auto-generate code on changes
        this.generateArduinoCode();
      }
    });
  }

  private codeGenerator: any;

  generateArduinoCode(): string {
    if (!this.workspace || !this.codeGenerator) {
      return '// No blocks to generate code from';
    }

    try {
      // Get all top-level blocks
      const topBlocks = this.workspace.getTopBlocks(true);
      let setupCode = '';
      let loopCode = '';
      let otherCode = '';
      let includes = '';
      let definitions = '';

      // Process each top-level block
      topBlocks.forEach((block: any) => {
        const blockCode = this.codeGenerator.blockToCode(block);
        
        if (block.type === 'arduino_setup') {
          setupCode = blockCode;
        } else if (block.type === 'arduino_loop') {
          loopCode = blockCode;
        } else {
          otherCode += blockCode;
        }
      });

      // Add includes and definitions
      if (this.codeGenerator.definitions_) {
        Object.values(this.codeGenerator.definitions_).forEach((def: any) => {
          if (def.includes('#include')) {
            includes += def + '\n';
          } else {
            definitions += def + '\n';
          }
        });
      }

      // Combine all code
      let fullCode = '';
      if (includes) fullCode += includes + '\n';
      if (definitions) fullCode += definitions + '\n';
      if (setupCode) fullCode += setupCode;
      if (loopCode) fullCode += loopCode;
      if (otherCode) fullCode += '\n' + otherCode;

      return fullCode || '// Empty workspace - drag blocks to start coding!';
    } catch (error) {
      console.error('Code generation error:', error);
      return '// Error generating code - check your blocks';
    }
  }

  getBlocksAsJSON(): string {
    if (!this.workspace) {
      return '{}';
    }

    const state = Blockly.serialization.workspaces.save(this.workspace);
    return JSON.stringify(state, null, 2);
  }

  loadBlocksFromJSON(json: string): void {
    if (!this.workspace) {
      return;
    }

    try {
      const state = JSON.parse(json);
      Blockly.serialization.workspaces.load(state, this.workspace);
    } catch (error) {
      console.error('Failed to load blocks:', error);
    }
  }

  clearWorkspace(): void {
    if (this.workspace) {
      this.workspace.clear();
    }
  }

  getWorkspaceXml(): string {
    if (!this.workspace) return '';
    const xml = Blockly.Xml.workspaceToDom(this.workspace);
    return Blockly.Xml.domToText(xml);
  }

  loadWorkspaceXml(xml: string): void {
    if (!this.workspace) return;
    try {
      const dom = Blockly.Xml.textToDom(xml);
      Blockly.Xml.domToWorkspace(dom, this.workspace);
    } catch (error) {
      console.error('Failed to load XML:', error);
    }
  }

  dispose(): void {
    if (this.workspace) {
      this.workspace.dispose();
      this.workspace = null;
    }
  }
}

export const blocklyService = new BlocklyService();