import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";

export const ConversationHistory = ({ messages, isOpen, onToggle, onRerunQuery }) => {
  const [selectedMessage, setSelectedMessage] = useState(null);

  const formatMessage = (message) => {
    if (message.role === 'user') {
      return (
        <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-3 mb-3">
          <div className="text-blue-400 font-medium mb-2">You:</div>
          <div className="text-gray-300 text-sm">{message.content}</div>
        </div>
      );
    } else {
      // Extract GraphQL query from AI response
      const queryMatch = message.content.match(/query\s*\{[\s\S]*?\}/);
      const hasQuery = queryMatch && queryMatch[0];
      
      return (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-3 mb-3">
          <div className="text-green-400 font-medium mb-2">AI Assistant:</div>
          <div className="text-gray-300 text-sm mb-3">
            {message.content}
          </div>
          {hasQuery && (
            <div className="mt-3">
              <div className="text-purple-400 text-xs font-medium mb-2">Generated Query:</div>
              <div className="bg-gray-900 rounded border border-gray-600 p-2">
                <SyntaxHighlighter 
                  language="graphql" 
                  style={twilight}
                  className="text-xs bg-gray-900"
                  customStyle={{
                    margin: 0,
                    background: 'transparent',
                    backgroundColor: 'transparent'
                  }}
                  codeTagProps={{
                    style: {
                      background: 'transparent',
                      backgroundColor: 'transparent'
                    }
                  }}
                >
                  {queryMatch[0]}
                </SyntaxHighlighter>
              </div>
              <button
                onClick={() => onRerunQuery(queryMatch[0])}
                className="mt-2 px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs"
              >
                Run This Query
              </button>
            </div>
          )}
        </div>
      );
    }
  };

  return (
    <div className={`fixed right-0 top-0 h-full bg-gray-900 border-l border-gray-700 transition-all duration-300 ${
      isOpen ? 'w-96' : 'w-0'
    }`}>
      {isOpen && (
        <div className="h-full flex flex-col bg-gray-900">
          {/* Header */}
          <div className="p-4 border-b border-gray-700 bg-gray-900 flex items-center justify-between">
            <div>
              <h3 className="text-white font-semibold">Conversation History</h3>
              <p className="text-gray-400 text-xs mt-1">
                {messages.length} messages
              </p>
            </div>
            <button
              onClick={onToggle}
              className="text-gray-400 hover:text-white transition-colors"
              title="Close Conversation"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 bg-gray-900">
            {messages.length === 0 ? (
              <div className="text-gray-500 text-center py-8">
                <p>No conversation yet.</p>
                <p className="text-sm mt-2">Start chatting with the AI to see the history here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message, index) => (
                  <div key={index} className="cursor-pointer" onClick={() => setSelectedMessage(selectedMessage === index ? null : index)}>
                    {formatMessage(message)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-700 bg-gray-900">
            <div className="text-gray-400 text-xs">
              Click on any message to expand details
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 