import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";

export const SchemaViewer = ({ schema, isOpen, onToggle }) => {
  const [activeTab, setActiveTab] = useState('types');

  console.log('SchemaViewer props:', { schema: !!schema, isOpen, schemaLength: schema?.length });

  if (!schema) {
    console.log('SchemaViewer: No schema provided');
    return (
      <div className={`fixed right-0 top-0 h-full bg-gray-900 border-l border-gray-700 transition-all duration-300 ${
        isOpen ? 'w-96' : 'w-12'
      }`}>
        {isOpen && (
          <div className="h-full flex flex-col bg-gray-900">
            <div className="p-4 border-b border-gray-700 bg-gray-900 flex items-center justify-between">
              <h3 className="text-white font-semibold">Schema Explorer</h3>
              <button
                onClick={onToggle}
                className="text-gray-400 hover:text-white transition-colors"
                title="Close Schema"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            <div className="flex-1 p-4 bg-gray-900">
              <p className="text-gray-400">No schema available. Please set an endpoint and try again.</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  let schemaData = null;
  try {
    schemaData = JSON.parse(schema);
    console.log('SchemaViewer: Schema parsed successfully');
  } catch (e) {
    console.log('SchemaViewer: Failed to parse schema:', e);
    return (
      <div className={`fixed right-0 top-0 h-full bg-gray-900 border-l border-gray-700 transition-all duration-300 ${
        isOpen ? 'w-96' : 'w-12'
      }`}>
        {isOpen && (
          <div className="h-full flex flex-col bg-gray-900">
            <div className="p-4 border-b border-gray-700 bg-gray-900 flex items-center justify-between">
              <h3 className="text-white font-semibold">Schema Explorer</h3>
              <button
                onClick={onToggle}
                className="text-gray-400 hover:text-white transition-colors"
                title="Close Schema"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            <div className="flex-1 p-4 bg-gray-900">
              <p className="text-red-400">Failed to parse schema data.</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!schemaData?.data?.__schema) {
    console.log('SchemaViewer: No __schema found in data:', schemaData);
    return (
      <div className={`fixed right-0 top-0 h-full bg-gray-900 border-l border-gray-700 transition-all duration-300 ${
        isOpen ? 'w-96' : 'w-12'
      }`}>
        {isOpen && (
          <div className="h-full flex flex-col bg-gray-900">
            <div className="p-4 border-b border-gray-700 bg-gray-900 flex items-center justify-between">
              <h3 className="text-white font-semibold">Schema Explorer</h3>
              <button
                onClick={onToggle}
                className="text-gray-400 hover:text-white transition-colors"
                title="Close Schema"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            <div className="flex-1 p-4 bg-gray-900">
              <p className="text-red-400">Invalid schema format. No __schema found.</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  console.log('SchemaViewer: Schema is valid, rendering content');

  const { __schema } = schemaData.data;

  const renderTypes = () => {
    const types = __schema.types.filter(t => 
      !t.name.startsWith('__') && t.fields && t.fields.length > 0
    );

    return (
      <div className="space-y-4">
        {types.map(type => (
          <div key={type.name} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h4 className="text-blue-400 font-semibold mb-2">{type.name}</h4>
            {type.description && (
              <p className="text-gray-300 text-sm mb-3">{type.description}</p>
            )}
            <div className="space-y-2">
              {type.fields.map(field => (
                <div key={field.name} className="flex justify-between items-start text-sm">
                  <span className="text-green-400 font-mono">{field.name}</span>
                  <span className="text-gray-400 text-xs">
                    {field.type?.name || 'unknown'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderQueries = () => {
    if (!__schema.queryType?.fields) return <p className="text-gray-400">No queries found</p>;

    return (
      <div className="space-y-4">
        {__schema.queryType.fields.map(field => (
          <div key={field.name} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h4 className="text-purple-400 font-semibold mb-2">{field.name}</h4>
            {field.description && (
              <p className="text-gray-300 text-sm mb-3">{field.description}</p>
            )}
            <div className="text-sm text-gray-400">
              Returns: {field.type?.name || 'unknown'}
            </div>
            {field.args && field.args.length > 0 && (
              <div className="mt-2">
                <div className="text-xs text-gray-500 mb-1">Arguments:</div>
                {field.args.map(arg => (
                  <div key={arg.name} className="text-xs text-gray-400">
                    {arg.name}: {arg.type?.name || 'unknown'}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderRawSchema = () => {
    return (
      <SyntaxHighlighter 
        language="json" 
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
        {JSON.stringify(schemaData, null, 2)}
      </SyntaxHighlighter>
    );
  };

  return (
    <div className={`fixed right-0 top-0 h-full bg-gray-900 border-l border-gray-700 transition-all duration-300 ${
      isOpen ? 'w-96' : 'w-12'
    }`}>
      {isOpen && (
        <div className="h-full flex flex-col bg-gray-900">
          {/* Header */}
          <div className="p-4 border-b border-gray-700 bg-gray-900 flex items-center justify-between">
            <h3 className="text-white font-semibold">Schema Explorer</h3>
            <button
              onClick={onToggle}
              className="text-gray-400 hover:text-white transition-colors"
              title="Close Schema"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-700 bg-gray-900">
            {[
              { id: 'types', label: 'Types' },
              { id: 'queries', label: 'Queries' },
              { id: 'raw', label: 'Raw' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 bg-gray-900">
            {activeTab === 'types' && renderTypes()}
            {activeTab === 'queries' && renderQueries()}
            {activeTab === 'raw' && renderRawSchema()}
          </div>
        </div>
      )}
    </div>
  );
}; 