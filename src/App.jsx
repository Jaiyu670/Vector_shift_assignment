// ===================================
// App.js - Main Application Component
// ===================================

import React, { useState, useRef, useCallback } from 'react';
import ReactFlow, { 
  Controls, 
  Background, 
  MiniMap,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
} from 'reactflow';
import { create } from 'zustand';
import 'reactflow/dist/style.css';

// ===================================
// STORE (store.js)
// ===================================

const useStore = create((set, get) => ({
  nodes: [],
  edges: [],
  nodeIDs: {},
  getNodeID: (type) => {
    const newIDs = {...get().nodeIDs};
    if (newIDs[type] === undefined) {
      newIDs[type] = 0;
    }
    newIDs[type] += 1;
    set({nodeIDs: newIDs});
    return `${type}-${newIDs[type]}`;
  },
  addNode: (node) => {
    set({
      nodes: [...get().nodes, node]
    });
  },
  onNodesChange: (changes) => {
    set({
      nodes: applyNodeChanges(changes, get().nodes),
    });
  },
  onEdgesChange: (changes) => {
    set({
      edges: applyEdgeChanges(changes, get().edges),
    });
  },
  onConnect: (connection) => {
    set({
      edges: addEdge({
        ...connection, 
        type: 'smoothstep', 
        animated: true, 
        markerEnd: {type: MarkerType.Arrow, height: '20px', width: '20px'}
      }, get().edges),
    });
  },
  updateNodeField: (nodeId, fieldName, fieldValue) => {
    set({
      nodes: get().nodes.map((node) => {
        if (node.id === nodeId) {
          node.data = { ...node.data, [fieldName]: fieldValue };
        }
        return node;
      }),
    });
  },
}));

// ===================================
// BASE NODE COMPONENT (Node Abstraction)
// ===================================

