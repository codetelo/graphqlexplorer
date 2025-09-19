import { useState } from 'react';
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";

export const CollapsibleJson = ({ data, initialExpanded = false }) => {
  const [expanded, setExpanded] = useState(initialExpanded);

  const formatJson = (obj, level = 0) => {
    if (obj === null) return 'null';
    if (typeof obj !== 'object') return JSON.stringify(obj);
    
    const indent = '  '.repeat(level);
    const nextIndent = '  '.repeat(level + 1);
    
    if (Array.isArray(obj)) {
      if (obj.length === 0) return '[]';
      
      const items = obj.map((item, index) => {
        if (typeof item === 'object' && item !== null) {
          return `${nextIndent}${formatJson(item, level + 1)}`;
        }
        return `${nextIndent}${JSON.stringify(item)}`;
      }).join(',\n');
      
      return `[\n${items}\n${indent}]`;
    } else {
      const keys = Object.keys(obj);
      if (keys.length === 0) return '{}';
      
      const items = keys.map(key => {
        const value = obj[key];
        if (typeof value === 'object' && value !== null) {
          return `${nextIndent}"${key}": ${formatJson(value, level + 1)}`;
        }
        return `${nextIndent}"${key}": ${JSON.stringify(value)}`;
      }).join(',\n');
      
      return `{\n${items}\n${indent}}`;
    }
  };

  const toggleExpanded = () => {
    setExpanded(!expanded);
  };

  const jsonString = JSON.stringify(data, null, 2);
  const formattedJson = formatJson(data);

  return (
    <div className="bg-gray-900 rounded border border-gray-600">
      <div className="flex items-center justify-between p-2 border-b border-gray-700 bg-gray-800">
        <div className="flex items-center space-x-2">
          <button
            onClick={toggleExpanded}
            className="text-gray-400 hover:text-white transition-colors"
          >
            {expanded ? '▼' : '▶'}
          </button>
          <span className="text-gray-300 text-sm font-medium">
            {Array.isArray(data) ? `Array (${data.length} items)` : 'Object'}
          </span>
        </div>
        <div className="text-gray-500 text-xs">
          {jsonString.length} characters
        </div>
      </div>
      
      <div className={`transition-all duration-200 ${expanded ? 'max-h-none' : 'max-h-0 overflow-hidden'}`}>
        <SyntaxHighlighter 
          language="json" 
          style={twilight}
          className="text-sm bg-gray-900"
          customStyle={{
            margin: 0,
            background: 'transparent',
            backgroundColor: 'transparent',
            padding: '12px'
          }}
          codeTagProps={{
            style: {
              background: 'transparent',
              backgroundColor: 'transparent'
            }
          }}
        >
          {formattedJson}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}; 