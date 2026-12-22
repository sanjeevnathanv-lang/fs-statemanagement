import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import useAnecdoteStore, { useAnecdotes, useFilter, useNotification } from './store'
import anecdoteService from './services/anecdotes'

vi.mock('./services/anecdotes', () => ({
  default: {
    getAll: vi.fn(),
    createNew: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}))

const sampleAnecdotes = [
  { id: '1', content: 'First anecdote', votes: 2 },
  { id: '2', content: 'Second anecdote', votes: 5 },
  { id: '3', content: 'Zero vote anecdote', votes: 0 },
]

describe('anecdote store', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAnecdoteStore.setState({
      anecdotes: [],
      filter: '',
      notification: null,
    })
  })

  it('initializes anecdotes from the backend and sorts them descending by votes', async () => {
    anecdoteService.getAll.mockResolvedValueOnce(sampleAnecdotes)

    const { result } = renderHook(() => useAnecdotes())

    await act(async () => {
      await useAnecdoteStore.getState().actions.initializeAnecdotes()
    })

    expect(anecdoteService.getAll).toHaveBeenCalledTimes(1)
    expect(result.current.map((a) => a.id)).toEqual(['2', '1', '3'])
  })

  it('creates a new anecdote and adds it to the store', async () => {
    const newAnecdote = { id: '4', content: 'Brand new wisdom', votes: 0 }
    anecdoteService.createNew.mockResolvedValueOnce(newAnecdote)

    const { result } = renderHook(() => useAnecdotes())

    await act(async () => {
      await useAnecdoteStore
        .getState()
        .actions.createAnecdote('Brand new wisdom')
    })

    expect(anecdoteService.createNew).toHaveBeenCalledWith('Brand new wisdom')
    expect(result.current).toContainEqual(newAnecdote)
  })

  it('votes for an anecdote, updates sort order, and sets notification', async () => {
    useAnecdoteStore.setState({ anecdotes: sampleAnecdotes })
    anecdoteService.update.mockResolvedValueOnce({
      id: '1',
      content: 'First anecdote',
      votes: 3,
    })

    const { result: anecdotesResult } = renderHook(() => useAnecdotes())
    const { result: notificationResult } = renderHook(() => useNotification())

    await act(async () => {
      await useAnecdoteStore.getState().actions.voteAnecdote('1')
    })

    expect(anecdotesResult.current.find((a) => a.id === '1').votes).toBe(3)
    expect(notificationResult.current).toBe("you voted 'First anecdote'")
  })

  it('deletes an anecdote with zero votes', async () => {
    useAnecdoteStore.setState({ anecdotes: sampleAnecdotes })
    anecdoteService.remove.mockResolvedValueOnce()

    const { result } = renderHook(() => useAnecdotes())

    await act(async () => {
      await useAnecdoteStore.getState().actions.deleteAnecdote('3')
    })

    expect(anecdoteService.remove).toHaveBeenCalledWith('3')
    expect(result.current.find((a) => a.id === '3')).toBeUndefined()
  })

  it('filters anecdotes case-insensitively', () => {
    useAnecdoteStore.setState({ anecdotes: sampleAnecdotes })

    const { result: filterResult } = renderHook(() => useFilter())
    const { result: anecdotesResult } = renderHook(() => useAnecdotes())

    act(() => {
      useAnecdoteStore.getState().actions.setFilter('second')
    })

    expect(filterResult.current).toBe('second')
    expect(anecdotesResult.current).toHaveLength(1)
    expect(anecdotesResult.current[0].id).toBe('2')
  })
})
