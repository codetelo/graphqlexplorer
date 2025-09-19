import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";

export const QueryHistory = ({ history, onRerunQuery }) => {
  if (!history || history.length === 0) return null;

  return (
    <div className="w-full max-w-4xl mx-auto mt-8">
      <h3 className="text-white text-xl font-semibold mb-4">Query History</h3>
      <div className="space-y-4">
        {history.map((item, index) => (
          <div key={index} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="flex justify-between items-start mb-3">
              <span className="text-gray-300 text-sm">
                {new Date(item.timestamp).toLocaleString()}
              </span>
              <button
                onClick={() => onRerunQuery(item.query)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm"
              >
                Rerun
              </button>
            </div>
            
            <div className="mb-3">
              <h4 className="text-white font-medium mb-2">Query:</h4>
              <SyntaxHighlighter language="graphql" style={twilight} className="text-sm">
                {item.query}
              </SyntaxHighlighter>
            </div>

            {item.result && (
              <div>
                <h4 className="text-white font-medium mb-2">Result:</h4>
                <SyntaxHighlighter language="json" style={twilight} className="text-sm">
                  {JSON.stringify(item.result, null, 2)}
                </SyntaxHighlighter>
              </div>
            )}

            {item.error && (
              <div>
                <h4 className="text-red-400 font-medium mb-2">Error:</h4>
                <div className="text-red-300 text-sm bg-red-900/20 p-2 rounded">
                  {item.error}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}; 