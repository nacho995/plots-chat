import { configureStore } from '@reduxjs/toolkit'
import { afterEach, describe, expect, it, vi } from 'vitest'
import chatReducer, { logCleared, sendMessage } from './chatSlice'

function makeStore() {
  return configureStore({ reducer: { chat: chatReducer } })
}

/** Replace global fetch with one that answers every call the same way. */
function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sendMessage', () => {
  it('appends the question and the answer with its charts', async () => {
    stubFetch(201, { answer: 'Mean is 0.95', plots: ['/plots/run_7.png'] })
    const store = makeStore()

    await store.dispatch(sendMessage('run 7: 0.8, 1.2'))

    const { messages, status, error } = store.getState().chat
    expect(status).toBe('idle')
    expect(error).toBeNull()
    expect(messages).toHaveLength(2)
    expect(messages[0]).toEqual({ role: 'user', content: 'run 7: 0.8, 1.2', plots: [] })
    expect(messages[1].role).toBe('assistant')
    expect(messages[1].content).toBe('Mean is 0.95')
    expect(messages[1].plots[0]).toMatch(/^\/plots\/run_7\.png\?t=\d+$/)
  })

  it('sends the whole history, without the local plots field', async () => {
    const fetchMock = stubFetch(201, { answer: 'ok', plots: ['/plots/run_1.png'] })
    const store = makeStore()

    await store.dispatch(sendMessage('first'))
    await store.dispatch(sendMessage('second'))

    const [url, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit]
    expect(url).toBe('/chat')
    expect(JSON.parse(init.body as string)).toEqual({
      messages: [
        { role: 'user', content: 'first' },
        { role: 'assistant', content: 'ok' },
        { role: 'user', content: 'second' },
      ],
    })
  })

  it('rolls the question back and records the cause when the server fails', async () => {
    stubFetch(502, { message: 'Bad Gateway' })
    const store = makeStore()

    await store.dispatch(sendMessage('hello'))

    const { messages, status, error } = store.getState().chat
    expect(status).toBe('failed')
    expect(error).toBe('the server answered 502')
    expect(messages).toEqual([])
  })

  it('ignores a second send while the first is still waiting', async () => {
    const fetchMock = stubFetch(201, { answer: 'ok', plots: [] })
    const store = makeStore()

    const first = store.dispatch(sendMessage('one'))
    await store.dispatch(sendMessage('two'))
    await first

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(store.getState().chat.messages.map((m) => m.content)).toEqual(['one', 'ok'])
  })
})

describe('logCleared', () => {
  it('empties the log', async () => {
    stubFetch(201, { answer: 'ok', plots: [] })
    const store = makeStore()
    await store.dispatch(sendMessage('hello'))

    store.dispatch(logCleared())

    expect(store.getState().chat).toEqual({ messages: [], status: 'idle', error: null })
  })
})