const BaseNode = ({ id, data, config }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);
  const [localState, setLocalState] = useState(config.initialState || {});

  const handleFieldChange = (fieldName, value) => {
    setLocalState(prev => ({ ...prev, [fieldName]: value }));
    updateNodeField(id, fieldName, value);
  };

  // Extract variables from text (for Text node - Part 3)
  const extractVariables = (text) => {
    const regex = /\{\{(\s*[\w]+\s*)\}\}/g;
    const matches = [];
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push(match[1].trim());
    }
    return matches;
  };

  const variables = config.type === 'text' && localState.text 
    ? extractVariables(localState.text) 
    : [];

  // Calculate dynamic height for text node (Part 3)
  const textRows = localState.text ? Math.ceil(localState.text.length / 30) : 1;
  const dynamicHeight = config.type === 'text' 
    ? Math.max(120, 80 + textRows * 20 + variables.length * 25) 
    : config.height || 100;

  return (
    <div style={{
      width: config.width || 220,
      minHeight: dynamicHeight,
      border: '2px solid #4F46E5',
      borderRadius: '12px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '12px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      color: 'white',
    }}>
      {/* Input Handles */}
      {config.inputs?.map((input, idx) => (
        <div key={input.id}>
          <div
            style={{
              position: 'absolute',
              left: '-8px',
              top: config.inputs.length > 1 ? `${(idx + 1) * 100 / (config.inputs.length + 1)}%` : '50%',
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              background: '#10B981',
              border: '2px solid white',
              transform: 'translateY(-50%)',
            }}
            className="react-flow__handle"
            data-handleid={`${id}-${input.id}`}
            data-nodeid={id}
            data-handlepos="left"
          />
          {input.label && (
            <span style={{
              position: 'absolute',
              left: '20px',
              top: config.inputs.length > 1 ? `${(idx + 1) * 100 / (config.inputs.length + 1)}%` : '50%',
              transform: 'translateY(-50%)',
              fontSize: '10px',
              color: '#E0E7FF',
            }}>
              {input.label}
            </span>
          )}
        </div>
      ))}

      {/* Dynamic variable handles for Text node (Part 3) */}
      {config.type === 'text' && variables.map((variable, idx) => (
        <div key={`var-${variable}-${idx}`}>
          <div
            style={{
              position: 'absolute',
              left: '-8px',
              top: `${60 + idx * 25}px`,
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              background: '#F59E0B',
              border: '2px solid white',
            }}
            className="react-flow__handle"
            data-handleid={`${id}-${variable}`}
            data-nodeid={id}
            data-handlepos="left"
          />
          <span style={{
            position: 'absolute',
            left: '20px',
            top: `${60 + idx * 25}px`,
            fontSize: '10px',
            color: '#FEF3C7',
          }}>
            {variable}
          </span>
        </div>
      ))}

      {/* Header */}
      <div style={{
        fontWeight: 'bold',
        fontSize: '14px',
        marginBottom: '8px',
        textAlign: 'center',
        borderBottom: '1px solid rgba(255,255,255,0.3)',
        paddingBottom: '6px',
      }}>
        {config.label}
      </div>

      {/* Content */}
      <div style={{ fontSize: '12px' }}>
        {config.fields?.map((field) => (
          <div key={field.name} style={{ marginBottom: '8px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '11px' }}>
              {field.label}:
            </label>
            {field.type === 'text' && (
              <input
                type="text"
                value={localState[field.name] || field.default || ''}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px',
                  borderRadius: '4px',
                  border: 'none',
                  fontSize: '11px',
                }}
              />
            )}
            {field.type === 'textarea' && (
              <textarea
                value={localState[field.name] || field.default || ''}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px',
                  borderRadius: '4px',
                  border: 'none',
                  fontSize: '11px',
                  minHeight: '40px',
                  resize: 'vertical',
                }}
              />
            )}
            {field.type === 'select' && (
              <select
                value={localState[field.name] || field.default || field.options[0]}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px',
                  borderRadius: '4px',
                  border: 'none',
                  fontSize: '11px',
                }}
              >
                {field.options.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            )}
          </div>
        ))}
      </div>

      {/* Output Handles */}
      {config.outputs?.map((output, idx) => (
        <div key={output.id}>
          <div
            style={{
              position: 'absolute',
              right: '-8px',
              top: config.outputs.length > 1 ? `${(idx + 1) * 100 / (config.outputs.length + 1)}%` : '50%',
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              background: '#EF4444',
              border: '2px solid white',
              transform: 'translateY(-50%)',
            }}
            className="react-flow__handle"
            data-handleid={`${id}-${output.id}`}
            data-nodeid={id}
            data-handlepos="right"
          />
        </div>
      ))}
    </div>
  );
};

// ===================================
// NODE CONFIGURATIONS (Part 1: Abstraction)
// ===================================

