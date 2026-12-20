// @vitest-environment jsdom
import { configureStore } from '@reduxjs/toolkit'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import chatReducer from './chatSlice.ts'

/** Render the whole app on a fresh store, so tests do not share a log. */
function renderApp() {
  const store = configureStore({ reducer: { chat: chatReducer } })
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  )
  return userEvent.setup()
}

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  // jsdom has no layout, so it does not implement scrolling.
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('shows the question, the answer and the chart after sending', async () => {
    stubFetch(201, { answer: 'The mean is **2.0**.', plots: ['/plots/run_7.png'] })
    const user = renderApp()

    await user.type(screen.getByLabelText('Readings or a question'), 'run 7: 1, 2, 3')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('2.0')).toBeTruthy()
    expect(screen.getByText('run 7: 1, 2, 3')).toBeTruthy()
    const chart = screen.getByRole('img', {
      name: 'Line chart of the readings for run 7',
    })
    expect(chart.getAttribute('src')).toMatch(/^\/plots\/run_7\.png\?t=\d+$/)
    expect(screen.getByLabelText<HTMLTextAreaElement>('Readings or a question').value).toBe('')
  })

  it('sends an example when it is clicked', async () => {
    const fetchMock = stubFetch(201, { answer: 'Done.', plots: [] })
    const user = renderApp()

    await user.click(screen.getByRole('button', { name: /^Readings from mixing run 7/ }))

    expect(await screen.findByText('Done.')).toBeTruthy()
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const sent = JSON.parse(init.body as string) as { messages: { content: string }[] }
    expect(sent.messages[0].content).toMatch(/^Readings from mixing run 7/)
  })

  it('sends on Enter and adds a line on Shift+Enter', async () => {
    const fetchMock = stubFetch(201, { answer: 'Done.', plots: [] })
    const user = renderApp()
    const box = screen.getByLabelText<HTMLTextAreaElement>('Readings or a question')

    await user.type(box, 'first line{Shift>}{Enter}{/Shift}second line')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(box.value).toBe('first line\nsecond line')

    await user.type(box, '{Enter}')
    expect(await screen.findByText('Done.')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps Send disabled while the box is empty or only spaces', async () => {
    const user = renderApp()
    const send = screen.getByRole<HTMLButtonElement>('button', { name: 'Send' })

    expect(send.disabled).toBe(true)
    await user.type(screen.getByLabelText('Readings or a question'), '   ')
    expect(send.disabled).toBe(true)
  })

  it('explains a failed send and puts the text back in the box', async () => {
    stubFetch(502, { message: 'Bad Gateway' })
    const user = renderApp()

    await user.type(screen.getByLabelText('Readings or a question'), 'run 7: 1, 2, 3')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('the server answered 502')
    expect(screen.getByLabelText<HTMLTextAreaElement>('Readings or a question').value).toBe(
      'run 7: 1, 2, 3',
    )
    // The unanswered question is not left in the log: the empty state is back.
    expect(screen.getByText('Or send one of these:')).toBeTruthy()
  })

  it('empties the log with "Start a new log"', async () => {
    stubFetch(201, { answer: 'Done.', plots: [] })
    const user = renderApp()
    await user.type(screen.getByLabelText('Readings or a question'), 'hello{Enter}')
    await screen.findByText('Done.')

    await user.click(screen.getByRole('button', { name: 'Start a new log' }))

    expect(screen.queryByText('Done.')).toBeNull()
    expect(screen.getByText('Or send one of these:')).toBeTruthy()
  })
})
