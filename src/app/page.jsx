"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { useChat } from "ai/react";
import { Input } from "../components/Input";
import { QueryEditor } from "../components/QueryEditor";
import { QueryHistory } from "../components/QueryHistory";
import { AuthConfig } from "../components/AuthConfig";
import { SchemaViewer } from "../components/SchemaViewer";
import { ConversationHistory } from "../components/ConversationHistory";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { twilight } from "react-syntax-highlighter/dist/esm/styles/prism";
import {
  LinkIcon,
  AccessIcon,
  MagicIcon,
  LoadingIcon,
  SendIcon,
} from "../components/Icons";
import { introspectionQuery } from "../queries";
import { AdvancedJsonViewer } from '../components/AdvancedJsonViewer';

// Local storage keys
const STORAGE_KEYS = {
  ENDPOINT: 'graphql-explorer-endpoint',
  AUTH_CONFIG: 'graphql-explorer-auth-config',
  QUERY_HISTORY: 'graphql-explorer-query-history',
  SCHEMA_OPEN: 'graphql-explorer-schema-open'
};

export default function Home() {
  const [endpoint, setEndpoint] = useState("");
  const [schema, setSchema] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [executionError, setExecutionError] = useState(null);
  const [queryHistory, setQueryHistory] = useState([]);
  const [isSchemaOpen, setIsSchemaOpen] = useState(false);
  const [currentQuery, setCurrentQuery] = useState("");
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [authConfig, setAuthConfig] = useState({
    type: "none",
    token: "",
    username: "",
    password: "",
    headers: {}
  });
  const [aiContext, setAiContext] = useState({
    lastError: null,
    lastQuery: null,
    schemaInfo: null,
    correctionAttempts: 0
  });
  const [isCorrecting, setIsCorrecting] = useState(false);
  const correctionAttemptsRef = useRef(0);
  const [autoCorrectEnabled, setAutoCorrectEnabled] = useState(true);
  const [maxCorrectionAttempts, setMaxCorrectionAttempts] = useState(5);
  const [isConversationOpen, setIsConversationOpen] = useState(false);

  // Load saved data from localStorage on component mount
  useEffect(() => {
    try {
      // Load endpoint
      const savedEndpoint = localStorage.getItem(STORAGE_KEYS.ENDPOINT);
      if (savedEndpoint) {
        setEndpoint(savedEndpoint);
      }

      // Load auth config
      const savedAuthConfig = localStorage.getItem(STORAGE_KEYS.AUTH_CONFIG);
      if (savedAuthConfig) {
        setAuthConfig(JSON.parse(savedAuthConfig));
      }

      // Load query history
      const savedHistory = localStorage.getItem(STORAGE_KEYS.QUERY_HISTORY);
      if (savedHistory) {
        setQueryHistory(JSON.parse(savedHistory));
      }

      // Load schema open state
      const savedSchemaOpen = localStorage.getItem(STORAGE_KEYS.SCHEMA_OPEN);
      if (savedSchemaOpen) {
        setIsSchemaOpen(JSON.parse(savedSchemaOpen));
      }
    } catch (error) {
      console.error('Error loading saved data:', error);
    }
  }, []);

  // Save endpoint to localStorage when it changes
  const handleEndpointChange = useCallback((newEndpoint) => {
    setEndpoint(newEndpoint);
    try {
      localStorage.setItem(STORAGE_KEYS.ENDPOINT, newEndpoint);
    } catch (error) {
      console.error('Error saving endpoint:', error);
    }
  }, []);

  // Save auth config to localStorage when it changes
  const handleAuthConfigChange = useCallback((newAuthConfig) => {
    setAuthConfig(newAuthConfig);
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH_CONFIG, JSON.stringify(newAuthConfig));
    } catch (error) {
      console.error('Error saving auth config:', error);
    }
  }, []);

  // Save query history to localStorage when it changes
  const saveQueryHistory = useCallback((history) => {
    try {
      localStorage.setItem(STORAGE_KEYS.QUERY_HISTORY, JSON.stringify(history));
    } catch (error) {
      console.error('Error saving query history:', error);
    }
  }, []);

  // Save schema open state
  const handleSchemaToggle = useCallback((isOpen) => {
    console.log('Schema toggle called with:', isOpen);
    setIsSchemaOpen(isOpen);
    try {
      localStorage.setItem(STORAGE_KEYS.SCHEMA_OPEN, JSON.stringify(isOpen));
    } catch (error) {
      console.error('Error saving schema state:', error);
    }
  }, []);

  // Fetch schema manually if needed
  const fetchSchemaIfNeeded = useCallback(async () => {
    if (!endpoint) {
      console.log('No endpoint set, cannot fetch schema');
      return;
    }
    
    if (schema) {
      console.log('Schema already available');
      return;
    }

    console.log('Fetching schema manually...');
    try {
      const response = await fetch('/api/execute', {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          endpoint,
          query: introspectionQuery.query,
          authConfig
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch schema: ${response.status}`);
      }

      const result = await response.json();
      console.log('Schema fetched manually:', result);
      setSchema(JSON.stringify(result));
    } catch (error) {
      console.error('Error fetching schema manually:', error);
    }
  }, [endpoint, schema, authConfig]);

  // Enhanced schema toggle that fetches schema if needed
  const handleSchemaButtonClick = useCallback(async () => {
    console.log('Schema button clicked');
    if (!schema && endpoint) {
      console.log('No schema available, fetching...');
      await fetchSchemaIfNeeded();
    }
    handleSchemaToggle(!isSchemaOpen);
  }, [schema, endpoint, isSchemaOpen, handleSchemaToggle, fetchSchemaIfNeeded]);

  // Execute query function
  const executeQuery = useCallback(async (query) => {
    if (!endpoint || !query) return;

    setIsExecuting(true);
    setExecutionResult(null);
    setExecutionError(null);

    try {
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          endpoint,
          query,
          authConfig
        })
      });

      const result = await response.json();

      if (result.error) {
        setExecutionError(result.error);
        
        // Update AI context with error information
        setAiContext(prev => ({
          ...prev,
          lastError: result.error,
          lastQuery: query,
          correctionAttempts: prev.correctionAttempts + 1
        }));

        console.log('Query failed with error:', result.error);
        console.log('Current correction attempts:', correctionAttemptsRef.current);
        console.log('Auto-correct enabled:', autoCorrectEnabled);
        console.log('Max attempts:', maxCorrectionAttempts);

        // Automatically attempt correction if enabled and within limits
        if (autoCorrectEnabled && correctionAttemptsRef.current < maxCorrectionAttempts) {
          console.log('Attempting automatic query correction...');
          correctionAttemptsRef.current += 1;
          setTimeout(() => {
            handleAutomaticCorrection(query, result.error);
          }, 1000);
        } else {
          if (!autoCorrectEnabled) {
            console.log('Auto-correction is disabled');
          } else {
            console.log('Max correction attempts reached');
          }
        }
      } else {
        setExecutionResult(result);
        
        // Clear error context on success
        setAiContext(prev => ({
          ...prev,
          lastError: null,
          lastQuery: null,
          correctionAttempts: 0
        }));
        correctionAttemptsRef.current = 0; // Reset correction attempts
      }

      // Add to history
      const historyItem = {
        query,
        result: result.error ? null : result,
        error: result.error || null,
        timestamp: new Date().toISOString()
      };

      const newHistory = [historyItem, ...queryHistory.slice(0, 9)]; // Keep last 10 items
      setQueryHistory(newHistory);
      saveQueryHistory(newHistory);
    } catch (error) {
      setExecutionError(error.message);
      
      // Update AI context with error information
      setAiContext(prev => ({
        ...prev,
        lastError: error.message,
        lastQuery: query,
        correctionAttempts: prev.correctionAttempts + 1
      }));
    } finally {
      setIsExecuting(false);
    }
  }, [endpoint, authConfig, queryHistory, saveQueryHistory, aiContext.correctionAttempts, autoCorrectEnabled, maxCorrectionAttempts]);

  // Automatic query correction using AI
  const handleAutomaticCorrection = useCallback(async (failedQuery, error) => {
    console.log('=== AUTOMATIC CORRECTION STARTED ===');
    console.log('Handling automatic correction for:', failedQuery);
    console.log('Error was:', error);
    console.log('Schema available:', !!schema);
    console.log('Attempt number:', correctionAttemptsRef.current);
    
    setIsCorrecting(true);
    
    // Extract schema information for context
    let schemaInfo = null;
    if (schema) {
      try {
        const schemaData = JSON.parse(schema);
        if (schemaData?.data?.__schema) {
          const { __schema } = schemaData.data;
          schemaInfo = {
            queryFields: __schema.queryType?.fields?.map(f => ({
              name: f.name,
              description: f.description,
              type: f.type?.name,
              args: f.args?.map(arg => ({
                name: arg.name,
                type: arg.type?.name
              })) || []
            })) || [],
            types: __schema.types?.filter(t => !t.name.startsWith('__')).map(t => ({
              name: t.name,
              description: t.description,
              fields: t.fields?.map(f => ({
                name: f.name,
                description: f.description,
                type: f.type?.name,
                args: f.args?.map(arg => ({
                  name: arg.name,
                  type: arg.type?.name
                })) || []
              })) || []
            })) || []
          };
        }
      } catch (e) {
        console.error('Error parsing schema for correction:', e);
      }
    }

    // Extract the original resource being queried from the failed query
    const resourceMatch = failedQuery.match(/query\s*\{\s*(\w+)/);
    const originalResource = resourceMatch ? resourceMatch[1] : 'unknown';
    
    console.log('Original resource being queried:', originalResource);

    // Create correction prompt with strong context preservation
    const correctionPrompt = `The following GraphQL query failed with an error. Please fix it and return ONLY the corrected query without any explanations.

CRITICAL CONTEXT: The user originally requested to query the "${originalResource}" resource. You MUST maintain this context and fix the query for "${originalResource}", NOT for any other resource like "events".

IMPORTANT: You MUST use ONLY the fields that actually exist in the schema for the "${originalResource}" type. Do NOT use fields that don't exist.

CRITICAL: For "get all" requests, include comprehensive field selection with all available properties, but ONLY use fields that exist in the schema.

CRITICAL RULES:
- ONLY query the "${originalResource}" resource - do NOT change to a different resource
- ONLY use fields that exist in the provided schema for the "${originalResource}" type
- Do NOT use fields that don't exist in the schema
- Do NOT add arguments to the query unless they are explicitly shown in the schema
- Do NOT create nested objects that don't exist in the schema
- Do NOT use pagination arguments like "first", "after", "edges", "node" unless they exist in the schema
- List fields directly under the main query field, not in nested objects
- Use the exact field names from the schema
- Do NOT use "include" or "fields" arguments - these are NOT valid GraphQL syntax
- Always properly close all braces and quotes
- Use proper GraphQL syntax - fields should be listed directly, not as arguments

${schemaInfo ? `
AVAILABLE FIELDS FOR "${originalResource}":
${schemaInfo.queryFields.find(f => f.name === originalResource) ? 
  schemaInfo.queryFields.find(f => f.name === originalResource).args.map(arg => `- Arguments: ${arg.name}: ${arg.type}`).join('\n') : 
  '- No arguments available'
}

AVAILABLE TYPES AND THEIR FIELDS:
${schemaInfo.types.map(t => `${t.name}: ${t.fields.map(f => f.name).join(', ')}`).join('\n')}
` : ''}

CORRECT SYNTAX EXAMPLE for ${originalResource}:
query {
  ${originalResource} {
    id
    title
    // Only include fields that actually exist in the schema
  }
}

WRONG SYNTAX - DO NOT USE:
query {
  ${originalResource}(status: "OPEN") {  // WRONG - don't add arguments unless they exist in schema
    id
    title
    description  // WRONG - only use fields that exist
  }
}

Failed Query:
${failedQuery}

Error:
${error}

Please fix the query for "${originalResource}" based on the error message and the ACTUAL available fields in the schema. Only use fields that exist. Return ONLY the corrected GraphQL query.`;

    console.log('Schema info for correction:', schemaInfo);
    console.log('Correction prompt:', correctionPrompt);

    try {
      // Send correction request to AI
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content: correctionPrompt
            }
          ],
          endpoint,
          schema: schemaInfo ? JSON.stringify(schemaInfo) : null
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get AI correction');
      }

      const reader = response.body.getReader();
      let correctedQuery = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = new TextDecoder().decode(value);
        correctedQuery += chunk;
      }

      console.log('Raw AI response:', correctedQuery);

      // Extract the corrected query
      const queryMatch = correctedQuery.match(/query\s*\{[\s\S]*?\}/);
      if (queryMatch) {
        const fixedQuery = queryMatch[0];
        console.log('AI corrected query:', fixedQuery);
        
        // Set the corrected query and execute it
        setCurrentQuery(fixedQuery);
        // Use a direct fetch instead of calling executeQuery to avoid circular dependency
        const executeResponse = await fetch('/api/execute', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            endpoint,
            query: fixedQuery,
            authConfig
          })
        });

        const executeResult = await executeResponse.json();
        
        if (executeResult.error) {
          setExecutionError(executeResult.error);
          console.log('Correction attempt failed, will retry if attempts remaining');
          
          // Update AI context with the new error and increment attempts
          setAiContext(prev => ({
            ...prev,
            lastError: executeResult.error,
            lastQuery: fixedQuery,
            correctionAttempts: prev.correctionAttempts + 1
          }));
          
          // If we still have attempts remaining, trigger another correction
          if (correctionAttemptsRef.current < maxCorrectionAttempts && autoCorrectEnabled) {
            console.log(`Correction attempt ${correctionAttemptsRef.current} failed, retrying...`);
            setTimeout(() => {
              handleAutomaticCorrection(fixedQuery, executeResult.error);
            }, 1000);
          } else {
            if (!autoCorrectEnabled) {
              console.log('Auto-correction was disabled, stopping');
            } else {
              console.log('Max correction attempts reached, stopping auto-correction');
            }
          }
        } else {
          setExecutionResult(executeResult);
          setExecutionError(null); // Clear any previous error
          console.log('Correction successful!');
          // Clear error context on success
          setAiContext(prev => ({
            ...prev,
            lastError: null,
            lastQuery: null,
            correctionAttempts: 0
          }));
          correctionAttemptsRef.current = 0; // Reset correction attempts
        }
      } else {
        console.log('No valid query found in AI response');
      }
    } catch (error) {
      console.error('Error during automatic correction:', error);
    } finally {
      setIsCorrecting(false);
      // Don't reset correction attempts here - let the next error trigger another attempt
    }
  }, [schema, endpoint, authConfig]);

  const handleRerunQuery = useCallback((query) => {
    setCurrentQuery(query);
    executeQuery(query);
  }, [executeQuery]);

  const { messages, input, handleInputChange, handleSubmit, isLoading } =
    useChat({
      body: {
        schema,
        endpoint,
        aiContext: {
          lastError: aiContext.lastError,
          lastQuery: aiContext.lastQuery,
          correctionAttempts: aiContext.correctionAttempts
        }
      },
    });

  const handleInputBlur = useCallback(async () => {
    if (schema !== null || !endpoint) return null;

    try {
      console.log('Fetching schema for endpoint:', endpoint);
      
      const currentSchema = await fetch('/api/execute', {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          endpoint,
          query: introspectionQuery.query,
          authConfig
        }),
      });

      if (!currentSchema.ok) {
        throw new Error(`Failed to fetch schema: ${currentSchema.status}`);
      }

      const result = await currentSchema.json();
      console.log('Schema fetched successfully:', result);
      console.log('Setting schema state...');
      setSchema(JSON.stringify(result));
      console.log('Schema state set');
      
      // Extract and log available fields for debugging
      if (result.data && result.data.__schema) {
        const queryType = result.data.__schema.queryType;
        if (queryType && queryType.fields) {
          console.log('Available query fields:', queryType.fields.map(f => f.name));
          
          // Log details for each query field
          queryType.fields.forEach(field => {
            console.log(`Field: ${field.name}`);
            if (field.type && field.type.name) {
              console.log(`  Type: ${field.type.name}`);
            }
            if (field.description) {
              console.log(`  Description: ${field.description}`);
            }
          });
        }
        
        const types = result.data.__schema.types;
        if (types) {
          console.log('Available types:', types.map(t => t.name));
          
          // Find and log the Event type specifically
          const eventType = types.find(t => t.name === 'Event');
          if (eventType && eventType.fields) {
            console.log('Event type fields:', eventType.fields.map(f => f.name));
            eventType.fields.forEach(field => {
              console.log(`  Event.${field.name}: ${field.type?.name || 'unknown'}`);
            });
          }
        }
      }
    } catch (error) {
      console.error("An error occurred while fetching the schema:", error);
    }
  }, [schema, endpoint, setSchema, authConfig]);

  // Extract query from AI response and set it as current query
  const lastMessage = messages[messages.length - 1];
  useEffect(() => {
    if (lastMessage?.content && !isLoading) {
      console.log('=== AI RESPONSE DEBUG ===');
      console.log('Full AI response:', lastMessage.content);
      console.log('Response length:', lastMessage.content.length);
      
      // Extract just the GraphQL query from the AI response
      const extractQuery = (message) => {
        // Look for code blocks with GraphQL queries
        const codeBlockMatch = message.match(/```(?:graphql)?\s*\n([\s\S]*?)\n```/);
        if (codeBlockMatch) {
          console.log('Found query in code block:', codeBlockMatch[1]);
          return codeBlockMatch[1].trim();
        }
        
        // Look for query { ... } pattern
        const queryMatch = message.match(/query\s*\{[\s\S]*?\}/);
        if (queryMatch) {
          console.log('Found query with regex:', queryMatch[0]);
          return queryMatch[0];
        }
        
        // If no query found, return empty string
        console.log('No query found in response');
        return '';
      };
      
      const extractedQuery = extractQuery(lastMessage.content);
      console.log('Extracted query:', extractedQuery);
      setCurrentQuery(extractedQuery);
    }
  }, [lastMessage, isLoading]);

  return (
    <div className="h-screen bg-gray-900 flex flex-col text-white">
      {/* Top Header - Yaak Style */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="text-gray-300 text-sm">
            GraphQL Explorer
            {endpoint && (
              <span className="text-gray-500 ml-2">• {endpoint}</span>
            )}
          </div>
          
          <button
            onClick={() => setIsConfigOpen(!isConfigOpen)}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-sm"
          >
            Configure
          </button>
        </div>

        <div className="flex items-center space-x-4">
          {isExecuting && (
            <div className="text-green-400 text-sm flex items-center">
              <LoadingIcon className="w-4 h-4 mr-2" />
              Executing...
            </div>
          )}
          {isCorrecting && (
            <div className="text-blue-400 text-sm flex items-center">
              <LoadingIcon className="w-4 h-4 mr-2" />
              Auto-correcting... ({correctionAttemptsRef.current}/{maxCorrectionAttempts})
            </div>
          )}
          {executionResult && (
            <div className="text-green-400 text-sm">200 OK</div>
          )}
          {executionError && (
            <div className="text-red-400 text-sm">Error</div>
          )}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setAutoCorrectEnabled(!autoCorrectEnabled)}
              className={`px-2 py-1 rounded text-xs ${
                autoCorrectEnabled 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : 'bg-gray-600 hover:bg-gray-700 text-gray-300'
              }`}
              title={autoCorrectEnabled ? "Disable Auto-Correction" : "Enable Auto-Correction"}
            >
              {autoCorrectEnabled ? '✓' : '✗'} Auto
            </button>
            <button
              onClick={() => {
                correctionAttemptsRef.current = 0;
                setExecutionError(null);
                setAiContext(prev => ({
                  ...prev,
                  lastError: null,
                  lastQuery: null,
                  correctionAttempts: 0
                }));
                console.log('Manual reset of correction attempts');
              }}
              className="px-2 py-1 bg-yellow-600 hover:bg-yellow-700 text-white rounded text-xs"
              title="Reset Correction Attempts"
            >
              Reset
            </button>
            <button
              onClick={() => {
                setAutoCorrectEnabled(false);
                correctionAttemptsRef.current = maxCorrectionAttempts; // Force stop by setting to max
                setIsCorrecting(false);
                setExecutionError(null);
                setAiContext(prev => ({
                  ...prev,
                  lastError: null,
                  lastQuery: null,
                  correctionAttempts: 0
                }));
                console.log('Auto-correction stopped manually');
              }}
              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs"
              title="Stop Auto-Correction"
            >
              Stop
            </button>
            <button
              onClick={() => setIsConversationOpen(!isConversationOpen)}
              className={`px-2 py-1 rounded text-xs ${
                isConversationOpen 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                  : 'bg-gray-600 hover:bg-gray-700 text-gray-300'
              }`}
              title="Toggle Conversation History"
            >
              💬 Chat
            </button>
          </div>
          <button
            onClick={handleSchemaButtonClick}
            className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-sm flex items-center"
          >
            <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6z" />
            </svg>
            Schema
          </button>
        </div>
      </div>

      {/* AI Query Generation Bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-3">
        <form onSubmit={handleSubmit} className="flex space-x-4">
          <div className="flex-1">
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder="Ask the AI to generate a GraphQL query..."
              suffix={
                <button
                  className="bg-gray-300 w-8 h-8 border-none text-gray-500 invert-theme bg-gs-gray-400 text-sm gap-1.5 justify-start text-gs-background-1000 rounded-full flex items-center h-8 origin-right overflow-hidden ease-in font-medium px-[9px] disabled:opacity-50 hover-bg-gs-gray-600"
                  type="submit"
                >
                  {isLoading ? <LoadingIcon /> : <SendIcon />}
                </button>
              }
              prefix={<MagicIcon />}
            />
          </div>
        </form>

        {/* AI Comments */}
        {lastMessage?.content && !isLoading && (
          <div className="mt-3 p-3 bg-blue-900/20 border border-blue-700 rounded-lg">
            <h4 className="text-blue-400 font-medium mb-2">AI Response:</h4>
            <div className="text-gray-300 text-sm">
              {lastMessage.content}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex bg-gray-900">
        {/* Left Panel - Query Editor (2/5 width) */}
        <div className="w-2/5 border-r border-gray-700 flex flex-col bg-gray-900">
          <div className="flex-1 p-4 bg-gray-900">
            <QueryEditor
              initialQuery={currentQuery}
              onExecute={executeQuery}
              isExecuting={isExecuting}
              executionResult={null}
              executionError={null}
            />
          </div>
        </div>

        {/* Right Panel - Response Viewer (3/5 width) */}
        <div className="w-3/5 flex flex-col bg-gray-900">
          <div className="flex-1 p-4 bg-gray-900">
            {executionResult && (
              <AdvancedJsonViewer data={executionResult} />
            )}

            {executionError && (
              <div className="bg-gray-800 rounded-lg border border-gray-700">
                <div className="flex items-center justify-between p-3 border-b border-gray-700 bg-gray-800">
                  <span className="text-white font-medium">Error</span>
                </div>
                <div className="p-4">
                  <div className="text-red-300 text-sm bg-red-900/20 p-3 rounded">
                    {executionError}
                  </div>
                </div>
              </div>
            )}

            {!executionResult && !executionError && (
              <div className="bg-gray-800 rounded-lg border border-gray-700 h-full flex items-center justify-center">
                <div className="text-gray-500 text-center">
                  Execute a query to see results here
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Conversation History - Right Sidebar */}
      <ConversationHistory 
        messages={messages}
        isOpen={isConversationOpen}
        onToggle={() => setIsConversationOpen(!isConversationOpen)}
        onRerunQuery={handleRerunQuery}
      />

      {/* Schema Viewer - Right Sidebar */}
      {isSchemaOpen && (
        <SchemaViewer 
          schema={schema} 
          isOpen={isSchemaOpen} 
          onToggle={() => handleSchemaToggle(false)} 
        />
      )}

      {/* Configuration Panel - Overlay */}
      {isConfigOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white text-lg font-semibold">Configuration</h3>
              <button
                onClick={() => setIsConfigOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  GraphQL Endpoint
                </label>
                <Input
                  value={endpoint}
                  onChange={(e) => handleEndpointChange(e.target.value)}
                  onBlur={handleInputBlur}
                  placeholder="https://api.example.com/graphql"
                  suffix={<AccessIcon />}
                  prefix={<LinkIcon />}
                />
              </div>
              
              <AuthConfig 
                authConfig={authConfig}
                onAuthConfigChange={handleAuthConfigChange}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
