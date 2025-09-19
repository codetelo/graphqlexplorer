export const runtime = "nodejs";

export async function POST(req) {
  const { endpoint, query, authConfig } = await req.json();

  try {
    // Clean up the query - extract only the executable GraphQL query
    let cleanQuery = query;
    
    console.log('=== QUERY CLEANING DEBUG ===');
    console.log('Original query:', JSON.stringify(query));
    
    // Remove markdown formatting if present
    if (query.includes('```graphql')) {
      cleanQuery = query.split('```graphql')[1].split('```')[0].trim();
      console.log('After graphql markdown removal:', JSON.stringify(cleanQuery));
    } else if (query.includes('```sql')) {
      cleanQuery = query.split('```sql')[1].split('```')[0].trim();
      console.log('After sql markdown removal:', JSON.stringify(cleanQuery));
    } else if (query.includes('```')) {
      cleanQuery = query.split('```')[1].split('```')[0].trim();
      console.log('After generic markdown removal:', JSON.stringify(cleanQuery));
    }
    
    // Extract GraphQL query pattern - look for complete query blocks
    const queryMatch = cleanQuery.match(/query\s*\{[\s\S]*?\}/);
    if (queryMatch) {
      cleanQuery = queryMatch[0];
      console.log('After query extraction:', JSON.stringify(cleanQuery));
    }
    
    // Remove any explanatory text or numbered lists
    cleanQuery = cleanQuery.replace(/^\d+\.\s*/, ''); // Remove "1. " etc.
    cleanQuery = cleanQuery.replace(/^["']?[^:]*:["']?\s*/, ''); // Remove "Get events: " etc.
    cleanQuery = cleanQuery.trim();
    
    // Validate that we have a complete GraphQL query
    if (!cleanQuery.startsWith('query') && !cleanQuery.startsWith('{')) {
      console.log('No valid GraphQL query found, trying to extract from original');
      // Try to find any GraphQL query in the original text
      const originalQueryMatch = query.match(/query\s*\{[\s\S]*?\}/);
      if (originalQueryMatch) {
        cleanQuery = originalQueryMatch[0];
        console.log('Found query in original text:', JSON.stringify(cleanQuery));
      } else {
        console.log('No query found in original text, using original');
        cleanQuery = query;
      }
    }
    
    // Fix incomplete queries by ensuring proper brace matching
    const openBraces = (cleanQuery.match(/\{/g) || []).length;
    const closeBraces = (cleanQuery.match(/\}/g) || []).length;
    
    console.log('Brace count - Open:', openBraces, 'Close:', closeBraces);
    
    if (openBraces > closeBraces) {
      console.log('Incomplete query detected, adding missing braces');
      const missingBraces = openBraces - closeBraces;
      cleanQuery = cleanQuery + '}'.repeat(missingBraces);
      console.log('Fixed query:', JSON.stringify(cleanQuery));
    }
    
    // Final validation - ensure we have a valid GraphQL query
    if (!cleanQuery.match(/^query\s*\{[\s\S]*\}$/)) {
      console.log('Query validation failed, trying to extract valid query');
      // Try one more time to find a valid query
      const finalMatch = query.match(/query\s*\{[^}]*\}/);
      if (finalMatch) {
        cleanQuery = finalMatch[0];
        console.log('Final extraction:', JSON.stringify(cleanQuery));
      }
    }
    
    console.log('Final clean query:', JSON.stringify(cleanQuery));
    console.log('Query length:', cleanQuery.length);
    console.log('=== END DEBUG ===');
    
    console.log('Endpoint:', endpoint);
    console.log('Auth config:', authConfig);

    // Build headers based on authentication type
    const headers = {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "User-Agent": "GraphQL-Explorer/1.0"
    };

    // Add authentication headers
    if (authConfig && authConfig.type !== "none") {
      switch (authConfig.type) {
        case "bearer":
          if (authConfig.token) {
            headers["Authorization"] = `Bearer ${authConfig.token}`;
          }
          break;
        case "basic":
          if (authConfig.username && authConfig.password) {
            const credentials = Buffer.from(`${authConfig.username}:${authConfig.password}`).toString('base64');
            headers["Authorization"] = `Basic ${credentials}`;
          }
          break;
        case "custom":
          if (authConfig.headers) {
            Object.entries(authConfig.headers).forEach(([key, value]) => {
              if (key && value) {
                headers[key] = value;
              }
            });
          }
          break;
      }
    }

    console.log('Request headers:', headers);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: headers,
      body: JSON.stringify({
        query: cleanQuery,
        variables: {},
        operationName: null
      })
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('GraphQL error response:', errorText);
      throw new Error(`GraphQL request failed: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    console.log('GraphQL result:', result);
    return Response.json(result);
  } catch (error) {
    console.error('Execution error:', error);
    return Response.json(
      { error: error.message },
      { status: 500 }
    );
  }
} 