import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";

export const Result = ({ message, isReady, onExecute, isExecuting, executionResult, executionError }) => {
  if (!isReady) return null;

  // Extract the actual GraphQL query from the message
  const extractQuery = (message) => {
    // Look for GraphQL query patterns
    const queryMatch = message.match(/query\s*\{[\s\S]*?\}/);
    if (queryMatch) {
      return queryMatch[0];
    }
    
    // If no query pattern found, try to find any GraphQL-like structure
    const graphqlMatch = message.match(/\{[^}]*\}/);
    if (graphqlMatch) {
      return graphqlMatch[0];
    }
    
    // If no query pattern found, return the whole message
    return message;
  };

  const cleanQuery = extractQuery(message);
  
  // Fix incomplete queries by ensuring proper brace matching
  let finalQuery = cleanQuery;
  const openBraces = (cleanQuery.match(/\{/g) || []).length;
  const closeBraces = (cleanQuery.match(/\}/g) || []).length;
  
  if (openBraces > closeBraces) {
    const missingBraces = openBraces - closeBraces;
    finalQuery = cleanQuery + '}'.repeat(missingBraces);
  }
  
  const hasComments = message !== finalQuery;

  return (
    <div style={{ width: "70vw" }} className="text-white text-center mt-16">
      {/* AI Comments Section */}
      {hasComments && (
        <div className="mb-6 text-left">
          <h4 className="text-blue-400 font-medium mb-2">AI Comments:</h4>
          <div className="text-gray-300 text-sm bg-gray-800/50 p-3 rounded border border-gray-700">
            {message.replace(finalQuery, '').trim()}
          </div>
        </div>
      )}

      {/* Executable Query Section */}
      <div className="mb-4">
        <h4 className="text-green-400 font-medium mb-2">Executable Query:</h4>
        <SyntaxHighlighter language="graphql" style={twilight}>
          {finalQuery}
        </SyntaxHighlighter>
      </div>
      
      <button
        onClick={() => onExecute(finalQuery)}
        disabled={isExecuting}
        className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
      >
        {isExecuting ? "Executing..." : "Execute Query"}
      </button>

      {executionResult && (
        <div className="mt-6 text-left">
          <h4 className="text-white font-medium mb-2">Result:</h4>
          <SyntaxHighlighter language="json" style={twilight} className="text-sm">
            {JSON.stringify(executionResult, null, 2)}
          </SyntaxHighlighter>
        </div>
      )}

      {executionError && (
        <div className="mt-6 text-left">
          <h4 className="text-red-400 font-medium mb-2">Error:</h4>
          <div className="text-red-300 text-sm bg-red-900/20 p-3 rounded">
            {executionError}
          </div>
        </div>
      )}
    </div>
  );
};
