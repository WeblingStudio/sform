import { headers } from "next/headers"

export async function POST(request: Request) {
  const body = await parseRequestBody(request)
  console.log(`[SERVER] [${body.formId}] Form submitted:`, JSON.stringify(body.values, null, 2))
  await pause(2000) // simulate server processing delay
  return Response.json({
    success: true,
    receivedAt: new Date().toISOString(),
    body,
    headers: Object.fromEntries(request.headers.entries()),
    method: request.method,
    requestUrl: request.url,
    query: Object.fromEntries(new URL(request.url).searchParams.entries())
  })
}

async function parseRequestBody(request: Request) {
  // handle json and form-urlencoded for testing purposes; real implementation would depend on expected content types
  try {
    const contentType = request.headers.get('Content-Type') || ''
    if (contentType.includes('application/json')) {
      return await request.json()
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await request.formData()
      return Object.fromEntries(formData.entries())
    } else {
      throw new Error(`Unsupported content type: ${contentType}`)
    }
  } catch (error) {
    console.error('Error parsing request body:', error)
    return request.text() // fallback to raw text for logging
  }
}

async function pause(ms: number = 3000) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
