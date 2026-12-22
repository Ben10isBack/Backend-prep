// Shared by the native control fixtures and the WebAssembly guest. No host references.
export async function invokeService(handler, input, db, state, replies) {
  const calls = []
  const call = async (payload) => {
    if (calls.length >= 10) throw Error('Call budget exceeded. Stop retrying or bound the batch.')
    calls.push(JSON.parse(JSON.stringify(payload)))
    const reply = replies[calls.length - 1]
    await Promise.resolve()
    if (reply === undefined) throw Error('Unexpected provider call. Inspect the supplied replies.')
    if (reply === 'timeout') throw Error('timeout')
    return reply
  }
  const response = await handler(input, { state, db, call })
  if (
    !response ||
    !Number.isInteger(response.status) ||
    response.status < 200 ||
    response.status > 599 ||
    !Object.hasOwn(response, 'body')
  )
    throw Error('Return an object with a numeric status and a JSON body.')
  return { response, calls }
}