const nodeConfigs = {
  customInput: {
    label: 'Input',
    type: 'customInput',
    width: 220,
    height: 120,
    outputs: [{id: 'value'}],
    fields: [
      {name: 'inputName', label: 'Name', type: 'text', default: 'input_'},
      {name: 'inputType', label: 'Type', type: 'select', options: ['Text', 'File'], default: 'Text'}
    ],
  },
  customOutput: {
    label: 'Output',
    type: 'customOutput',
    width: 220,
    height: 120,
    inputs: [{id: 'value'}],
    fields: [
      {name: 'outputName', label: 'Name', type: 'text', default: 'output_'},
      {name: 'outputType', label: 'Type', type: 'select', options: ['Text', 'Image'], default: 'Text'}
    ],
  },
  llm: {
    label: 'LLM',
    type: 'llm',
    width: 220,
    height: 100,
    inputs: [{id: 'system', label: 'System'}, {id: 'prompt', label: 'Prompt'}],
    outputs: [{id: 'response'}],
    fields: [],
  },
  text: {
    label: 'Text',
    type: 'text',
    width: 240,
    height: 120,
    outputs: [{id: 'output'}],
    fields: [
      {name: 'text', label: 'Text', type: 'textarea', default: '{{input}}'}
    ],
    initialState: {text: '{{input}}'}
  },
  // FIVE NEW NODES (Part 1: Demonstrating Abstraction)
  filter: {
    label: 'Filter',
    type: 'filter',
    width: 220,
    height: 120,
    inputs: [{id: 'input'}],
    outputs: [{id: 'output'}],
    fields: [
      {name: 'condition', label: 'Condition', type: 'text', default: 'value > 0'},
    ],
  },
  transform: {
    label: 'Transform',
    type: 'transform',
    width: 220,
    height: 120,
    inputs: [{id: 'input'}],
    outputs: [{id: 'output'}],
    fields: [
      {name: 'operation', label: 'Operation', type: 'select', options: ['Uppercase', 'Lowercase', 'Trim', 'Reverse'], default: 'Uppercase'}
    ],
  },
  aggregator: {
    label: 'Aggregator',
    type: 'aggregator',
    width: 220,
    height: 120,
    inputs: [{id: 'input1'}, {id: 'input2'}],
    outputs: [{id: 'output'}],
    fields: [
      {name: 'method', label: 'Method', type: 'select', options: ['Concat', 'Merge', 'Sum'], default: 'Concat'}
    ],
  },
  validator: {
    label: 'Validator',
    type: 'validator',
    width: 220,
    height: 120,
    inputs: [{id: 'input'}],
    outputs: [{id: 'valid'}, {id: 'invalid'}],
    fields: [
      {name: 'rule', label: 'Validation Rule', type: 'text', default: 'length > 0'}
    ],
  },
  apiCall: {
    label: 'API Call',
    type: 'apiCall',
    width: 220,
    height: 140,
    inputs: [{id: 'url'}, {id: 'payload'}],
    outputs: [{id: 'response'}],
    fields: [
      {name: 'method', label: 'Method', type: 'select', options: ['GET', 'POST', 'PUT', 'DELETE'], default: 'GET'},
      {name: 'endpoint', label: 'Endpoint', type: 'text', default: '/api/data'}
    ],
  },
};

// Create node types from configurations
const nodeTypes = Object.keys(nodeConfigs).reduce((acc, key) => {
  acc[key] = (props) => <BaseNode {...props} config={nodeConfigs[key]} />;
  return acc;
}, {});

// ===================================
// DRAGGABLE NODE COMPONENT
// ===================================

const DraggableNode = ({ type, label }) => {
  const onDragStart = (event, nodeType) => {
    const appData = { nodeType };
    event.target.style.cursor = 'grabbing';
    event.dataTransfer.setData('application/reactflow', JSON.stringify(appData));
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      onDragStart={(event) => onDragStart(event, type)}
      onDragEnd={(event) => (event.target.style.cursor = 'grab')}
      style={{ 
        cursor: 'grab', 
        minWidth: '90px', 
        height: '60px',
        display: 'flex', 
        alignItems: 'center', 
        borderRadius: '8px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        justifyContent: 'center', 
        flexDirection: 'column',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        transition: 'transform 0.2s',
      }} 
      draggable
      onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
      onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
    >
      <span style={{ color: '#fff', fontSize: '13px', fontWeight: '500' }}>{label}</span>
    </div>
  );
};

// ===================================
// TOOLBAR COMPONENT (Part 2: Styling)
// ===================================

const PipelineToolbar = () => {
  return (
    <div style={{ 
      padding: '20px', 
      background: 'linear-gradient(90deg, #1a1a2e 0%, #16213e 100%)',
      borderBottom: '2px solid #4F46E5',
    }}>
      <h2 style={{ color: 'white', marginTop: 0, marginBottom: '15px' }}>Welcome to Jaimin's Pipeline Builder : </h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <DraggableNode type='customInput' label='Input' />
        <DraggableNode type='llm' label='LLM' />
        <DraggableNode type='customOutput' label='Output' />
        <DraggableNode type='text' label='Text' />
        <DraggableNode type='filter' label='Filter' />
        <DraggableNode type='transform' label='Transform' />
        <DraggableNode type='aggregator' label='Aggregator' />
        <DraggableNode type='validator' label='Validator' />
        <DraggableNode type='apiCall' label='API Call' />
      </div>
    </div>
  );
};

// ===================================
// MAIN APP COMPONENT
// ===================================

