import { StreamingTextResponse } from "ai";

export const runtime = "nodejs";

export async function POST(req) {
  const { schema, messages, endpoint, aiContext } = await req.json();
  const lastMessage = messages[messages.length - 1];

  // Parse the schema to extract field information
  let schemaInfo = "";
  try {
    if (schema) {
      const schemaData = JSON.parse(schema);
      if (schemaData && schemaData.data && schemaData.data.__schema) {
        const queryType = schemaData.data.__schema.queryType;
        if (queryType && queryType.fields) {
          schemaInfo += "Available query fields:\n";
          queryType.fields.forEach(field => {
            schemaInfo += `- ${field.name}`;
            if (field.description) {
              schemaInfo += `: ${field.description}`;
            }
            if (field.type?.name) {
              schemaInfo += ` (returns: ${field.type.name})`;
            }
            if (field.args && field.args.length > 0) {
              schemaInfo += ` [args: ${field.args.map(arg => `${arg.name}: ${arg.type?.name || 'unknown'}`).join(', ')}]`;
            }
            schemaInfo += "\n";
          });
        }
        
        const types = schemaData.data.__schema.types;
        if (types) {
          // Show ALL types, not just common ones
          const allTypes = types.filter(t => !t.name.startsWith('__'));
          
          schemaInfo += "\nAll available object types and their fields:\n";
          allTypes.forEach(type => {
            if (type.fields && type.fields.length > 0) {
              schemaInfo += `\n${type.name}:`;
              if (type.description) {
                schemaInfo += ` ${type.description}`;
              }
              schemaInfo += "\n";
              type.fields.forEach(field => {
                let fieldInfo = `  - ${field.name}`;
                if (field.type?.name) {
                  fieldInfo += ` (${field.type.name})`;
                }
                if (field.description) {
                  fieldInfo += ` - ${field.description}`;
                }
                if (field.args && field.args.length > 0) {
                  fieldInfo += ` [args: ${field.args.map(arg => `${arg.name}: ${arg.type?.name || 'unknown'}`).join(', ')}]`;
                }
                schemaInfo += fieldInfo + "\n";
              });
            }
          });
        }
      }
    }
  } catch (e) {
    console.log('Error parsing schema:', e);
    schemaInfo = "Schema information unavailable";
  }

  // Add error context if available
  let errorContext = "";
  if (aiContext && aiContext.lastError && aiContext.lastQuery) {
    errorContext = `

PREVIOUS ERROR CONTEXT:
Last query that failed: ${aiContext.lastQuery}
Error message: ${aiContext.lastError}
Correction attempts: ${aiContext.correctionAttempts}

IMPORTANT: If this is a correction request, fix the previous query based on the error message.`;
  }

  // Common GraphQL endpoint examples
  const endpointExamples = {
    'https://graphql.anilist.co': `
Common AniList queries:
- "Get anime titles": query { Page(page: 1, perPage: 10) { media { id title { romaji english } } } }
- "Get anime with details": query { Page(page: 1, perPage: 5) { media { id title { romaji } description genres averageScore } } }
- "Search anime": query { Page(page: 1, perPage: 10) { media(search: "Naruto") { id title { romaji } } } }
- "Get characters": query { Page(page: 1, perPage: 10) { characters { id name { full } } } }
- "Get studios": query { Page(page: 1, perPage: 10) { studios { id name } } }
- "Get genres": query { GenreCollection }
- "Get media types": query { MediaType }
`,
    'https://swapi-graphql.netlify.app/.netlify/functions/index': `
Common SWAPI queries:
- "Get film titles": query { allFilms { films { id title } } }
- "Get character names": query { allPeople { people { id name } } }
- "Get planets": query { allPlanets { planets { id name } } }
- "Get starships": query { allStarships { starships { id name } } }
- "Get vehicles": query { allVehicles { vehicles { id name } } }
- "Get species": query { allSpecies { species { id name } } }
`,
    'https://api.copilotcrm.com/graphql': `
Common Copilot CRM queries:
- "Get events": query { events { id title description } }
- "Get contacts": query { contacts { id firstName lastName email } }
- "Get companies": query { companies { id name industry } }
- "Get deals": query { deals { id title amount stage } }
- "Get tasks": query { tasks { id title status dueDate } }
`,
    'default': `
Common GraphQL patterns:
- "Get items": query { items { id name } }
- "Get single item": query { item(id: "123") { id name description } }
- "Get list": query { list { id title } }
`
  };

  // Determine which examples to use based on the endpoint
  let examples = endpointExamples.default;
  if (endpoint && endpoint.includes('anilist.co')) {
    examples = endpointExamples['https://graphql.anilist.co'];
  } else if (endpoint && endpoint.includes('swapi')) {
    examples = endpointExamples['https://swapi-graphql.netlify.app/.netlify/functions/index'];
  } else if (endpoint && endpoint.includes('copilotcrm.com')) {
    examples = endpointExamples['https://api.copilotcrm.com/graphql'];
  }

  const prompt = `Generate a comprehensive GraphQL query for the user's request.

Please provide your response in this format:
1. First, give a brief explanation of what the query does
2. Then provide the GraphQL query in a code block

Example format:
Here is a comprehensive GraphQL query that retrieves all events with their details:

\`\`\`graphql
query {
  events {
    id
    title
    description
    startDate
    endDate
    startDateTime
    endDateTime
    status
    isClosed
    cost
    customer {
      id
      firstName
      lastName
    }
    crew {
      id
      name
    }
    property {
      id
      address
    }
  }
}
\`\`\`

IMPORTANT: When the user asks for "all events" or similar, include comprehensive field selection with all the important properties, not just basic fields. Include fields like:
- Dates (startDate, endDate, startDateTime, endDateTime, createdAt, updatedAt, closedAt)
- Status and flags (status, isClosed, isCancelled, isDeleted, isSkipped, isNotServiced)
- Financial data (cost, maintenanceCost, budgetedHours, expenseId, invoiceId)
- Relationships (customer, crew, property, estimate, invoice)
- Additional details (description, location, type, color, dispatchNotes)
- And other relevant fields based on the schema

IMPORTANT RULES:
- Only use fields and arguments that exist in the provided schema
- Do NOT use pagination arguments like "first", "after", "edges", "node" unless they exist in the schema
- Do NOT use "include" or "fields" arguments - these are NOT valid GraphQL syntax
- Always properly close all braces and quotes
- Use proper GraphQL syntax - fields should be listed directly, not as arguments

Schema Information:
${schemaInfo}

${errorContext}

${examples}

User request: ${lastMessage.content}

Generate a comprehensive GraphQL query with explanation:`;

  console.log('Schema information being sent to AI:', schemaInfo);
  console.log('Full prompt being sent to AI:', prompt);
  console.log('User request:', lastMessage.content);
  console.log('Full schema data available:', schema ? 'Yes' : 'No');

  const response = await fetch('http://127.0.0.1:11434/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama2',
      messages: [
        {
          role: 'system',
          content: 'You are a GraphQL query generator. You must output ONLY valid GraphQL queries. Never include pagination arguments like "first", "after", "edges", "node" unless they are explicitly shown in the schema. Never create nested objects that do not exist in the schema. Only use fields and arguments that are explicitly listed in the provided schema information.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      stream: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama API error: ${response.status}`);
  }

  const stream = new ReadableStream({
    async start(controller) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(line => line.trim());

          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (data.message?.content) {
                controller.enqueue(new TextEncoder().encode(data.message.content));
              }
            } catch (e) {
              // Skip invalid JSON lines
            }
          }
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    }
  });

  return new StreamingTextResponse(stream);
}
