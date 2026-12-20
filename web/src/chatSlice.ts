import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  /** URLs of the charts produced while answering. Always empty for the user. */
  plots: string[]
}

export interface ChatState {
  messages: ChatMessage[]
  status: 'idle' | 'loading' | 'failed'
  error: string | null
}

interface ChatResponse {
  answer: string
  plots: string[]
}

const initialState: ChatState = { messages: [], status: 'idle', error: null }

/**
 * Send the user's text to the assistant and wait for its answer.
 *
 * The text argument is consumed by the `pending` reducer, which appends the
 * user's message to the state BEFORE this function runs. The backend keeps no
 * memory, so we read the whole history back from the store and send all of it.
 *
 * Rejects (and the `rejected` reducer rolls the user's message back) when the
 * gateway answers with a non-2xx status or cannot be reached.
 */
export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async (_text: string, { getState }) => {
    const { messages } = (getState() as RootState).chat
    const response = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // The API only accepts role and content, not our local `plots` field.
      body: JSON.stringify({
        messages: messages.map(({ role, content }) => ({ role, content })),
      }),
    })
    if (!response.ok) {
      throw new Error(`the server answered ${response.status}`)
    }
    const data = (await response.json()) as ChatResponse
    // A run's chart is always saved under the same file name, so re-plotting a
    // run would show the browser's cached image. The timestamp makes each
    // answer's URL unique.
    const stamp = Date.now()
    return { ...data, plots: data.plots.map((url) => `${url}?t=${stamp}`) }
  },
  {
    // One request at a time: a second send while waiting is ignored.
    condition: (_text, { getState }) =>
      (getState() as RootState).chat.status !== 'loading',
  },
)

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    logCleared: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendMessage.pending, (state, action) => {
        state.status = 'loading'
        state.error = null
        state.messages.push({
          role: 'user',
          content: action.meta.arg,
          plots: [],
        })
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.status = 'idle'
        state.messages.push({
          role: 'assistant',
          content: action.payload.answer,
          plots: action.payload.plots,
        })
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message ?? 'unknown error'
        // Drop the unanswered message so the history stays a clean sequence of
        // question/answer pairs; the UI puts the text back in the input box.
        state.messages.pop()
      })
  },
})

export const { logCleared } = chatSlice.actions
export default chatSlice.reducer