function App() {

  //alert("Welcome back.....");       //alert message
  const reactFlowWrapper = useRef(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const { nodes, edges, getNodeID, addNode, onNodesChange, onEdgesChange, onConnect } = useStore();

  const getInitNodeData = (nodeID, type) => {
    return { id: nodeID, nodeType: type };
  };

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      if (event?.dataTransfer?.getData('application/reactflow')) {
        const appData = JSON.parse(event.dataTransfer.getData('application/reactflow'));
        const type = appData?.nodeType;
  
        if (typeof type === 'undefined' || !type) {
          return;
        }
  
        const position = reactFlowInstance.project({
          x: event.clientX - reactFlowBounds.left,
          y: event.clientY - reactFlowBounds.top,
        });

        const nodeID = getNodeID(type);
        const newNode = {
          id: nodeID,
          type,
          position,
          data: getInitNodeData(nodeID, type),
        };
  
        addNode(newNode);
      }
    },
    [reactFlowInstance, getNodeID, addNode]
  );

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // ===================================
  // DAG CHECK ALGORITHM (Part 4)
  // ===================================
  const isDAG = (nodes, edges) => {
    const adjList = {};
    const inDegree = {};
    
    nodes.forEach(node => {
      adjList[node.id] = [];
      inDegree[node.id] = 0;
    });
    
    edges.forEach(edge => {
      adjList[edge.source].push(edge.target);
      inDegree[edge.target] = (inDegree[edge.target] || 0) + 1;
    });
    
    const queue = [];
    Object.keys(inDegree).forEach(node => {
      if (inDegree[node] === 0) queue.push(node);
    });
    
    let count = 0;
    while (queue.length > 0) {
      const node = queue.shift();
      count++;
      
      adjList[node].forEach(neighbor => {
        inDegree[neighbor]--;
        if (inDegree[neighbor] === 0) queue.push(neighbor);
      });
    }
    
    return count === nodes.length;
  };

  // ===================================
  // SUBMIT HANDLER (Part 4)
  // ===================================
  const handleSubmit = async () => {
    const pipeline = {
      nodes: nodes,
      edges: edges
    };

    try {
      // In a real implementation, you would send to backend:
      // const response = await fetch('http://localhost:8000/pipelines/parse', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(pipeline)
      // });
      // const data = await response.json();

      // For demo purposes, calculating locally:
      const numNodes = nodes.length;
      const numEdges = edges.length;
      const isDag = isDAG(nodes, edges);

      // Display alert (Part 4)
      alert(
        `Pipeline Analysis:\n\n` +
        `Number of Nodes: ${numNodes}\n` +
        `Number of Edges: ${numEdges}\n` +
        `Is DAG: ${isDag ? 'Yes ✓' : 'No ✗'}\n\n` +
        `${isDag ? 'Your pipeline is valid!' : 'Warning: Your pipeline contains cycles!'}`
      );
    } catch (error) {
      alert('Error analyzing pipeline: ' + error.message);
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PipelineToolbar />
      <div ref={reactFlowWrapper} style={{ flexGrow: 1, background: '#0f0f23' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onInit={setReactFlowInstance}
          nodeTypes={nodeTypes}
          proOptions={{ hideAttribution: true }}
          snapToGrid={true}
          snapGrid={[20, 20]}
          connectionLineType='smoothstep'
          fitView
        >
          <Background color="#2a2a4a" gap={20} />
          <Controls style={{ background: '#1a1a2e' }} />
          <MiniMap 
            style={{ background: '#1a1a2e' }}
            nodeColor={(node) => '#667eea'}
          />
        </ReactFlow>
      </div>
      <div style={{
        padding: '20px',
        background: 'linear-gradient(90deg, #1a1a2e 0%, #16213e 100%)',
        display: 'flex',
        justifyContent: 'center',
        borderTop: '2px solid #4F46E5',
      }}>
        <button 
          onClick={handleSubmit}
          style={{
            padding: '12px 40px',
            fontSize: '16px',
            fontWeight: 'bold',
            color: 'white',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            transition: 'transform 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          Submit Pipeline
        </button>
      </div>
    </div>
  );
}

export default App