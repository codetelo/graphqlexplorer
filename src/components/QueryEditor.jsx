import { useState, useEffect } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";

export const QueryEditor = ({ 
  initialQuery, 
  onExecute, 
  isExecuting, 
  executionResult, 
  executionError 
}) => {
  const [query, setQuery] = useState(initialQuery || '');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (initialQuery && initialQuery !== query) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const handleExecute = () => {
    if (query.trim()) {
      onExecute(query);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const newValue = query.substring(0, start) + '  ' + query.substring(end);
      setQuery(newValue);
      // Set cursor position after the tab
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2;
      }, 0);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 h-[600px] flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-gray-700 flex-shrink-0">
        <h3 className="text-white font-semibold">GraphQL Query</h3>
        <div className="flex space-x-2">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-sm"
          >
            {isEditing ? 'View' : 'Edit'}
          </button>
          <button
            onClick={handleExecute}
            disabled={isExecuting || !query.trim()}
            className="px-4 py-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded text-sm font-medium"
          >
            {isExecuting ? 'Executing...' : 'Execute'}
          </button>
        </div>
      </div>

      {/* Query Content */}
      <div className="p-4 flex-1 flex flex-col min-h-0">
        {isEditing ? (
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter your GraphQL query here..."
            className="w-full flex-1 bg-gray-900 text-green-400 font-mono text-sm p-3 rounded border border-gray-600 focus:border-blue-500 focus:outline-none resize-none overflow-y-auto"
            spellCheck={false}
          />
        ) : (
          <div className="bg-gray-900 rounded border border-gray-600 flex-1 overflow-y-auto">
            <SyntaxHighlighter 
              language="graphql" 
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
              {query || '// No query to display'}
            </SyntaxHighlighter>
          </div>
        )}
      </div>
    </div>
  );
}; 