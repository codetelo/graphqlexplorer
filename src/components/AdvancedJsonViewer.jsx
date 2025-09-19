import { useState } from 'react';
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";

const JsonNode = ({ data, level = 0, path = '' }) => {
  const [expanded, setExpanded] = useState(level < 2); // Auto-expand first 2 levels
  const indent = '  '.repeat(level);
  
  if (data === null) {
    return <span className="text-blue-400">null</span>;
  }
  
  if (typeof data === 'boolean') {
    return <span className="text-purple-400">{data.toString()}</span>;
  }
  
  if (typeof data === 'number') {
    return <span className="text-cyan-400">{data}</span>;
  }
  
  if (typeof data === 'string') {
    return <span className="text-yellow-400">"{data}"</span>;
  }
  
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return <span className="text-gray-400">[]</span>;
    }
    
    return (
      <div>
        <span className="text-white">[</span>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-gray-400 hover:text-white transition-colors ml-1"
        >
          {expanded ? '▼' : '▶'}
        </button>
        <span className="text-gray-500 text-xs ml-2">({data.length} items)</span>
        {expanded && (
          <div className="ml-4">
            {data.map((item, index) => (
              <div key={index} className="flex">
                <span className="text-gray-500 text-xs w-8 flex-shrink-0">{index}:</span>
                <div className="flex-1">
                  <JsonNode data={item} level={level + 1} path={`${path}[${index}]`} />
                </div>
              </div>
            ))}
          </div>
        )}
        <span className="text-white">{indent}]</span>
      </div>
    );
  }
  
  if (typeof data === 'object') {
    const keys = Object.keys(data);
    if (keys.length === 0) {
      return <span className="text-gray-400">{}</span>;
    }
    
    return (
      <div>
        <span className="text-white">{'{'}</span>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-gray-400 hover:text-white transition-colors ml-1"
        >
          {expanded ? '▼' : '▶'}
        </button>
        <span className="text-gray-500 text-xs ml-2">({keys.length} keys)</span>
        {expanded && (
          <div className="ml-4">
            {keys.map((key, index) => (
              <div key={key} className="flex">
                <span className="text-purple-400">"{key}":</span>
                <div className="ml-2 flex-1">
                  <JsonNode data={data[key]} level={level + 1} path={`${path}.${key}`} />
                </div>
              </div>
            ))}
          </div>
        )}
        <span className="text-white">{indent}{'}'}</span>
      </div>
    );
  }
  
  return <span className="text-gray-400">{String(data)}</span>;
};

export const AdvancedJsonViewer = ({ data, initialExpanded = false }) => {
  const [viewMode, setViewMode] = useState('raw'); // 'collapsible' or 'raw'
  
  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 h-[600px] flex flex-col">
      {/* Header with controls */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700 flex-shrink-0">
        <div className="flex items-center space-x-4">
          <span className="text-white font-semibold">Response</span>
          <div className="flex space-x-1">
            <button
              onClick={() => setViewMode('collapsible')}
              className={`px-2 py-1 rounded text-xs ${
                viewMode === 'collapsible' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
              }`}
            >
              Collapsible
            </button>
            <button
              onClick={() => setViewMode('raw')}
              className={`px-2 py-1 rounded text-xs ${
                viewMode === 'raw' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
              }`}
            >
              Raw JSON
            </button>
          </div>
        </div>
        <div className="text-gray-500 text-xs">
          {JSON.stringify(data).length} characters
        </div>
      </div>
      
      {/* Content */}
      <div className="p-4 flex-1 flex flex-col min-h-0">
        {viewMode === 'collapsible' ? (
          <div className="flex-1 overflow-y-auto">
            <JsonNode data={data} />
          </div>
        ) : (
          <div className="bg-gray-900 rounded border border-gray-600 flex-1 overflow-y-auto">
            <SyntaxHighlighter 
              language="json" 
              style={twilight}
              className="text-sm bg-gray-900 h-full"
              customStyle={{
                margin: 0,
                background: 'transparent',
                backgroundColor: 'transparent',
                padding: '12px',
                height: '100%'
              }}
              codeTagProps={{
                style: {
                  background: 'transparent',
                  backgroundColor: 'transparent'
                }
              }}
            >
              {JSON.stringify(data, null, 2)}
            </SyntaxHighlighter>
          </div>
        )}
      </div>
    </div>
  );
}; 