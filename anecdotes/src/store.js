import { useMemo } from 'react'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import anecdoteService from './services/anecdotes'

let notificationTimeoutId = null

const useAnecdoteStore = create(
  devtools(
    (set, get) => ({
      anecdotes: [],
      filter: '',
      notification: null,
      actions: {
        initializeAnecdotes: async () => {
          const anecdotes = await anecdoteService.getAll()
          set({ anecdotes }, false, 'anecdotes/initialize')
        },
        createAnecdote: async (content) => {
          const created = await anecdoteService.createNew(content)
          set(
            (state) => ({ anecdotes: [...state.anecdotes, created] }),
            false,
            'anecdotes/create'
          )
          get().actions.showNotification(`new anecdote '${created.content}'`)
        },
        voteAnecdote: async (id) => {
          const target = get().anecdotes.find((a) => a.id === id)
          if (!target) return
          const updated = await anecdoteService.update({
            ...target,
            votes: target.votes + 1,
          })
          set(
            (state) => ({
              anecdotes: state.anecdotes.map((a) =>
                a.id === id ? updated : a
              ),
            }),
            false,
            'anecdotes/vote'
          )
          get().actions.showNotification(`you voted '${updated.content}'`)
        },
        deleteAnecdote: async (id) => {
          const target = get().anecdotes.find((a) => a.id === id)
          if (!target || target.votes > 0) return
          await anecdoteService.remove(id)
          set(
            (state) => ({
              anecdotes: state.anecdotes.filter((a) => a.id !== id),
            }),
            false,
            'anecdotes/delete'
          )
          get().actions.showNotification(`deleted '${target.content}'`)
        },
        setFilter: (filter) => set({ filter }, false, 'filter/set'),
        showNotification: (message, seconds = 5) => {
          if (notificationTimeoutId) {
            clearTimeout(notificationTimeoutId)
          }
          set({ notification: message }, false, 'notification/show')
          notificationTimeoutId = setTimeout(() => {
            set({ notification: null }, false, 'notification/clear')
            notificationTimeoutId = null
          }, seconds * 1000)
        },
        clearNotification: () => {
          if (notificationTimeoutId) {
            clearTimeout(notificationTimeoutId)
            notificationTimeoutId = null
          }
          set({ notification: null }, false, 'notification/clear')
        },
      },
    }),
    { name: 'anecdote-store' }
  )
)

export const useAnecdotes = () => {
  const anecdotes = useAnecdoteStore((state) => state.anecdotes)
  const filter = useAnecdoteStore((state) => state.filter)

  return useMemo(() => {
    const normalizedFilter = filter.toLowerCase()
    return [...anecdotes]
      .filter((a) => a.content.toLowerCase().includes(normalizedFilter))
      .sort((a, b) => b.votes - a.votes)
  }, [anecdotes, filter])
}

export const useFilter = () => useAnecdoteStore((state) => state.filter)
export const useNotification = () =>
  useAnecdoteStore((state) => state.notification)
export const useAnecdoteActions = () =>
  useAnecdoteStore((state) => state.actions)

export default useAnecdoteStore
