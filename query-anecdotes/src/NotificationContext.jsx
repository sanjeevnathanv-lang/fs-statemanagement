import { createContext, useContext, useReducer, useRef } from 'react'

const notificationReducer = (state, action) => {
  switch (action.type) {
    case 'SET':
      return action.payload
    case 'CLEAR':
      return null
    default:
      return state
  }
}

const NotificationContext = createContext()

export const NotificationContextProvider = ({ children }) => {
  const [notification, notificationDispatch] = useReducer(
    notificationReducer,
    null
  )
  const timeoutRef = useRef(null)

  const setNotification = (message, seconds = 5) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    notificationDispatch({ type: 'SET', payload: message })
    timeoutRef.current = setTimeout(() => {
      notificationDispatch({ type: 'CLEAR' })
      timeoutRef.current = null
    }, seconds * 1000)
  }

  return (
    <NotificationContext.Provider
      value={[notification, notificationDispatch, setNotification]}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotificationValue = () => {
  const context = useContext(NotificationContext)
  return context[0]
}

export const useNotificationDispatch = () => {
  const context = useContext(NotificationContext)
  return context[1]
}

export const useSetNotification = () => {
  const context = useContext(NotificationContext)
  return context[2]
}

export default NotificationContext
